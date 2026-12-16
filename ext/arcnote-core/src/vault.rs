//! The Vault: a plain Markdown folder with raw sources, wiki pages, notes, assets, index, log
//! and Git history. File reads and writes are pure filesystem work; Git goes through git.rs.

use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};

use nsh_core::prelude::*;
use sha2::{Digest, Sha256};

use crate::{git, graph, markdown, paths, search};

/// A captured page in raw/, with its Source metadata.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct Source {
    pub id: String,
    pub url: String,
    pub title: String,
    pub captured_at: String,
    pub content_hash: String,
    pub markdown_path: String,
    pub selection: Option<String>,
    pub status: String,
    pub assets: Vec<String>,
}

/// A page reference: path, title and type.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct PageRef {
    pub path: String,
    pub title: String,
    pub page_type: String,
}

/// A Wiki page or Note with its parsed metadata and body.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct WikiPage {
    pub path: String,
    pub title: String,
    pub page_type: String,
    pub tags: Vec<String>,
    pub sources: Vec<String>,
    pub updated_at: String,
    pub status: String,
    pub links: Vec<String>,
    pub body: String,
}

/// What the Vault holds, by folder.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct VaultTree {
    pub wiki: Vec<PageRef>,
    pub notes: Vec<PageRef>,
    pub raw: Vec<Source>,
}

/// A node of the Wiki Graph.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct GraphNode {
    pub id: String,
    pub caption: String,
    pub category: String,
}

/// A directed link between two pages.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct GraphEdge {
    pub from: String,
    pub to: String,
}

/// The Wiki link graph.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct Graph {
    pub nodes: Vec<GraphNode>,
    pub edges: Vec<GraphEdge>,
}

/// A search result.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct SearchHit {
    pub path: String,
    pub title: String,
    pub snippet: String,
    pub score: f64,
}

/// One Lint finding.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct LintItem {
    pub id: String,
    pub severity: String,
    pub kind: String,
    pub pages: Vec<String>,
    pub evidence: String,
    pub suggested_fix: String,
}

/// One Git commit of the Vault.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct GitCommit {
    pub sha: String,
    pub message: String,
    pub author: String,
    pub time: String,
}

/// One file an LLM operation writes. `kind` is "write" or "patch"; a patch is `old >>> new`.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct FileWrite {
    pub path: String,
    pub kind: String,
    pub content: String,
    pub patch: String,
}

/// What an applied write set touched and the commit it made.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct CommitResult {
    pub commit: Option<String>,
    pub touched: Vec<String>,
}

/// The Vault core: structure, pages, sources, graph, search, lint and Git.
#[module]
pub struct Vault;

#[module]
impl Vault {
    /// Creates the Vault folder structure, Schema, index, log and Git repository. Idempotent.
    pub fn init(root: String) -> Result<(), String> {
        init_at(Path::new(&root))
    }

    /// The Vault contents grouped by folder.
    pub fn tree(root: String) -> VaultTree {
        tree_at(Path::new(&root))
    }

    /// One page with its metadata and body.
    pub fn page(root: String, path: String) -> Result<WikiPage, String> {
        page_at(Path::new(&root), &path)
    }

    /// Reads any Vault file as text.
    pub fn read(root: String, path: String) -> Result<String, String> {
        read_at(Path::new(&root), &path)
    }

    /// Writes a page as the LLM ("llm") or the user ("user"), enforcing the path allowlist.
    pub fn write_page(root: String, path: String, title: String, body: String, actor: String) -> Result<WikiPage, String> {
        write_page_at(Path::new(&root), &path, &title, &body, &actor)
    }

    /// Deletes a page as the LLM or the user. Never touches raw/.
    pub fn delete_page(root: String, path: String, actor: String) -> Result<(), String> {
        delete_page_at(Path::new(&root), &path, &actor)
    }

    /// Appends one line to log.md.
    pub fn append_log(root: String, line: String) -> Result<(), String> {
        append_log_at(Path::new(&root), &line)
    }

    /// The contents of index.md, or an empty string.
    pub fn read_index(root: String) -> String {
        read_index_at(Path::new(&root))
    }

    /// Replaces index.md.
    pub fn write_index(root: String, text: String, actor: String) -> Result<(), String> {
        write_index_at(Path::new(&root), &text, &actor)
    }

    /// Sets one frontmatter field of a page from a JSON string or array of strings, as the
    /// LLM or the user. Other fields and the body stay as they are.
    pub fn set_field(root: String, path: String, key: String, value_json: String, actor: String) -> Result<WikiPage, String> {
        set_field_at(Path::new(&root), &path, &key, &value_json, &actor)
    }

    /// Writes a captured page to raw/ and returns its Source record. raw/ is append-only.
    pub fn capture(root: String, url: String, title: String, captured_at: String, markdown_body: String, selection: Option<String>) -> Result<Source, String> {
        capture_at(Path::new(&root), &url, &title, &captured_at, &markdown_body, selection.as_deref())
    }

    /// Every Source in raw/, newest first.
    pub fn sources(root: String) -> Vec<Source> {
        sources_at(Path::new(&root))
    }

