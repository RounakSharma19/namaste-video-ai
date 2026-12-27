# Render input preflight

The default FFmpeg executor checks every scene image, narration audio file, and
subtitle file before launching FFmpeg. It also checks that the output parent
directory exists and is writable, and that an existing output can be
overwritten. Missing or unreadable assets fail before FFmpeg starts, avoiding
predictable partial renders and noisy encoder errors.

## Supported paths

Use local paths (absolute or relative to the process working directory) or
file URLs. HTTP, S3, and other remote URI schemes are rejected intentionally.
Stage remote assets into local storage through an explicit, authenticated
download step before queueing a render. This avoids silently allowing FFmpeg
to make network requests to arbitrary manifest URLs.

## API

- inspectRenderInputs(job) returns structured issues for UI and diagnostics.
- assertRenderInputsReady(job) throws a descriptive error when any check fails.
- resolveLocalMediaPath(uri) resolves supported local URI forms consistently.

The preflight is read-only. It does not create directories, download assets,
delete old outputs, or change permissions. A small time-of-check to time-of-use
window remains between preflight and FFmpeg opening the files. Run workers with
least-privilege filesystem access and isolate untrusted uploads in a controlled
staging directory.

Unit tests use temporary local files and do not require FFmpeg. Custom render
executors are responsible for equivalent checks if they bypass the default
FFmpeg executor.
