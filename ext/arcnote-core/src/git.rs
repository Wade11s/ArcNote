//! Git history for the Vault, through the system `git` binary. Every operation runs in the
//! Vault root and never rewrites history: rollback is a revert commit.

use std::fs;
use std::path::Path;
use std::process::Command;

fn git(root: &Path, args: &[&str]) -> Result<String, String> {
    let out = Command::new("git")
        .arg("-C")
        .arg(root)
        .args(args)
        .output()
        .map_err(|e| format!("git failed to start: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_owned();
        return Err(format!("git {} failed: {err}", args.join(" ")));
    }
    Ok(String::from_utf8_lossy(&out.stdout).into_owned())
}

fn git_ok(root: &Path, args: &[&str]) -> bool {
    Command::new("git").arg("-C").arg(root).args(args).output().map(|o| o.status.success()).unwrap_or(false)
}

/// One commit of the Vault history.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Commit {
    pub sha: String,
    pub message: String,
    pub author: String,
    pub time: String,
}

/// Initializes a Git repository in `root` with a local identity when none is configured.
/// Returns true when it created a new repository.
pub fn init(root: &Path) -> Result<bool, String> {
    let fresh = !root.join(".git").exists();
    if fresh {
        git(root, &["init", "-q"])?;
    }
    if git(root, &["config", "user.name"]).map(|s| s.trim().is_empty()).unwrap_or(true) {
        git(root, &["config", "user.name", "ArcNote"])?;
    }
    if git(root, &["config", "user.email"]).map(|s| s.trim().is_empty()).unwrap_or(true) {
        git(root, &["config", "user.email", "arcnote@local"])?;
    }
    let ignore = root.join(".gitignore");
    if !ignore.exists() {
        let _ = fs::write(&ignore, ".DS_Store\n");
    }
    Ok(fresh)
}

/// Stages everything and commits. Returns the new commit sha, or None when nothing changed.
pub fn commit_all(root: &Path, message: &str) -> Result<Option<String>, String> {
    init(root)?;
    git(root, &["add", "-A"])?;
    let status = git(root, &["status", "--porcelain"])?;
    if status.trim().is_empty() {
        return Ok(None);
    }
    git(root, &["commit", "-q", "-m", message])?;
    let sha = git(root, &["rev-parse", "HEAD"])?.trim().to_owned();
    Ok(Some(sha))
}

/// The commits of the repository, newest first; when `path` is given, only those touching it.
pub fn history(root: &Path, path: Option<&str>, limit: usize) -> Vec<Commit> {
    let mut args: Vec<String> = vec![
        "log".to_owned(),
        "-n".to_owned(),
        limit.to_string(),
        "--format=%H%x1f%s%x1f%an%x1f%aI".to_owned(),
    ];
    if let Some(p) = path {
        args.push("--".to_owned());
        args.push(p.to_owned());
    }
    let refs: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
    let out = match git(root, &refs) {
        Ok(o) => o,
        Err(_) => return Vec::new(),
    };
    out.lines()
        .filter_map(|line| {
            let parts: Vec<&str> = line.split('\x1f').collect();
            if parts.len() != 4 {
                return None;
            }
            Some(Commit {
                sha: parts[0].to_owned(),
                message: parts[1].to_owned(),
                author: parts[2].to_owned(),
                time: parts[3].to_owned(),
            })
        })
        .collect()
}

/// Whether `sha` is a commit of this repository.
pub fn has_commit(root: &Path, sha: &str) -> bool {
    git_ok(root, &["cat-file", "-e", &format!("{sha}^{{commit}}")])
}

/// Rolls back one commit with a revert commit. Refuses a commit that is the repository's only
/// commit, a commit that touches raw/, and anything that is not a commit of this repository.
pub fn rollback(root: &Path, sha: &str) -> Result<String, String> {
    if !has_commit(root, sha) {
        return Err(format!("no such commit: {sha}"));
    }
    let parents = git(root, &["rev-list", "--parents", "-n", "1", sha]).unwrap_or_default();
    if parents.split_whitespace().count() < 2 {
        return Err("the first commit cannot be rolled back".to_owned());
    }
    let touched = git(root, &["show", "--name-only", "--format=", sha]).unwrap_or_default();
    if touched.lines().any(|l| l.starts_with("raw/")) {
        return Err("a commit that touches raw/ cannot be rolled back; raw/ is append-only".to_owned());
    }
    git(root, &["revert", "--no-edit", sha])?;
    Ok(git(root, &["rev-parse", "HEAD"])?.trim().to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_root(name: &str) -> std::path::PathBuf {
        let root = std::env::temp_dir().join(format!("arcnote-git-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).unwrap();
        root
    }

    #[test]
    fn commits_history_and_rollback() {
        let root = temp_root("history");
        init(&root).unwrap();
        fs::write(root.join("index.md"), "# Index\n").unwrap();
        let first = commit_all(&root, "init vault").unwrap().unwrap();
        assert_eq!(commit_all(&root, "no change").unwrap(), None);
        fs::write(root.join("wiki.md"), "page\n").unwrap();
        let second = commit_all(&root, "add page").unwrap().unwrap();
        assert_eq!(history(&root, None, 10).len(), 2);
        assert_eq!(history(&root, Some("wiki.md"), 10).len(), 1);
        assert_eq!(history(&root, Some("wiki.md"), 10)[0].message, "add page");
        let reverted = rollback(&root, &second).unwrap();
        assert_ne!(reverted, second);
        assert!(!root.join("wiki.md").exists());
        assert!(rollback(&root, &first).is_err());
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn rollback_refuses_raw_commits() {
        let root = temp_root("raw");
        init(&root).unwrap();
        fs::write(root.join("index.md"), "# Index\n").unwrap();
        commit_all(&root, "init").unwrap();
        fs::create_dir_all(root.join("raw")).unwrap();
        fs::write(root.join("raw/a.md"), "raw body\n").unwrap();
        let sha = commit_all(&root, "capture").unwrap().unwrap();
        let err = rollback(&root, &sha).unwrap_err();
        assert!(err.contains("raw/"));
        let _ = fs::remove_dir_all(&root);
    }
}
