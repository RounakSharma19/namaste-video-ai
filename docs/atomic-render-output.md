# Atomic render output

The default FFmpeg queue executor renders to a unique temporary file beside the
requested destination. It validates that staged file before publishing it with
a filesystem rename.

## Guarantees

- A failed FFmpeg process does not replace an existing completed export.
- Failed media validation does not replace an existing completed export.
- Temporary artifacts are removed on success and ordinary error paths.
- The staging file retains the final extension so FFmpeg selects the expected
  container/muxer.
- Sibling staging keeps rename on the same filesystem, enabling atomic
  publication on filesystems that provide atomic rename semantics.

## Operational notes

The output directory must already exist and pass render preflight. The worker
needs permission to create, validate, and rename files there. Network and
object-storage destinations are not supported by this local adapter. Restrict
output directories to an application-owned, least-privilege render workspace.

A process crash can leave an orphaned partial file because cleanup cannot run
after abrupt termination. A future startup janitor should remove only stale
partial files in an application-owned directory after checking worker ownership.

Custom injected queue executors own their output lifecycle. They should use
renderToAtomicOutput or implement an equivalent staging/validation/publish
sequence themselves.