    /// Source status is derived from the wiki pages that cite the Source. raw/ is never edited.
    pub fn source_status(root: String, id: String) -> String {
        sources_at(Path::new(&root)).into_iter().find(|s| s.id == id).map(|s| s.status).unwrap_or_else(|| "inbox".to_owned())
    }

    /// Pages that link to `path`.
    pub fn backlinks(root: String, path: String) -> Vec<PageRef> {
        backlinks_at(Path::new(&root), &path)
    }

    /// The Wiki link graph over wiki/ and notes/.
    pub fn graph(root: String) -> Graph {
        graph_at(Path::new(&root))
    }

    /// Full-text search over wiki/, notes/ and raw/.
    pub fn search(root: String, query: String, limit: usize) -> Vec<SearchHit> {
        search_at(Path::new(&root), &query, limit)
    }

    /// Deterministic Lint checks: orphans, missing pages, missing links, stale claims, gaps.
    pub fn lint_scan(root: String) -> Vec<LintItem> {
        lint_scan_at(Path::new(&root))
    }

    /// Stages everything and commits. None when nothing changed.
    pub fn commit(root: String, message: String) -> Result<Option<String>, String> {
        git::commit_all(Path::new(&root), &message)
    }

    /// Git history of the Vault, or of one path.
    pub fn history(root: String, path: Option<String>, limit: usize) -> Vec<GitCommit> {
        git::history(Path::new(&root), path.as_deref(), limit)
            .into_iter()
            .map(|c| GitCommit { sha: c.sha, message: c.message, author: c.author, time: c.time })
            .collect()
    }

    /// Reverts one commit with a new commit. Refuses raw/ and the first commit.
    pub fn rollback(root: String, sha: String) -> Result<String, String> {
        git::rollback(Path::new(&root), &sha)
    }

    /// Applies a set of LLM writes atomically: every path is validated first, then all files are
    /// written, the log line appended and one commit made. Nothing is written on any error.
    pub fn apply_writes(root: String, writes: Vec<FileWrite>, message: String, log_line: String) -> Result<CommitResult, String> {
        apply_writes_at(Path::new(&root), &writes, &message, &log_line)
    }

    /// The default Schema text written to AGENTS.md.
    pub fn default_schema() -> String {
        DEFAULT_SCHEMA.to_owned()
    }
}

pub const DEFAULT_SCHEMA: &str = "# ArcNote Vault Schema

This folder is an LLM-maintained Markdown Wiki. The user and the LLM evolve this Schema together.

## Folders

- `raw/`: captured pages, append-only, never edited or deleted.
- `wiki/`: LLM-maintained pages: entity, concept, source, comparison, synthesis, overview.
- `notes/`: human notes. The LLM may edit a note only when the user asks.
- `assets/`: images and attachments.

## Page format

Every page has frontmatter: `title`, `type`, `tags`, `sources`, `updatedAt`, `status`.

- Page types: entity, concept, source, comparison, synthesis, overview, note.
- Status: draft, current, stale.
- Link other pages with `[[Page Title]]`.
- Cite sources with their Source id, e.g. `[src:<id>]`.

## Operations

- Ingest: read a Source, write a summary page, update related pages, update index.md, append log.md.
- Query: answer with citations to existing wiki pages or sources.
- Lint: find contradictions, stale claims, orphans, missing pages, missing links, gaps.
- File answer: save a Chat answer as a wiki page and update index.md and log.md.
";

fn root_of(root: &Path) -> Result<PathBuf, String> {
    if root.as_os_str().is_empty() {
        return Err("vault root is empty".to_owned());
    }
    fs::create_dir_all(root).map_err(|e| format!("cannot create vault: {e}"))?;
    Ok(root.to_path_buf())
}

fn abs(root: &Path, rel: &str) -> Result<PathBuf, String> {
    let rel = paths::normalize_rel(rel)?;
    Ok(root.join(rel))
}

pub fn init_at(root: &Path) -> Result<(), String> {
    let root = root_of(root)?;
    for dir in ["raw", "wiki", "notes", "assets"] {
        fs::create_dir_all(root.join(dir)).map_err(|e| e.to_string())?;
    }
    let schema = root.join("AGENTS.md");
    if !schema.exists() {
        fs::write(&schema, DEFAULT_SCHEMA).map_err(|e| e.to_string())?;
    }
    let index = root.join("index.md");
    if !index.exists() {
        fs::write(&index, "# Index\n\nNo pages yet.\n").map_err(|e| e.to_string())?;
    }
    let log = root.join("log.md");
    if !log.exists() {
        fs::write(&log, "# Log\n").map_err(|e| e.to_string())?;
    }
    git::init(&root)?;
    git::commit_all(&root, "vault: init")?;
    Ok(())
}

