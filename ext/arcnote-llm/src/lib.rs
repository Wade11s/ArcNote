//! ArcNote's LLM providers: the pi CLI backend (default) plus OpenAI-compatible, Anthropic and
//! Ollama HTTP endpoints, and prompt builders for ingest, query, lint and note edits.

use nsh_core::prelude::*;

pub mod pi;
pub mod prompts;
pub mod provider;

pub use pi::{Llm, LlmRequest, LlmResponse};

#[native_module("arcnote-llm")]
fn native(registry: &mut Registry) {
    registry.module::<Llm>();
}
