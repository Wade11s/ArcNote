//! Link graph and backlinks over wiki/ and notes/ pages, built from wikilinks.

use std::collections::{BTreeMap, BTreeSet};

use crate::markdown;

/// One page that links to or from another.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PageRef {
    pub path: String,
    pub title: String,
    pub page_type: String,
}

/// A node of the Wiki Graph.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GraphNode {
    pub id: String,
    pub caption: String,
    pub category: String,
}

/// A directed link between two pages.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GraphEdge {
    pub from: String,
    pub to: String,
}

#[derive(Debug, Default, Clone)]
pub struct Graph {
    pub nodes: Vec<GraphNode>,
    pub edges: Vec<GraphEdge>,
}

/// A page read from disk: its path, its frontmatter fields and body.
pub struct PageDoc {
    pub path: String,
    pub fields: markdown::Fields,
    pub body: String,
}

impl PageDoc {
    pub fn title(&self) -> String {
        markdown::title_of(&self.fields, &self.body, &self.path)
    }

    pub fn page_type(&self) -> String {
        markdown::get_one(&self.fields, "type").unwrap_or_else(|| {
            if self.path.starts_with("notes/") { "note".to_owned() } else { "concept".to_owned() }
        })
    }

    pub fn ref_of(&self) -> PageRef {
        PageRef { path: self.path.clone(), title: self.title(), page_type: self.page_type() }
    }
}

/// Resolves a wikilink target to a page path by file stem or title, case-insensitive.
pub fn resolve_target(target: &str, pages: &[PageDoc]) -> Option<String> {
    let want = target.trim().to_lowercase();
    if want.is_empty() {
        return None;
    }
    if let Some(p) = pages.iter().find(|p| markdown::stem(&p.path) == want) {
        return Some(p.path.clone());
    }
    if let Some(p) = pages.iter().find(|p| p.title().to_lowercase() == want) {
        return Some(p.path.clone());
    }
    None
}

/// The outgoing links of one page as resolved page paths, deduplicated in order.
pub fn outgoing(page: &PageDoc, pages: &[PageDoc]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for link in markdown::wikilinks(&page.body) {
        if let Some(path) = resolve_target(&link.target, pages) {
            if path != page.path && !out.contains(&path) {
                out.push(path);
            }
        }
    }
    out
}

/// Unresolved wikilink targets of one page, in order.
pub fn missing_targets(page: &PageDoc, pages: &[PageDoc]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for link in markdown::wikilinks(&page.body) {
        if resolve_target(&link.target, pages).is_none() && !out.contains(&link.target) {
            out.push(link.target);
        }
    }
    out
}

/// Pages that link to `path`.
pub fn backlinks(path: &str, pages: &[PageDoc]) -> Vec<PageRef> {
    let mut out = Vec::new();
    for p in pages {
        if p.path == path {
            continue;
        }
        if outgoing(p, pages).iter().any(|t| t == path) {
            out.push(p.ref_of());
        }
    }
    out
}

/// The whole graph: one node per page and one edge per resolved link.
pub fn build(pages: &[PageDoc]) -> Graph {
    let mut nodes = Vec::new();
    let mut edges = Vec::new();
    let mut seen: BTreeSet<(String, String)> = BTreeSet::new();
    for p in pages {
        nodes.push(GraphNode { id: p.path.clone(), caption: p.title(), category: p.page_type() });
        for to in outgoing(p, pages) {
            if seen.insert((p.path.clone(), to.clone())) {
                edges.push(GraphEdge { from: p.path.clone(), to });
            }
        }
    }
    Graph { nodes, edges }
}

/// Page count by type, for summaries.
pub fn counts(pages: &[PageDoc]) -> BTreeMap<String, usize> {
    let mut out = BTreeMap::new();
    for p in pages {
        *out.entry(p.page_type()).or_insert(0) += 1;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn page(path: &str, body: &str) -> PageDoc {
        PageDoc { path: path.to_owned(), fields: Vec::new(), body: body.to_owned() }
    }

    #[test]
    fn resolves_by_stem_and_title() {
        let pages = vec![
            PageDoc { path: "wiki/llm-wiki.md".to_owned(), fields: vec![("title".to_owned(), vec!["LLM Wiki".to_owned()])], body: String::new() },
            page("wiki/other.md", "x"),
        ];
        assert_eq!(resolve_target("llm-wiki", &pages).as_deref(), Some("wiki/llm-wiki.md"));
        assert_eq!(resolve_target("llm wiki", &pages).as_deref(), Some("wiki/llm-wiki.md"));
        assert_eq!(resolve_target("missing", &pages), None);
    }

    #[test]
    fn builds_edges_and_backlinks() {
        let pages = vec![
            page("wiki/a.md", "links [[b]] and [[missing]]"),
            page("wiki/b.md", "links [[a]]"),
            page("wiki/c.md", "no links"),
        ];
        let g = build(&pages);
        assert_eq!(g.nodes.len(), 3);
        assert_eq!(g.edges.len(), 2);
        assert_eq!(backlinks("wiki/a.md", &pages).len(), 1);
        assert_eq!(backlinks("wiki/a.md", &pages)[0].path, "wiki/b.md");
        assert_eq!(missing_targets(&pages[0], &pages), vec!["missing".to_owned()]);
    }
}
