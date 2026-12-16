//! LLM providers for ArcNote. The default is the `pi` CLI backend: it runs the local pi
//! harness in print mode with the prompt on stdin. OpenAI-compatible, Anthropic and Ollama
//! endpoints go through the platform HTTP stack (nsh_core fetch).

use std::process::{Command, Stdio};
use std::io::Write;
use std::time::{Duration, Instant};

use nsh_core::element::fetch;
use nsh_core::prelude::*;
use nsh_core::platform::HttpRequest;

/// What one completion asks for.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct LlmRequest {
    pub provider: String,
    pub model: Option<String>,
    pub api_key: Option<String>,
    pub base_url: Option<String>,
    pub system: String,
    pub prompt: String,
    pub max_tokens: Option<u32>,
    pub temperature: Option<f64>,
    pub timeout_ms: Option<u32>,
}

/// One completion: the answer text and what produced it.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct LlmResponse {
    pub text: String,
    pub provider: String,
    pub model: String,
}

/// LLM providers: pi CLI (default), OpenAI-compatible, Anthropic, Ollama.
#[module]
pub struct Llm;

#[module]
impl Llm {
    /// Runs one completion with the requested provider.
    pub async fn complete(request: LlmRequest) -> Result<LlmResponse, String> {
        complete_request(request).await
    }

    /// Runs a completion and parses the JSON object or fenced json block in the answer.
    pub async fn complete_json(request: LlmRequest) -> Result<String, String> {
        let response = complete_request(request).await?;
        extract_json(&response.text)
    }

    /// The model names the local pi installation offers, for settings.
    pub fn pi_models() -> Vec<String> {
        let out = Command::new("pi").args(["--list-models"]).output();
        match out {
            Ok(o) if o.status.success() => String::from_utf8_lossy(&o.stdout)
                .lines()
                .map(|l| l.trim().to_owned())
                .filter(|l| !l.is_empty())
                .collect(),
            _ => Vec::new(),
        }
    }
}

pub async fn complete_request(request: LlmRequest) -> Result<LlmResponse, String> {
    match request.provider.as_str() {
        "" | "pi" => pi_complete(&request).await,
        "openai" | "anthropic" | "ollama" => http_complete(&request).await,
        other => Err(format!("unknown LLM provider: {other}")),
    }
}

fn prompt_text(request: &LlmRequest) -> String {
    if request.system.trim().is_empty() {
        request.prompt.clone()
    } else {
        format!("{}\n\n{}", request.system.trim_end(), request.prompt)
    }
}

async fn pi_complete(request: &LlmRequest) -> Result<LlmResponse, String> {
    let prompt = prompt_text(request);
    let model = request.model.clone();
    let timeout_ms = request.timeout_ms.unwrap_or(120_000).max(1_000);
    let text = tokio::task::spawn_blocking(move || pi_run(&prompt, model.as_deref(), timeout_ms))
        .await
        .map_err(|e| format!("pi task failed: {e}"))??;
    Ok(LlmResponse {
        text,
        provider: "pi".to_owned(),
        model: request.model.clone().unwrap_or_else(|| "pi default".to_owned()),
    })
}

fn pi_run(prompt: &str, model: Option<&str>, timeout_ms: u32) -> Result<String, String> {
    let mut args: Vec<String> = vec![
        "-p".to_owned(),
        "--no-session".to_owned(),
        "--no-tools".to_owned(),
        "--no-extensions".to_owned(),
        "--no-skills".to_owned(),
        "--no-context-files".to_owned(),
        "--no-mcp".to_owned(),
        "--mode".to_owned(),
        "text".to_owned(),
    ];
    if let Some(m) = model {
        if !m.trim().is_empty() && m != "default" {
            args.push("--model".to_owned());
            args.push(m.trim().to_owned());
        }
    }
    let mut child = Command::new("pi")
        .args(&args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("pi did not start: {e}"))?;
    if let Some(mut stdin) = child.stdin.take() {
        stdin.write_all(prompt.as_bytes()).map_err(|e| format!("pi stdin failed: {e}"))?;
    }
    let deadline = Instant::now() + Duration::from_millis(timeout_ms as u64);
    loop {
        match child.try_wait().map_err(|e| format!("pi wait failed: {e}"))? {
            Some(_) => break,
            None => {
                if Instant::now() >= deadline {
                    let _ = child.kill();
                    return Err(format!("pi timed out after {timeout_ms} ms"));
                }
                std::thread::sleep(Duration::from_millis(40));
            }
        }
    }
    let out = child.wait_with_output().map_err(|e| format!("pi output failed: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_owned();
        return Err(if err.is_empty() { format!("pi exited with {}", out.status) } else { format!("pi failed: {err}") });
    }
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_owned())
}

