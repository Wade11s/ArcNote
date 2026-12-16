//! ArcNote's Phase 0 Rust core: browser state persistence and raw page capture.
//! Everything lives under the app's data directory, so TSX needs no fs grants.

use std::fs;
use std::path::{Path, PathBuf};

use nsh_core::prelude::*;

/// What the nshm exports to TSX, imported from `arcnote-native`.
#[native_module("arcnote-native")]
fn native(registry: &mut Registry) {
    registry.module::<Store>().module::<Capture>();
}

fn data_root() -> Option<PathBuf> {
    nsh_core::data_dir()
}

fn state_path(root: &Path) -> PathBuf {
    root.join("browser-state.json")
}

fn raw_dir(root: &Path) -> PathBuf {
    root.join("vault").join("raw")
}

/// Browser state persistence.
#[module]
pub struct Store;

#[module]
impl Store {
    /// The saved browser state JSON, or null when none was saved.
    pub fn load() -> Option<String> {
        data_root().and_then(|root| load_at(&root))
    }

    /// Writes the browser state JSON. Does nothing where the host has no data directory.
    pub fn save(json: String) -> Result<(), String> {
        match data_root() {
            Some(root) => save_at(&root, &json),
            None => Ok(()),
        }
    }

    /// The app data directory, or an empty string where the host has none.
    pub fn data_dir() -> String {
        data_root()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default()
    }
}

fn load_at(root: &Path) -> Option<String> {
    fs::read_to_string(state_path(root)).ok()
}

fn save_at(root: &Path, json: &str) -> Result<(), String> {
    fs::create_dir_all(root).map_err(|e| e.to_string())?;
    fs::write(state_path(root), json).map_err(|e| e.to_string())
}

/// One captured page in `vault/raw/`.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct RawCapture {
    /// Path relative to the app data directory.
    pub path: String,
    pub url: String,
    pub title: String,
    pub captured_at: String,
}

/// Page capture to `vault/raw/`.
#[module]
pub struct Capture;

#[module]
impl Capture {
    /// Writes a captured page as Markdown with frontmatter; returns its relative path.
    pub fn write(
        url: String,
        title: String,
        captured_at: String,
        markdown: String,
    ) -> Result<String, String> {
        let root = data_root().ok_or_else(|| "The host has no app data directory".to_owned())?;
        write_at(&root, &url, &title, &captured_at, &markdown)
    }

    /// Lists the captured pages, newest first.
    pub fn list() -> Vec<RawCapture> {
        data_root().map(|root| list_at(&root)).unwrap_or_default()
    }

    /// The absolute vault directory, shown after a capture.
    pub fn vault_dir() -> String {
        data_root()
            .map(|root| root.join("vault").to_string_lossy().into_owned())
            .unwrap_or_default()
    }
}

fn slug(text: &str) -> String {
    let mut out = String::new();
    for ch in text.chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch.to_ascii_lowercase());
        } else if !out.ends_with('-') {
            out.push('-');
        }
        if out.len() >= 48 {
            break;
        }
    }
    let trimmed = out.trim_matches('-').to_owned();
    if trimmed.is_empty() { "page".to_owned() } else { trimmed }
}

fn frontmatter_value(text: &str) -> String {
    text.replace(['\n', '\r'], " ").replace('"', "'").trim().to_owned()
}

fn write_at(
    root: &Path,
    url: &str,
    title: &str,
    captured_at: &str,
    markdown: &str,
) -> Result<String, String> {
    let dir = raw_dir(root);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let stamp = captured_at
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect::<String>();
    let base = format!(
        "{}-{}",
        slug(title),
        if stamp.is_empty() { "capture".to_owned() } else { stamp }
    );
    let mut name = format!("{base}.md");
    let mut n = 2;
    while dir.join(&name).exists() {
        name = format!("{base}-{n}.md");
        n += 1;
    }
    let body = format!(
        "---\nurl: \"{}\"\ntitle: \"{}\"\ncapturedAt: \"{}\"\n---\n\n{}\n",
        frontmatter_value(url),
        frontmatter_value(title),
        frontmatter_value(captured_at),
        markdown.trim_end()
    );
    fs::write(dir.join(&name), body).map_err(|e| e.to_string())?;
    Ok(format!("vault/raw/{name}"))
}

fn parse_frontmatter(text: &str) -> (String, String, String) {
    let mut url = String::new();
    let mut title = String::new();
    let mut captured_at = String::new();
    for line in text.lines().skip(1).take_while(|l| *l != "---") {
        if let Some(v) = line.strip_prefix("url: ") {
            url = v.trim_matches('"').to_owned();
        } else if let Some(v) = line.strip_prefix("title: ") {
            title = v.trim_matches('"').to_owned();
        } else if let Some(v) = line.strip_prefix("capturedAt: ") {
            captured_at = v.trim_matches('"').to_owned();
        }
    }
    (url, title, captured_at)
}

fn list_at(root: &Path) -> Vec<RawCapture> {
    let dir = raw_dir(root);
    let mut out = Vec::new();
    if let Ok(entries) = fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("md") {
                continue;
            }
            let Ok(text) = fs::read_to_string(&path) else { continue };
            let (url, title, captured_at) = parse_frontmatter(&text);
            out.push(RawCapture {
                path: format!("vault/raw/{}", entry.file_name().to_string_lossy()),
                url,
                title,
                captured_at,
            });
        }
    }
    out.sort_by(|a, b| b.captured_at.cmp(&a.captured_at));
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_root(name: &str) -> PathBuf {
        let root = std::env::temp_dir().join(format!("arcnote-test-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        root
    }

    #[test]
    fn saves_and_loads_state() {
        let root = temp_root("state");
        assert_eq!(load_at(&root), None);
        save_at(&root, "{\"version\":1}").unwrap();
        assert_eq!(load_at(&root).as_deref(), Some("{\"version\":1}"));
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn writes_capture_with_frontmatter_and_lists_it() {
        let root = temp_root("capture");
        let path = write_at(
            &root,
            "https://example.com/a",
            "Example: A \"page\"",
            "2026-12-16T08:00:00.000Z",
            "# Heading\n\nBody text",
        )
        .unwrap();
        assert_eq!(path, "vault/raw/example-a-page-20261216T080000000Z.md");
        let text = fs::read_to_string(root.join(&path)).unwrap();
        assert!(text.starts_with("---\nurl: \"https://example.com/a\"\ntitle: \"Example: A 'page'\"\ncapturedAt: \"2026-12-16T08:00:00.000Z\"\n---\n\n# Heading\n\nBody text\n"));
        let list = list_at(&root);
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].title, "Example: A 'page'");
        assert_eq!(list[0].url, "https://example.com/a");
        let second = write_at(&root, "https://example.com/a", "Example: A \"page\"", "2026-12-16T08:00:00.000Z", "more").unwrap();
        assert!(second.ends_with("-2.md"));
        assert_eq!(list_at(&root).len(), 2);
        let _ = fs::remove_dir_all(&root);
    }
}
