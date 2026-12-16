use nsh_core::prelude::*;

/// The Vault: a plain Markdown folder with raw sources, wiki pages, notes, index, log and Git history.
#[module]
pub struct Vault;

#[module]
impl Vault {
    /// The core version marker.
    pub fn ping() -> String {
        "arcnote-core".to_owned()
    }
}