fn endpoint(request: &LlmRequest) -> Result<(String, Vec<(String, String)>), String> {
    let base = request.base_url.clone().unwrap_or_default();
    let key = request.api_key.clone().unwrap_or_default();
    match request.provider.as_str() {
        "openai" => {
            let root = if base.is_empty() { "https://api.openai.com/v1".to_owned() } else { base.trim_end_matches('/').to_owned() };
            let mut headers = vec![("content-type".to_owned(), "application/json".to_owned())];
            if !key.is_empty() {
                headers.push(("authorization".to_owned(), format!("Bearer {key}")));
            }
            Ok((format!("{root}/chat/completions"), headers))
        }
        "anthropic" => {
            let root = if base.is_empty() { "https://api.anthropic.com".to_owned() } else { base.trim_end_matches('/').to_owned() };
            let mut headers = vec![
                ("content-type".to_owned(), "application/json".to_owned()),
                ("anthropic-version".to_owned(), "2023-06-01".to_owned()),
            ];
            if !key.is_empty() {
                headers.push(("x-api-key".to_owned(), key));
            }
            Ok((format!("{root}/v1/messages"), headers))
        }
        "ollama" => {
            let root = if base.is_empty() { "http://localhost:11434".to_owned() } else { base.trim_end_matches('/').to_owned() };
            Ok((format!("{root}/api/chat"), vec![("content-type".to_owned(), "application/json".to_owned())]))
        }
        other => Err(format!("unknown LLM provider: {other}")),
    }
}

fn request_body(request: &LlmRequest) -> serde_json::Value {
    let model = request.model.clone().filter(|m| !m.trim().is_empty()).unwrap_or_else(|| match request.provider.as_str() {
        "anthropic" => "claude-sonnet-4-5".to_owned(),
        "ollama" => "llama3.2".to_owned(),
        _ => "gpt-4o-mini".to_owned(),
    });
    match request.provider.as_str() {
        "anthropic" => {
            let mut body = serde_json::json!({
                "model": model,
                "max_tokens": request.max_tokens.unwrap_or(2048),
                "system": request.system,
                "messages": [{ "role": "user", "content": request.prompt }],
            });
            if let Some(t) = request.temperature {
                body["temperature"] = serde_json::json!(t);
            }
            body
        }
        "ollama" => serde_json::json!({
            "model": model,
            "stream": false,
            "messages": [
                { "role": "system", "content": request.system },
                { "role": "user", "content": request.prompt },
            ],
        }),
        _ => {
            let mut messages = Vec::new();
            if !request.system.trim().is_empty() {
                messages.push(serde_json::json!({ "role": "system", "content": request.system }));
            }
            messages.push(serde_json::json!({ "role": "user", "content": request.prompt }));
            let mut body = serde_json::json!({ "model": model, "messages": messages });
            if let Some(t) = request.temperature {
                body["temperature"] = serde_json::json!(t);
            }
            if let Some(m) = request.max_tokens {
                body["max_tokens"] = serde_json::json!(m);
            }
            body
        }
    }
}

async fn http_complete(request: &LlmRequest) -> Result<LlmResponse, String> {
    let (url, headers) = endpoint(request)?;
    let body = request_body(request).to_string();
    let mut http = HttpRequest::post(url, body);
    for (k, v) in headers {
        http = http.header(k, v);
    }
    let response = fetch(http).await?;
    let status = response.status();
    let text = response.text();
    if !(200..300).contains(&status) {
        return Err(format!("{} returned HTTP {status}: {}", request.provider, text.chars().take(300).collect::<String>()));
    }
    let json: serde_json::Value = serde_json::from_str(&text).map_err(|e| format!("invalid JSON from {}: {e}", request.provider))?;
    let answer = match request.provider.as_str() {
        "anthropic" => json["content"][0]["text"].as_str().unwrap_or("").to_owned(),
        "ollama" => json["message"]["content"].as_str().unwrap_or("").to_owned(),
        _ => json["choices"][0]["message"]["content"].as_str().unwrap_or("").to_owned(),
    };
    if answer.is_empty() {
        return Err(format!("{} returned an empty answer", request.provider));
    }
    Ok(LlmResponse {
        text: answer.trim().to_owned(),
        provider: request.provider.clone(),
        model: json["model"].as_str().unwrap_or("").to_owned(),
    })
}

/// Escapes raw control characters inside JSON strings, which some models emit as literal newlines.
fn escape_control_chars(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 16);
    let mut in_str = false;
    let mut escaped = false;
    for ch in text.chars() {
        if in_str {
            if escaped {
                escaped = false;
                out.push(ch);
                continue;
            }
            match ch {
                '\\' => {
                    escaped = true;
                    out.push(ch);
                }
                '"' => {
                    in_str = false;
                    out.push(ch);
                }
                '\n' => out.push_str("\\n"),
                '\r' => out.push_str("\\r"),
                '\t' => out.push_str("\\t"),
                c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
                c => out.push(c),
            }
        } else {
            if ch == '"' {
                in_str = true;
            }
            out.push(ch);
        }
    }
    out
}