fn list_md(dir: &Path) -> Vec<String> {
    let mut out = Vec::new();
    fn walk(base: &Path, dir: &Path, out: &mut Vec<String>) {
        let Ok(entries) = fs::read_dir(dir) else { return };
        let mut names: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
        names.sort();
        for p in names {
            if p.is_dir() {
                walk(base, &p, out);
            } else if p.extension().and_then(|e| e.to_str()) == Some("md") {
                if let Ok(rel) = p.strip_prefix(base) {
                    out.push(rel.to_string_lossy().replace('\\', "/"));
                }
            }
        }
    }
    if dir.exists() {
        walk(dir, dir, &mut out);
    }
    out
}

fn read_doc(root: &Path, rel: &str) -> Result<markdown::Doc, String> {
    let path = abs(root, rel)?;
    let text = fs::read_to_string(&path).map_err(|e| format!("cannot read {rel}: {e}"))?;
    Ok(markdown::parse(&text))
}

fn page_docs(root: &Path, dirs: &[&str]) -> Vec<graph::PageDoc> {
    let mut out = Vec::new();
    for dir in dirs {
        for rel in list_md(&root.join(dir)) {
            let full = format!("{dir}/{rel}");
            if let Ok(doc) = read_doc(root, &full) {
                out.push(graph::PageDoc { path: full, fields: doc.fields, body: doc.body });
            }
        }
    }
    out
}

fn to_page(doc: &graph::PageDoc) -> WikiPage {
    WikiPage {
        path: doc.path.clone(),
        title: doc.title(),
        page_type: doc.page_type(),
        tags: markdown::get(&doc.fields, "tags"),
        sources: markdown::get(&doc.fields, "sources"),
        updated_at: markdown::get_one(&doc.fields, "updatedAt").unwrap_or_default(),
        status: markdown::get_one(&doc.fields, "status").unwrap_or_else(|| "current".to_owned()),
        links: graph::outgoing(doc, &[]),
        body: doc.body.clone(),
    }
}

pub fn tree_at(root: &Path) -> VaultTree {
    let wiki = page_docs(root, &["wiki"]).iter().map(|d| PageRef { path: d.path.clone(), title: d.title(), page_type: d.page_type() }).collect();
    let notes = page_docs(root, &["notes"]).iter().map(|d| PageRef { path: d.path.clone(), title: d.title(), page_type: "note".to_owned() }).collect();
    let raw = sources_at(root);
    VaultTree { wiki, notes, raw }
}

pub fn page_at(root: &Path, path: &str) -> Result<WikiPage, String> {
    let rel = paths::allow_read(path)?;
    let doc = read_doc(root, &rel)?;
    let pages = page_docs(root, &["wiki", "notes"]);
    let pd = graph::PageDoc { path: rel.clone(), fields: doc.fields, body: doc.body };
    let mut page = to_page(&pd);
    page.links = graph::outgoing(&pd, &pages);
    Ok(page)
}

pub fn read_at(root: &Path, path: &str) -> Result<String, String> {
    let rel = paths::allow_read(path)?;
    fs::read_to_string(root.join(rel)).map_err(|e| format!("cannot read {path}: {e}"))
}

pub fn write_page_at(root: &Path, path: &str, title: &str, body: &str, actor: &str) -> Result<WikiPage, String> {
    let root = root_of(root)?;
    let rel = match actor {
        "llm" => paths::allow_llm_write(path)?,
        _ => paths::allow_user_write(path)?,
    };
    let full = root.join(&rel);
    let mut fields = if full.exists() {
        read_doc(&root, &rel)?.fields
    } else {
        Vec::new()
    };
    if !title.is_empty() {
        markdown::set(&mut fields, "title", vec![title.to_owned()]);
    }
    if markdown::get(&fields, "type").is_empty() {
        let kind = if rel.starts_with("notes/") { "note" } else { "concept" };
        markdown::set(&mut fields, "type", vec![kind.to_owned()]);
    }
    if markdown::get(&fields, "status").is_empty() {
        markdown::set(&mut fields, "status", vec!["current".to_owned()]);
    }
    markdown::set(&mut fields, "updatedAt", vec![now_iso()]);
    if let Some(parent) = full.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let pages = page_title_stems(&root);
    let text = rewrite_title_links(&markdown::render(&fields, body), &pages);
    fs::write(&full, text).map_err(|e| e.to_string())?;
    page_at(&root, &rel)
}

pub fn set_field_at(root: &Path, path: &str, key: &str, value_json: &str, actor: &str) -> Result<WikiPage, String> {
    let root = root_of(root)?;
    let rel = match actor {
        "llm" => paths::allow_llm_write(path)?,
        _ => paths::allow_user_write(path)?,
    };
    if !matches!(key, "status" | "sources" | "tags" | "type" | "title" | "aliases" | "updatedAt") {
        return Err(format!("frontmatter field {key} is not editable"));
    }
    let value: serde_json::Value = serde_json::from_str(value_json).map_err(|e| format!("invalid value: {e}"))?;
    let values: Vec<String> = match value {
        serde_json::Value::String(s) => vec![s],
        serde_json::Value::Array(items) => items.into_iter().filter_map(|v| v.as_str().map(|s| s.to_owned())).collect(),
        _ => return Err("value must be a string or an array of strings".to_owned()),
    };
    let full = root.join(&rel);
    let mut fields = read_doc(&root, &rel)?.fields;
    markdown::set(&mut fields, key, values);
    markdown::set(&mut fields, "updatedAt", vec![now_iso()]);
    let doc = read_doc(&root, &rel)?;
    let pages = page_title_stems(&root);
    let text = rewrite_title_links(&markdown::render(&fields, &doc.body), &pages);
    fs::write(&full, text).map_err(|e| e.to_string())?;
    page_at(&root, &rel)
}

