//! Markdown and frontmatter for the Vault: a small YAML subset for frontmatter, wikilink
//! extraction, and title and heading helpers.

/// Frontmatter fields in file order. A scalar is a one-element list.
pub type Fields = Vec<(String, Vec<String>)>;

pub struct Doc {
    pub fields: Fields,
    pub body: String,
}

pub fn parse(text: &str) -> Doc {
    let mut lines = text.lines();
    let first = lines.next();
    if first != Some("---") {
        return Doc { fields: Vec::new(), body: text.to_owned() };
    }
    let mut fields: Fields = Vec::new();
    let mut rest: Vec<&str> = Vec::new();
    let mut closed = false;
    let mut pending_list: Option<usize> = None;
    for line in lines {
        if !closed {
            if line == "---" {
                closed = true;
                continue;
            }
            if let Some(idx) = pending_list {
                if let Some(rest_line) = line.trim_start().strip_prefix("- ") {
                    fields[idx].1.push(unquote(rest_line.trim()));
                    continue;
                }
            }
            if let Some((key, value)) = line.split_once(':') {
                let key = key.trim().to_owned();
                let value = value.trim();
                let values = if value.is_empty() {
                    pending_list = Some(fields.len());
                    Vec::new()
                } else if value.starts_with('[') && value.ends_with(']') {
                    pending_list = None;
                    value[1..value.len() - 1]
                        .split(',')
                        .map(|v| unquote(v.trim()))
                        .filter(|v| !v.is_empty())
                        .collect()
                } else {
                    pending_list = None;
                    vec![unquote(value)]
                };
                fields.push((key, values));
                continue;
            }
            pending_list = None;
            continue;
        }
        rest.push(line);
    }
    if !closed {
        return Doc { fields: Vec::new(), body: text.to_owned() };
    }
    let body = rest.join("\n");
    Doc { fields, body: body.trim_start_matches('\n').to_owned() }
}

fn unquote(text: &str) -> String {
    let t = text.trim();
    if t.len() >= 2 && ((t.starts_with('"') && t.ends_with('"')) || (t.starts_with('\'') && t.ends_with('\''))) {
        t[1..t.len() - 1].replace("\\\"", "\"").replace("\\'", "'")
    } else {
        t.to_owned()
    }
}

fn quote(text: &str) -> String {
    let flat = text.replace(['\n', '\r'], " ").replace('"', "'");
    format!("\"{flat}\"")
}

pub fn render(fields: &Fields, body: &str) -> String {
    let mut out = String::from("---\n");
    for (key, values) in fields {
        if values.len() == 1 {
            out.push_str(&format!("{key}: {}\n", quote(&values[0])));
        } else if values.is_empty() {
            out.push_str(&format!("{key}: []\n"));
        } else {
            let list: Vec<String> = values.iter().map(|v| quote(v)).collect();
            out.push_str(&format!("{key}: [{}]\n", list.join(", ")));
        }
    }
    out.push_str("---\n\n");
    out.push_str(body.trim_start_matches('\n'));
    if !out.ends_with('\n') {
        out.push('\n');
    }
    out
}

pub fn get<'a>(fields: &'a Fields, key: &str) -> Vec<String> {
    fields.iter().find(|(k, _)| k == key).map(|(_, v)| v.clone()).unwrap_or_default()
}

pub fn get_one(fields: &Fields, key: &str) -> Option<String> {
    get(fields, key).into_iter().next()
}

pub fn set(fields: &mut Fields, key: &str, values: Vec<String>) {
    if let Some(entry) = fields.iter_mut().find(|(k, _)| k == key) {
        entry.1 = values;
    } else {
        fields.push((key.to_owned(), values));
    }
}

/// One wikilink found in a body: the raw target (before | or #), the optional alias.
pub struct WikiLink {
    pub target: String,
    pub alias: Option<String>,
}

pub fn wikilinks(body: &str) -> Vec<WikiLink> {
    let mut out = Vec::new();
    let bytes = body.as_bytes();
    let mut i = 0;
    while i + 1 < bytes.len() {
        if bytes[i] == b'[' && bytes[i + 1] == b'[' {
            if let Some(end) = body[i + 2..].find("]]") {
                let inner = &body[i + 2..i + 2 + end];
                if !inner.contains('\n') && !inner.is_empty() {
                    let (target_part, alias) = match inner.split_once('|') {
                        Some((t, a)) => (t, Some(a.trim().to_owned())),
                        None => (inner, None),
                    };
                    let target = target_part.split('#').next().unwrap_or("").trim().to_owned();
                    if !target.is_empty() {
                        out.push(WikiLink { target, alias });
                    }
                }
                i += end + 4;
                continue;
            }
        }
        i += 1;
    }
    out
}

/// The page title: frontmatter title, else the first H1, else the file stem.
pub fn title_of(fields: &Fields, body: &str, path: &str) -> String {
    if let Some(t) = get_one(fields, "title") {
        if !t.is_empty() {
            return t;
        }
    }
    for line in body.lines() {
        if let Some(h) = line.strip_prefix("# ") {
            return h.trim().to_owned();
        }
    }
    path.rsplit('/').next().unwrap_or(path).trim_end_matches(".md").replace('-', " ")
}

pub fn stem(path: &str) -> String {
    path.rsplit('/').next().unwrap_or(path).trim_end_matches(".md").to_lowercase()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_and_renders_frontmatter() {
        let text = "---\ntitle: \"A page\"\ntags: [one, \"two\"]\nlinks:\n  - b.md\n  - c.md\n---\n\n# A page\n\nBody [[Other|alias]] text.\n";
        let doc = parse(text);
        assert_eq!(get_one(&doc.fields, "title").as_deref(), Some("A page"));
        assert_eq!(get(&doc.fields, "tags"), vec!["one".to_owned(), "two".to_owned()]);
        assert_eq!(get(&doc.fields, "links"), vec!["b.md".to_owned(), "c.md".to_owned()]);
        assert!(doc.body.starts_with("# A page"));
        let again = parse(&render(&doc.fields, &doc.body));
        assert_eq!(get_one(&again.fields, "title").as_deref(), Some("A page"));
        assert_eq!(get(&again.fields, "tags").len(), 2);
    }

    #[test]
    fn plain_text_has_no_frontmatter() {
        let doc = parse("# Just a heading\n");
        assert!(doc.fields.is_empty());
        assert_eq!(doc.body, "# Just a heading\n");
    }

    #[test]
    fn extracts_wikilinks() {
        let links = wikilinks("See [[Alpha]] and [[Beta|the beta]] and [[Gamma#Part]].");
        assert_eq!(links.len(), 3);
        assert_eq!(links[0].target, "Alpha");
        assert_eq!(links[1].alias.as_deref(), Some("the beta"));
        assert_eq!(links[2].target, "Gamma");
        assert!(wikilinks("[[broken").is_empty());
        assert!(wikilinks("[single]").is_empty());
    }

    #[test]
    fn title_falls_back() {
        let fields = Vec::new();
        assert_eq!(title_of(&fields, "# Heading\n", "wiki/x.md"), "Heading");
        assert_eq!(title_of(&fields, "text", "wiki/my-page.md"), "my page");
        let mut f = Vec::new();
        set(&mut f, "title", vec!["Explicit".to_owned()]);
        assert_eq!(title_of(&f, "# Heading", "wiki/x.md"), "Explicit");
    }
}
