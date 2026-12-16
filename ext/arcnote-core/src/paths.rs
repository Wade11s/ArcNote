//! Path rules for the Vault. Every write from the app or the LLM passes through these pure
//! functions before a file is touched.

/// Normalizes a Vault-relative path to forward slashes with no leading or trailing slash.
/// Rejects absolute paths, parent traversal, backslashes, NUL and empty segments.
pub fn normalize_rel(path: &str) -> Result<String, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("path is empty".to_owned());
    }
    if trimmed.starts_with('/') || trimmed.contains('\\') || trimmed.contains('\0') {
        return Err(format!("path is not Vault-relative: {path}"));
    }
    let mut parts: Vec<&str> = Vec::new();
    for seg in trimmed.split('/') {
        match seg {
            "" | "." => continue,
            ".." => return Err(format!("path leaves the Vault: {path}")),
            other => parts.push(other),
        }
    }
    if parts.is_empty() {
        return Err(format!("path is empty: {path}"));
    }
    Ok(parts.join("/"))
}

/// Files an LLM operation may write: wiki pages, notes, index.md and log.md.
pub fn allow_llm_write(path: &str) -> Result<String, String> {
    let rel = normalize_rel(path)?;
    let ok = rel == "index.md"
        || rel == "log.md"
        || (rel.starts_with("wiki/") && rel.ends_with(".md"))
        || (rel.starts_with("notes/") && rel.ends_with(".md"));
    if ok {
        Ok(rel)
    } else {
        Err(format!("the LLM may not write {rel}"))
    }
}

/// Files a user action may write: notes, wiki pages and the Schema (AGENTS.md).
pub fn allow_user_write(path: &str) -> Result<String, String> {
    let rel = normalize_rel(path)?;
    let ok = rel == "AGENTS.md"
        || rel == "index.md"
        || rel == "log.md"
        || (rel.starts_with("wiki/") && rel.ends_with(".md"))
        || (rel.starts_with("notes/") && rel.ends_with(".md"));
    if ok {
        Ok(rel)
    } else {
        Err(format!("{rel} is not editable"))
    }
}

/// Files any reader may open inside the Vault.
pub fn allow_read(path: &str) -> Result<String, String> {
    let rel = normalize_rel(path)?;
    if rel == ".git" || rel.starts_with(".git/") {
        return Err("the Git directory is not readable".to_owned());
    }
    Ok(rel)
}

/// A lower-case ASCII slug for file names.
pub fn slug(text: &str) -> String {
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_clean_paths() {
        assert_eq!(normalize_rel("wiki/a.md").unwrap(), "wiki/a.md");
        assert_eq!(normalize_rel("./wiki//a.md").unwrap(), "wiki/a.md");
    }

    #[test]
    fn rejects_escapes() {
        assert!(normalize_rel("../x.md").is_err());
        assert!(normalize_rel("wiki/../../x.md").is_err());
        assert!(normalize_rel("/etc/passwd").is_err());
        assert!(normalize_rel("wiki\\a.md").is_err());
        assert!(normalize_rel("").is_err());
    }

    #[test]
    fn llm_allowlist() {
        assert!(allow_llm_write("wiki/a.md").is_ok());
        assert!(allow_llm_write("notes/n.md").is_ok());
        assert!(allow_llm_write("index.md").is_ok());
        assert!(allow_llm_write("log.md").is_ok());
        assert!(allow_llm_write("raw/x.md").is_err());
        assert!(allow_llm_write("AGENTS.md").is_err());
        assert!(allow_llm_write("wiki/a.txt").is_err());
        assert!(allow_llm_write("wiki/../raw/x.md").is_err());
    }

    #[test]
    fn user_allowlist() {
        assert!(allow_user_write("notes/a.md").is_ok());
        assert!(allow_user_write("AGENTS.md").is_ok());
        assert!(allow_user_write("raw/x.md").is_err());
        assert!(allow_user_write(".git/config").is_err());
    }

    #[test]
    fn slugs() {
        assert_eq!(slug("Example Domain!"), "example-domain");
        assert_eq!(slug("???"), "page");
    }
}