pub fn delete_page_at(root: &Path, path: &str, actor: &str) -> Result<(), String> {
    let rel = match actor {
        "llm" => paths::allow_llm_write(path)?,
        _ => paths::allow_user_write(path)?,
    };
    if rel == "AGENTS.md" || rel == "index.md" || rel == "log.md" {
        return Err(format!("{rel} cannot be deleted"));
    }
    let full = root.join(&rel);
    if !full.exists() {
        return Err(format!("no such page: {rel}"));
    }
    fs::remove_file(full).map_err(|e| e.to_string())
}

pub fn append_log_at(root: &Path, line: &str) -> Result<(), String> {
    let root = root_of(root)?;
    let log = root.join("log.md");
    let mut text = fs::read_to_string(&log).unwrap_or_else(|_| "# Log\n".to_owned());
    if !text.ends_with('\n') {
        text.push('\n');
    }
    text.push_str(line.trim_end());
    text.push('\n');
    fs::write(&log, text).map_err(|e| e.to_string())
}

pub fn read_index_at(root: &Path) -> String {
    fs::read_to_string(root.join("index.md")).unwrap_or_default()
}

pub fn write_index_at(root: &Path, text: &str, actor: &str) -> Result<(), String> {
    let root = root_of(root)?;
    if actor == "llm" {
        paths::allow_llm_write("index.md")?;
    }
    fs::write(root.join("index.md"), text).map_err(|e| e.to_string())
}

fn sha_hex(text: &str) -> String {
    let mut h = Sha256::new();
    h.update(text.as_bytes());
    h.finalize().iter().map(|b| format!("{b:02x}")).collect()
}

fn frontmatter_value(text: &str) -> String {
    text.replace(['\n', '\r'], " ").replace('"', "'").trim().to_owned()
}

pub fn capture_at(root: &Path, url: &str, title: &str, captured_at: &str, markdown_body: &str, selection: Option<&str>) -> Result<Source, String> {
    let root = root_of(root)?;
    let dir = root.join("raw");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let stamp: String = captured_at.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    let base = format!("{}-{}", paths::slug(title), if stamp.is_empty() { "capture".to_owned() } else { stamp });
    let mut name = format!("{base}.md");
    let mut n = 2;
    while dir.join(&name).exists() {
        name = format!("{base}-{n}.md");
        n += 1;
    }
    let id = sha_hex(&format!("{url}|{captured_at}"))[..16].to_owned();
    let content_hash = sha_hex(markdown_body)[..16].to_owned();
    let selection_value = selection.map(frontmatter_value).filter(|s| !s.is_empty());
    let mut front = String::from("---\n");
    front.push_str(&format!("url: \"{}\"\n", frontmatter_value(url)));
    front.push_str(&format!("title: \"{}\"\n", frontmatter_value(title)));
    front.push_str(&format!("capturedAt: \"{}\"\n", frontmatter_value(captured_at)));
    front.push_str(&format!("sourceId: \"{id}\"\n"));
    front.push_str(&format!("contentHash: \"{content_hash}\"\n"));
    front.push_str("status: \"inbox\"\n");
    front.push_str("assets: []\n");
    if let Some(sel) = &selection_value {
        front.push_str(&format!("selection: \"{sel}\"\n"));
    }
    front.push_str("---\n\n");
    let body = format!("{front}{}\n", markdown_body.trim_end());
    let rel = format!("raw/{name}");
    fs::write(dir.join(&name), body).map_err(|e| e.to_string())?;
    let _ = git::commit_all(&root, &format!("capture: {title}"));
    Ok(Source {
        id,
        url: url.to_owned(),
        title: title.to_owned(),
        captured_at: captured_at.to_owned(),
        content_hash,
        markdown_path: rel,
        selection: selection_value,
        status: "inbox".to_owned(),
        assets: Vec::new(),
    })
}

fn parse_source(rel: &str, text: &str) -> Source {
    let doc = markdown::parse(text);
    let url = markdown::get_one(&doc.fields, "url").unwrap_or_default();
    let title = markdown::get_one(&doc.fields, "title").unwrap_or_default();
    let captured_at = markdown::get_one(&doc.fields, "capturedAt").unwrap_or_default();
    let id = markdown::get_one(&doc.fields, "sourceId").unwrap_or_else(|| sha_hex(&format!("{url}|{captured_at}"))[..16].to_owned());
    let content_hash = markdown::get_one(&doc.fields, "contentHash").unwrap_or_default();
    let status = "inbox".to_owned();
    let selection = markdown::get_one(&doc.fields, "selection");
    let assets = markdown::get(&doc.fields, "assets");
    Source {
        id,
        url,
        title,
        captured_at,
        content_hash,
        markdown_path: rel.to_owned(),
        selection,
        status,
        assets,
    }
}

