//! The provider interface lives in lib.rs; this module re-exports the request shapes.
pub use crate::pi::{complete_request, extract_json, LlmRequest, LlmResponse};