/// Extracts the first JSON object from an LLM answer: a fenced json block when present, else
/// the first balanced {...}.
pub fn extract_json(text: &str) -> Result<String, String> {
    let mut search = text;
    if let Some(start) = text.find("```") {
        let after = &text[start + 3..];
        let after = after.strip_prefix("json").or_else(|| after.strip_prefix("JSON")).unwrap_or(after);
        let after = after.trim_start_matches([' ', '\n', '\r']);
        if let Some(end) = after.find("```") {
            let block = after[..end].trim();
            if serde_json::from_str::<serde_json::Value>(block).is_ok() {
                return Ok(block.to_owned());
            }
            search = block;
        }
    }
    let bytes = search.as_bytes();
    let start = search.find('{').ok_or_else(|| "the answer holds no JSON object".to_owned())?;
    let mut depth = 0i32;
    let mut in_str = false;
    let mut escaped = false;
    for (i, b) in bytes.iter().enumerate().skip(start) {
        let c = *b as char;
        if in_str {
            if escaped {
                escaped = false;
            } else if c == '\\' {
                escaped = true;
            } else if c == '"' {
                in_str = false;
            }
            continue;
        }
        match c {
            '"' => in_str = true,
            '{' => depth += 1,
            '}' => {
                depth -= 1;
                if depth == 0 {
                    let candidate = &search[start..=i];
                    if serde_json::from_str::<serde_json::Value>(candidate).is_ok() {
                        return Ok(candidate.to_owned());
                    }
                    let repaired = escape_control_chars(candidate);
                    serde_json::from_str::<serde_json::Value>(&repaired)
                        .map_err(|e| format!("invalid JSON in the answer: {e}"))?;
                    return Ok(repaired);
                }
            }
            _ => {}
        }
    }
    Err("the answer holds no complete JSON object".to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_fenced_and_bare_json() {
        assert_eq!(extract_json("here\n```json\n{\"a\": 1}\n```\n").unwrap(), "{\"a\": 1}");
        assert_eq!(extract_json("prefix {\"a\": {\"b\": \"x}\"}} tail").unwrap(), "{\"a\": {\"b\": \"x}\"}}");
        assert!(extract_json("no json here").is_err());
        assert!(extract_json("{not valid}").is_err());
        assert!(extract_json("{\"a\": 1").is_err());
    }

    #[test]
    fn request_bodies_by_provider() {
        let req = LlmRequest {
            provider: "openai".to_owned(),
            model: Some("m".to_owned()),
            api_key: Some("k".to_owned()),
            base_url: None,
            system: "sys".to_owned(),
            prompt: "hi".to_owned(),
            max_tokens: Some(10),
            temperature: None,
            timeout_ms: None,
        };
        let body = request_body(&req);
        assert_eq!(body["model"], "m");
        assert_eq!(body["messages"][0]["role"], "system");
        let (url, headers) = endpoint(&req).unwrap();
        assert_eq!(url, "https://api.openai.com/v1/chat/completions");
        assert!(headers.iter().any(|(k, v)| k == "authorization" && v == "Bearer k"));
        let req_a = LlmRequest { provider: "anthropic".to_owned(), ..req.clone() };
        let (url, headers) = endpoint(&req_a).unwrap();
        assert_eq!(url, "https://api.anthropic.com/v1/messages");
        assert!(headers.iter().any(|(k, _)| k == "x-api-key"));
        let req_o = LlmRequest { provider: "ollama".to_owned(), ..req };
        let (url, _) = endpoint(&req_o).unwrap();
        assert_eq!(url, "http://localhost:11434/api/chat");
    }

    #[test]
    fn pi_prompt_prepends_system() {
        let req = LlmRequest {
            provider: "pi".to_owned(),
            model: None,
            api_key: None,
            base_url: None,
            system: "S".to_owned(),
            prompt: "P".to_owned(),
            max_tokens: None,
            temperature: None,
            timeout_ms: None,
        };
        assert_eq!(prompt_text(&req), "S\n\nP");
    }

    #[test]
    fn pi_runs_a_real_completion() {
        let req = LlmRequest {
            provider: "pi".to_owned(),
            model: None,
            api_key: None,
            base_url: None,
            system: String::new(),
            prompt: "Reply with exactly: UNITPONG".to_owned(),
            max_tokens: None,
            temperature: None,
            timeout_ms: Some(60_000),
        };
        let response = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap()
            .block_on(pi_complete(&req))
            .unwrap();
        assert!(response.text.contains("UNITPONG"), "got: {}", response.text);
    }
}