/// Sources in raw/, newest first. A Source is ingested when some wiki page cites its id in its
/// sources frontmatter or body; raw/ itself is never edited.
pub fn sources_at(root: &Path) -> Vec<Source> {
    let pages = page_docs(root, &["wiki", "notes"]);
    let mut ingested: BTreeSet<String> = BTreeSet::new();
    for page in &pages {
        for id in markdown::get(&page.fields, "sources") {
            ingested.insert(id);
        }
        for id in cited_source_ids(&page.body) {
            ingested.insert(id);
        }
    }
    let mut out: Vec<Source> = Vec::new();
    for rel in list_md(&root.join("raw")) {
        let full = format!("raw/{rel}");
        if let Ok(text) = fs::read_to_string(root.join(&full)) {
            let mut source = parse_source(&full, &text);
            if ingested.contains(&source.id) {
                source.status = "ingested".to_owned();
            }
            out.push(source);
        }
    }
    out.sort_by(|a, b| b.captured_at.cmp(&a.captured_at));
    out
}

/// Source ids cited in a body as [src:<id>].
pub fn cited_source_ids(body: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let mut rest = body;
    while let Some(at) = rest.find("[src:") {
        let after = &rest[at + 5..];
        let end = after.find(']').unwrap_or(0);
        let id = after[..end].trim().to_owned();
        if !id.is_empty() && !out.contains(&id) {
            out.push(id);
        }
        rest = &after[end..];
    }
    out
}

pub fn backlinks_at(root: &Path, path: &str) -> Vec<PageRef> {
    let rel = match paths::normalize_rel(path) {
        Ok(r) => r,
        Err(_) => return Vec::new(),
    };
    let pages = page_docs(root, &["wiki", "notes"]);
    graph::backlinks(&rel, &pages).into_iter().map(|r| PageRef { path: r.path, title: r.title, page_type: r.page_type }).collect()
}

pub fn graph_at(root: &Path) -> Graph {
    let pages = page_docs(root, &["wiki", "notes"]);
    let g = graph::build(&pages);
    Graph {
        nodes: g.nodes.into_iter().map(|n| GraphNode { id: n.id, caption: n.caption, category: n.category }).collect(),
        edges: g.edges.into_iter().map(|e| GraphEdge { from: e.from, to: e.to }).collect(),
    }
}

pub fn search_at(root: &Path, query: &str, limit: usize) -> Vec<SearchHit> {
    let mut docs: Vec<(String, markdown::Fields, String)> = Vec::new();
    for pd in page_docs(root, &["wiki", "notes"]) {
        docs.push((pd.path, pd.fields, pd.body));
    }
    for rel in list_md(&root.join("raw")) {
        let full = format!("raw/{rel}");
        if let Ok(doc) = read_doc(root, &full) {
            docs.push((full, doc.fields, doc.body));
        }
    }
    search::search_docs(&docs, query, limit)
        .into_iter()
        .map(|h| SearchHit { path: h.path, title: h.title, snippet: h.snippet, score: h.score })
        .collect()
}

pub fn lint_scan_at(root: &Path) -> Vec<LintItem> {
    let pages = page_docs(root, &["wiki", "notes"]);
    let mut items: Vec<LintItem> = Vec::new();
    let mut n = 0;
    let mut push = |severity: &str, kind: &str, pages: Vec<String>, evidence: String, suggested_fix: String| {
        n += 1;
        items.push(LintItem {
            id: format!("lint-{n}"),
            severity: severity.to_owned(),
            kind: kind.to_owned(),
            pages,
            evidence,
            suggested_fix,
        });
    };
    for page in &pages {
        let out = graph::outgoing(page, &pages);
        let back = graph::backlinks(&page.path, &pages);
        if out.is_empty() && back.is_empty() && page.path.starts_with("wiki/") {
            push("warning", "orphan", vec![page.path.clone()], format!("{} has no incoming or outgoing links", page.path), "Link this page from a related page or the index.".to_owned());
        }
        for missing in graph::missing_targets(page, &pages) {
            push("warning", "missing-page", vec![page.path.clone()], format!("{} links to [[{}]], which does not exist", page.path, missing), format!("Create the page \"{missing}\" or fix the link."));
        }
        for other in &pages {
            if other.path == page.path || other.path.starts_with("notes/") && page.path.starts_with("notes/") {
                continue;
            }
            let title = other.title();
            if title.len() < 4 {
                continue;
            }
            let linked = markdown::wikilinks(&page.body).iter().any(|l| l.target.eq_ignore_ascii_case(&title) || l.target.eq_ignore_ascii_case(&markdown::stem(&other.path)));
            if !linked && page.body.to_lowercase().contains(&title.to_lowercase()) {
                push("info", "missing-link", vec![page.path.clone(), other.path.clone()], format!("{} mentions \"{title}\" without a wikilink", page.path), format!("Link it as [[{}]].", title));
            }
        }
        let status = markdown::get_one(&page.fields, "status").unwrap_or_default();
        if status == "stale" {
            push("warning", "stale", vec![page.path.clone()], format!("{} is marked stale", page.path), "Review the page and update its claims.".to_owned());
        }
        let sources = markdown::get(&page.fields, "sources");
        let page_type = page.page_type();
        if page.path.starts_with("wiki/") && sources.is_empty() && page_type != "overview" {
            push("info", "gap", vec![page.path.clone()], format!("{} has no cited sources", page.path), "Add the Source ids it is based on.".to_owned());
        }
    }
    items
}

