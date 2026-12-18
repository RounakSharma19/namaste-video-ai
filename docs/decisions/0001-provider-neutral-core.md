# ADR 0001: Keep the core provider-neutral

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

The project may eventually use language models for lesson planning and narration, but coupling the lesson domain directly to one vendor would make testing and future provider changes harder.

## Decision

Keep provider-specific API calls outside the core domain. Define a small `AIProvider` contract that accepts prompt messages and returns generated text plus provider/model metadata. Prompt construction remains a separate pure function.

## Consequences

- Domain and prompt-building code can be tested without network access or API credentials.
- Provider adapters can be implemented independently.
- The current repository does not yet include a real provider adapter or make AI API calls.
- Generated text must be parsed and validated before it becomes trusted domain data.
