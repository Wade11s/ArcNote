//! Full-text search over the Vault: case-insensitive token scoring with snippets.

use crate::markdown;

pub struct Hit {
    pub path: String,
    pub title: String,
    pub snippet: String,
    pub score: f64,
}

/// Splits a query into lower-case tokens.
pub fn tokens(query: &str) -> Vec<String> {
    query
        .to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|t| !t.is_empty())
        .map(|t| t.to_owned())
        .collect()
}

fn snippet_around(body: &str, needle: &str) -> String {
    let lower = body.to_lowercase();
    let at = lower.find(needle).unwrap_or(0);
    let chars: Vec<char> = body.chars().collect();
    let lower_chars: Vec<char> = lower.chars().collect();
    let at_char = lower_chars.iter().take_while(|c| (**c as usize) < at).count();
    let start = at_char.saturating_sub(50);
    let end = (at_char + 90).min(chars.len());
    let mut text: String = chars[start..end].iter().collect();
    text = text.replace(['\n', '\r', '\t'], " ");
    let collapsed = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if start > 0 {
        format!("…{collapsed}…")
    } else {
        format!("{collapsed}…")
    }
}

/// Scores one document against the query tokens. Title hits weigh 5, path hits 3, tag hits 2,
/// body hits 1 per token occurrence (capped at 10).
pub fn score_doc(path: &str, fields: &markdown::Fields, body: &str, query_tokens: &[String]) -> Option<(f64, String)> {
    if query_tokens.is_empty() {
        return None;
    }
    let title = markdown::title_of(fields, body, path).to_lowercase();
    let path_l = path.to_lowercase();
    let tags = markdown::get(fields, "tags").join(" ").to_lowercase();
    let body_l = body.to_lowercase();
    let mut score = 0.0;
    let mut first_hit: Option<String> = None;
    for token in query_tokens {
        if title.contains(token) {
            score += 5.0;
        }
        if path_l.contains(token) {
            score += 3.0;
        }
        if tags.contains(token) {
            score += 2.0;
        }
        let count = body_l.matches(token).count();
        if count > 0 {
            score += (count.min(10)) as f64;
            if first_hit.is_none() {
                first_hit = Some(token.clone());
            }
        }
    }
    if score == 0.0 {
        return None;
    }
    let snippet = match first_hit {
        Some(t) => snippet_around(body, &t),
        None => body.lines().take(2).collect::<Vec<_>>().join(" "),
    };
    Some((score, snippet))
}

/// Runs the query over a list of (path, fields, body) documents and returns the top hits.
pub fn search_docs(docs: &[(String, markdown::Fields, String)], query: &str, limit: usize) -> Vec<Hit> {
    let query_tokens = tokens(query);
    let mut hits: Vec<Hit> = Vec::new();
    for (path, fields, body) in docs {
        if let Some((score, snippet)) = score_doc(path, fields, body, &query_tokens) {
            hits.push(Hit { path: path.clone(), title: markdown::title_of(fields, body, path), snippet, score });
        }
    }
    hits.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal).then_with(|| a.path.cmp(&b.path)));
    hits.truncate(limit);
    hits
}

#[cfg(test)]
mod tests {
    use super::*;

    fn doc(path: &str, title: &str, body: &str) -> (String, markdown::Fields, String) {
        (path.to_owned(), vec![("title".to_owned(), vec![title.to_owned()])], body.to_owned())
    }

    #[test]
    fn ranks_title_hits_above_body_hits() {
        let docs = vec![
            doc("wiki/a.md", "Graph", "mentions browser once"),
            doc("wiki/b.md", "Browser", "browser browser browser"),
        ];
        let hits = search_docs(&docs, "browser", 5);
        assert_eq!(hits.len(), 2);
        assert_eq!(hits[0].path, "wiki/b.md");
        assert!(hits[0].snippet.contains("browser"));
    }

    #[test]
    fn empty_query_finds_nothing() {
        let docs = vec![doc("wiki/a.md", "A", "body")];
        assert!(search_docs(&docs, "  ", 5).is_empty());
        assert!(search_docs(&docs, "zzz", 5).is_empty());
    }

    #[test]
    fn tokens_split_on_punctuation() {
        assert_eq!(tokens("LLM-Wiki, page!"), vec!["llm", "wiki", "page"]);
    }
}
