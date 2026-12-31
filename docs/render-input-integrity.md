# Render Input Integrity

The render pipeline can capture a SHA-256 snapshot of every unique scene image, narration file, and subtitle file. A later verification pass detects missing files and byte-level changes, including same-size replacements.

## Usage

```ts
import {
  createRenderInputSnapshot,
  assertRenderInputSnapshotUnchanged,
} from "../src/render/render-input-integrity.js";

const snapshot = await createRenderInputSnapshot(renderJob);
// Persist snapshot metadata with the render attempt for auditability.
await assertRenderInputSnapshotUnchanged(snapshot);
```

The snapshot records the original URI, resolved local path, byte size, and SHA-256 digest. Duplicate references are hashed once. Files are streamed, so the implementation does not load an entire video or audio asset into memory.

## Operational guidance

- Capture snapshots after local preflight and before invoking FFmpeg.
- Verify again immediately before the encoder starts.
- Store the snapshot with the render-attempt record if reproducibility/audit is required.
- Treat a changed input as a failed attempt and require the job to be reviewed or resubmitted.
- Keep asset directories private and immutable during rendering where possible.

## Limitations

This is a local-filesystem integrity check, not a filesystem lock. A file can still change after verification while FFmpeg is reading it. For stronger guarantees, render from immutable, content-addressed staging copies or read-only snapshots. Hashing large inputs adds I/O and CPU cost. Remote URLs are not downloaded; inputs must first be staged locally. A digest proves byte identity, not that an asset is educationally correct, safe, or synchronized.
