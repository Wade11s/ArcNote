use nsh_core::prelude::*;

pub mod pi;
pub mod provider;

pub use provider::Llm;

#[native_module("arcnote-llm")]
fn native(registry: &mut Registry) {
    registry.module::<Llm>();
}