pub fn apply_writes_at(root: &Path, writes: &[FileWrite], message: &str, log_line: &str) -> Result<CommitResult, String> {
    let root = root_of(root)?;
    init_at(&root)?;
    let mut planned: Vec<(String, String, Option<String>)> = Vec::new();
    let mut seen: BTreeSet<String> = BTreeSet::new();
    for w in writes {
        let rel = paths::allow_llm_write(&w.path)?;
        if !seen.insert(rel.clone()) {
            return Err(format!("duplicate write for {rel}"));
        }
        let full = root.join(&rel);
        let before = fs::read_to_string(&full).ok();
        let after = match w.kind.as_str() {
            "patch" => {
                let current = before.clone().ok_or_else(|| format!("cannot patch missing file {rel}"))?;
                let (old, new) = w.patch.split_once(">>>").ok_or_else(|| format!("patch for {rel} must be old >>> new"))?;
                let (old, new) = (old.trim(), new.trim());
                if old.is_empty() || !current.contains(old) {
                    return Err(format!("patch for {rel} does not match the current text"));
                }
                current.replacen(old, new, 1)
            }
            _ => w.content.clone(),
        };
        planned.push((rel, after, before));
    }
    let mut pages = page_title_stems(&root);
    for (rel, after, _) in &planned {
        let doc = markdown::parse(after);
        let title = markdown::title_of(&doc.fields, &doc.body, rel);
        let stem = markdown::stem(rel);
        if !pages.iter().any(|(t, s)| t.eq_ignore_ascii_case(&title) && s == &stem) {
            pages.push((title, stem));
        }
    }
    let log_before = fs::read_to_string(root.join("log.md")).ok();
    let mut touched: Vec<String> = Vec::new();
    let mut restore = |planned: &[(String, String, Option<String>)], log_before: &Option<String>| {
        for (rel, _, before) in planned {
            let full = root.join(rel);
            match before {
                Some(text) => {
                    let _ = fs::write(&full, text);
                }
                None => {
                    let _ = fs::remove_file(&full);
                }
            }
        }
        match log_before {
            Some(text) => {
                let _ = fs::write(root.join("log.md"), text);
            }
            None => {
                let _ = fs::remove_file(root.join("log.md"));
            }
        }
    };
    for (rel, after, _) in &planned {
        let full = root.join(rel);
        if let Some(parent) = full.parent() {
            let _ = fs::create_dir_all(parent);
        }
        let after = if rel == "index.md" || rel == "log.md" || rel.starts_with("wiki/") || rel.starts_with("notes/") {
            rewrite_title_links(after, &pages)
        } else {
            after.clone()
        };
        if let Err(e) = fs::write(&full, &after) {
            restore(&planned, &log_before);
            return Err(format!("cannot write {rel}: {e}"));
        }
        touched.push(rel.clone());
    }
    if !log_line.trim().is_empty() {
        if let Err(e) = append_log_at(&root, log_line) {
            restore(&planned, &log_before);
            return Err(e);
        }
        if !touched.iter().any(|t| t == "log.md") {
            touched.push("log.md".to_owned());
        }
    }
    match git::commit_all(&root, message) {
        Ok(commit) => Ok(CommitResult { commit, touched }),
        Err(e) => {
            restore(&planned, &log_before);
            Err(e)
        }
    }
}

/// Rewrites wikilinks written with a page title to [[stem|Title]] so Obsidian resolves them:
/// Obsidian resolves a wikilink by file name, and ArcNote files are slugs of their titles.
pub fn rewrite_title_links(text: &str, pages: &[(String, String)]) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(start) = rest.find("[[") {
        out.push_str(&rest[..start]);
        let after = &rest[start + 2..];
        let Some(end) = after.find("]]") else {
            out.push_str(&rest[start..]);
            return out;
        };
        let inner = &after[..end];
        let (target, alias) = match inner.split_once('|') {
            Some((t, a)) => (t, Some(a)),
            None => (inner, None),
        };
        let heading = target.split_once('#').map(|(_, h)| h);
        let name = target.split('#').next().unwrap_or("").trim();
        let hit = pages.iter().find(|(title, stem)| title.eq_ignore_ascii_case(name) && !stem.eq_ignore_ascii_case(name));
        match (hit, alias) {
            (Some((title, stem)), None) => {
                let anchor = heading.map(|h| format!("#{h}")).unwrap_or_default();
                out.push_str(&format!("[[{stem}{anchor}|{title}]]"));
            }
            _ => out.push_str(&rest[start..start + 2 + end + 2]),
        }
        rest = &after[end + 2..];
    }
    out.push_str(rest);
    out
}

