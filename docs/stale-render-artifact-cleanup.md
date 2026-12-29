# Stale render artifact cleanup

The atomic FFmpeg publisher stages output beside the destination using names of the form:

`.<destination-base>.<uuid>.partial<extension>`

A hard process termination can leave these files behind. `cleanupStaleRenderArtifacts` removes only regular files matching that convention, directly inside one explicitly supplied directory.

## Safe operation

The default is a dry run with a 24-hour age threshold:

```ts
import { cleanupStaleRenderArtifacts } from "../src/render/stale-output-cleanup.js";

const report = await cleanupStaleRenderArtifacts("/srv/namaste/renders");
console.log(report.matched);
```

After reviewing the report, a worker supervisor may opt into deletion:

```ts
const report = await cleanupStaleRenderArtifacts("/srv/namaste/renders", {
  minAgeMs: 48 * 60 * 60 * 1000,
  dryRun: false,
});
```

The function refuses thresholds below one hour. It does not recurse, follow symlinks, delete ordinary exports, or remove files newer than the threshold. Failures are reported per filename while scanning continues.

## Operational boundary

Run cleanup only against a directory owned by the render worker, ideally while no render process is using that directory. The age threshold is a conservative guard, not a distributed lock: a very long-running render or clock skew can still make an old partial appear abandoned. For shared workers, coordinate cleanup with the scheduler or use per-worker staging directories. The function is intentionally not wired into queue startup, so importing the queue never triggers filesystem deletion.

This is local-filesystem maintenance and adds no paid service or dependency. Object-storage multipart uploads need a separate provider-specific lifecycle policy.
