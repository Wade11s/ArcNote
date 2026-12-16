use nsh_core::prelude::*;

pub mod git;
pub mod graph;
pub mod markdown;
pub mod paths;
pub mod search;
pub mod vault;

pub use vault::Vault;

#[native_module("arcnote-core")]
fn native(registry: &mut Registry) {
    registry.module::<Vault>();
}