fn page_title_stems(root: &Path) -> Vec<(String, String)> {
    let mut out: Vec<(String, String)> = Vec::new();
    for pd in page_docs(root, &["wiki", "notes"]) {
        out.push((pd.title(), markdown::stem(&pd.path)));
    }
    out
}

fn now_iso() -> String {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let days = secs / 86_400;
    let rem = secs % 86_400;
    let (y, m, d) = civil_from_days(days as i64);
    format!("{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z", rem / 3600, (rem % 3600) / 60, rem % 60)
}

fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (if m <= 2 { y + 1 } else { y }, m, d)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_root(name: &str) -> PathBuf {
        let root = std::env::temp_dir().join(format!("arcnote-vault-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        root
    }

    #[test]
    fn init_creates_structure_and_git() {
        let root = temp_root("init");
        init_at(&root).unwrap();
        for p in ["AGENTS.md", "index.md", "log.md", "raw", "wiki", "notes", "assets"] {
            assert!(root.join(p).exists(), "{p} missing");
        }
        assert_eq!(git::history(&root, None, 5).len(), 1);
        init_at(&root).unwrap();
        assert_eq!(git::history(&root, None, 5).len(), 1);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn writes_pages_and_reads_tree() {
        let root = temp_root("pages");
        init_at(&root).unwrap();
        let page = write_page_at(&root, "wiki/llm-wiki.md", "LLM Wiki", "Body [[Other]].", "llm").unwrap();
        assert_eq!(page.title, "LLM Wiki");
        assert_eq!(page.page_type, "concept");
        let tree = tree_at(&root);
        assert_eq!(tree.wiki.len(), 1);
        assert!(tree.notes.is_empty());
        assert!(write_page_at(&root, "raw/x.md", "x", "x", "llm").is_err());
        assert!(delete_page_at(&root, "raw/x.md", "llm").is_err());
        assert!(write_page_at(&root, "notes/n.md", "N", "note", "user").is_ok());
        assert_eq!(tree_at(&root).notes.len(), 1);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn captures_sources_and_keeps_raw_append_only() {
        let root = temp_root("sources");
        init_at(&root).unwrap();
        let s = capture_at(&root, "https://example.com/", "Example Domain", "2026-12-16T10:00:00Z", "# Example Domain\n\nBody", Some("selected text")).unwrap();
        assert_eq!(s.status, "inbox");
        assert_eq!(s.markdown_path, "raw/example-domain-20261216T100000Z.md");
        assert_eq!(s.selection.as_deref(), Some("selected text"));
        let list = sources_at(&root);
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].id, s.id);
        let raw_before = fs::read_to_string(root.join(&s.markdown_path)).unwrap();
        assert_eq!(sources_at(&root)[0].status, "inbox");
        write_page_at(&root, "wiki/example-domain.md", "Example Domain", &format!("# Example Domain\n\nBody [src:{}].", s.id), "llm").unwrap();
        assert_eq!(sources_at(&root)[0].status, "ingested");
        let raw_after = fs::read_to_string(root.join(&s.markdown_path)).unwrap();
        assert_eq!(raw_before, raw_after);
        delete_page_at(&root, "wiki/example-domain.md", "llm").unwrap();
        assert_eq!(sources_at(&root)[0].status, "inbox");
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn apply_writes_is_all_or_nothing() {
        let root = temp_root("apply");
        init_at(&root).unwrap();
        write_page_at(&root, "wiki/a.md", "A", "A body", "llm").unwrap();
        git::commit_all(&root, "seed").unwrap();
        let before = git::history(&root, None, 5).len();
        let bad = vec![
            FileWrite { path: "wiki/a.md".to_owned(), kind: "write".to_owned(), content: "changed".to_owned(), patch: String::new() },
            FileWrite { path: "raw/x.md".to_owned(), kind: "write".to_owned(), content: "bad".to_owned(), patch: String::new() },
        ];
        assert!(apply_writes_at(&root, &bad, "bad", "").is_err());
        assert!(fs::read_to_string(root.join("wiki/a.md")).unwrap().contains("A body"));
        assert_eq!(git::history(&root, None, 5).len(), before);
        let good = vec![
            FileWrite { path: "wiki/a.md".to_owned(), kind: "patch".to_owned(), content: String::new(), patch: "A body >>> A body updated".to_owned() },
            FileWrite { path: "wiki/b.md".to_owned(), kind: "write".to_owned(), content: "---\ntitle: \"B\"\n---\n\nB links [[A]].\n".to_owned(), patch: String::new() },
            FileWrite { path: "index.md".to_owned(), kind: "write".to_owned(), content: "# Index\n\n- [[A]]\n- [[B]]\n".to_owned(), patch: String::new() },
        ];
        let res = apply_writes_at(&root, &good, "ingest: Example", "## [2026-12-16] ingest | Example").unwrap();
        assert!(res.commit.is_some());
        assert_eq!(res.touched.len(), 4);
        assert!(fs::read_to_string(root.join("wiki/a.md")).unwrap().contains("A body updated"));
        assert!(fs::read_to_string(root.join("log.md")).unwrap().contains("ingest | Example"));
        let sha = res.commit.unwrap();
        let back = git::rollback(&root, &sha).unwrap();
        assert_ne!(back, sha);
        assert!(!root.join("wiki/b.md").exists());
        assert!(fs::read_to_string(root.join("wiki/a.md")).unwrap().contains("A body"));
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn apply_writes_restores_files_when_a_later_write_fails() {
        let root = temp_root("apply-io");
        init_at(&root).unwrap();
        write_page_at(&root, "wiki/a.md", "A", "A body", "llm").unwrap();
        git::commit_all(&root, "seed").unwrap();
        let before = fs::read_to_string(root.join("wiki/a.md")).unwrap();
        // wiki/blocked.md is a directory, so writing it fails after wiki/a.md was written.
        fs::create_dir_all(root.join("wiki/blocked.md")).unwrap();
        let writes = vec![
            FileWrite { path: "wiki/a.md".to_owned(), kind: "write".to_owned(), content: "changed".to_owned(), patch: String::new() },
            FileWrite { path: "wiki/blocked.md".to_owned(), kind: "write".to_owned(), content: "x".to_owned(), patch: String::new() },
        ];
        assert!(apply_writes_at(&root, &writes, "bad", "## log line").is_err());
        assert_eq!(fs::read_to_string(root.join("wiki/a.md")).unwrap(), before);
        assert!(!fs::read_to_string(root.join("log.md")).unwrap().contains("log line"));
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn rewrites_title_links_for_obsidian() {
        let pages = vec![("Example Domain".to_owned(), "example-domain".to_owned()), ("Overview".to_owned(), "overview".to_owned())];
        let out = rewrite_title_links("See [[Example Domain]], [[Example Domain|shown]], [[Overview]] and [[Example Domain#Part]].", &pages);
        assert_eq!(out, "See [[example-domain|Example Domain]], [[Example Domain|shown]], [[Overview]] and [[example-domain#Part|Example Domain]].");
        let root = temp_root("links");
        init_at(&root).unwrap();
        write_page_at(&root, "wiki/example-domain.md", "Example Domain", "# Example Domain\n\nBody.", "llm").unwrap();
        write_page_at(&root, "wiki/overview.md", "Overview", "# Overview\n\nSee [[Example Domain]].", "llm").unwrap();
        let text = fs::read_to_string(root.join("wiki/overview.md")).unwrap();
        assert!(text.contains("[[example-domain|Example Domain]]"), "got: {text}");
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn sets_frontmatter_fields() {
        let root = temp_root("fields");
        init_at(&root).unwrap();
        write_page_at(&root, "wiki/a.md", "Alpha", "# Alpha\n\nBody.", "llm").unwrap();
        let page = set_field_at(&root, "wiki/a.md", "sources", "[\"abc123\"]", "llm").unwrap();
        assert_eq!(page.sources, vec!["abc123".to_owned()]);
        assert!(page.body.contains("Body."));
        let page = set_field_at(&root, "wiki/a.md", "status", "\"stale\"", "llm").unwrap();
        assert_eq!(page.status, "stale");
        let page = set_field_at(&root, "wiki/a.md", "status", "\"current\"", "llm").unwrap();
        assert_eq!(page.status, "current");
        assert!(set_field_at(&root, "wiki/a.md", "status", "\"x\"", "llm").is_ok());
        assert!(set_field_at(&root, "raw/x.md", "status", "\"x\"", "llm").is_err());
        assert!(set_field_at(&root, "wiki/a.md", "evil", "\"x\"", "llm").is_err());
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn backlinks_graph_search_and_lint() {
        let root = temp_root("graph");
        init_at(&root).unwrap();
        write_page_at(&root, "wiki/a.md", "Alpha", "Links [[Beta]] and [[Missing]] and mentions Gamma.", "llm").unwrap();
        write_page_at(&root, "wiki/b.md", "Beta", "Links [[Alpha]].", "llm").unwrap();
        write_page_at(&root, "wiki/c.md", "Gamma", "No links here.", "llm").unwrap();
        write_page_at(&root, "wiki/d.md", "Delta", "Orphan page.", "llm").unwrap();
        let back = backlinks_at(&root, "wiki/a.md");
        assert_eq!(back.len(), 1);
        assert_eq!(back[0].path, "wiki/b.md");
        let g = graph_at(&root);
        assert_eq!(g.nodes.len(), 4);
        assert_eq!(g.edges.len(), 2);
        let hits = search_at(&root, "links", 10);
        assert!(hits.len() >= 2);
        let lint = lint_scan_at(&root);
        let kinds: Vec<&str> = lint.iter().map(|i| i.kind.as_str()).collect();
        assert!(kinds.contains(&"missing-page"));
        assert!(kinds.contains(&"orphan"));
        assert!(kinds.contains(&"missing-link"));
        assert!(kinds.contains(&"gap"));
        let _ = fs::remove_dir_all(&root);
    }
}
