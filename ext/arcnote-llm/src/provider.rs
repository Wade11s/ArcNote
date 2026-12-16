use nsh_core::prelude::*;

/// LLM providers: the pi CLI backend, OpenAI-compatible APIs, Anthropic, and Ollama.
#[module]
pub struct Llm;

#[module]
impl Llm {
    /// The LLM module version marker.
    pub fn ping() -> String {
        "arcnote-llm".to_owned()
    }
}
