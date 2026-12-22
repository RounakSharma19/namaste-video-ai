# Media Asset Management

The media asset registry tracks planned and acquired media against storyboard scene IDs. It provides a small domain layer that a future database, object-storage service, or editor UI can use.

## Example

```ts
import { MediaAssetRegistry } from "../src/media-assets.js";

const assets = new MediaAssetRegistry();

assets.register({
  id: "image-scene-01",
  sceneId: "scene-01",
  kind: "image",
  title: "HTTP request lifecycle diagram",
  status: "planned",
  altText: "Diagram showing a client request and server response",
});

assets.setStatus("image-scene-01", "ready");
assets.setStatus("image-scene-01", "approved");

const approvedImages = assets.list({ kind: "image", status: "approved" });
const summary = assets.summary();
```

## Lifecycle

- `planned` → `ready` or `rejected`
- `ready` → `approved`, `rejected`, or back to `planned`
- `approved` → `ready` when approval needs to be revisited
- `rejected` → `planned` when the asset is revised

The registry prevents duplicate IDs, validates metadata, returns defensive copies, supports filtering, and summarizes counts and known file sizes.

## Manifest export

Use `serializeMediaAssetManifest` to create a versioned JSON manifest. Use `parseMediaAssetManifest` to parse and validate one. The manifest contains metadata only; it does not embed binary media.

## Current limitations

This implementation is in-memory and resets when the process exits. It does not upload, download, inspect, transcode, or persist files. A production adapter should add durable storage, access control, checksum verification, and safe handling of external URIs.
