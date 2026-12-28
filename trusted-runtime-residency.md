# Trusted runtime residency

Hosts implementing this contract accept `manifest.trustedRuntime: "on-demand"`
beside the subscriber-approved `trustedEntry`. Omitted or `"persistent"` retains
activation at enable/startup and the existing process lifetime. On-demand means
`activate(context)` runs at the first trusted invocation, including invocations
from background contributors, rather than merely because the package is enabled.
Do not opt in if activation itself must start a background service at app startup.

This mode is restricted to page plug-ins. A page contribution is required;
lyrics providers and desktop-wall entries cannot opt in. Lyrics styles,
backgrounds, MV and visual-runtime residency are outside this mechanism.
The main process requires an explicit page-activity report from the app; unknown
activity keeps the process awake. A page open in any app window vetoes retirement.
Closing the page does not stop background work or release its owners.

After the page is no longer accessed and 60 seconds pass without bridge/host work, the host asks an on-demand entry's
exported `canSuspend(context)` for permission to retire. An absent hook, false,
throw, timeout, running handler or host request keeps the process alive. The hook
must return true only when all session state is persisted or safe to reconstruct,
and no scheduled task, listening socket, child process, stream or other owner
needs this process. Requests wait through the check and confirmed retirement;
the next invocation verifies the installed revision and calls activate again.

`context.retain()` returns an idempotent release function. Acquire a lease before
launching work that outlives a handler, including before scheduling a timer, and
release it in that work's finally block. This is runtime-local accounting; it does
not persist the task or infer completion. Foreground handlers retain automatically,
even after the caller's timeout. A running/scheduled background task must never
grant suspension just because its bridge reply has completed.

```js
let pending = null;
export function canSuspend() { return pending === null; }
export function handle({ method }, context) {
  if (method !== 'start' || pending) throw new Error('unavailable');
  const release = context.retain();
  pending = runBackgroundTask().finally(() => { pending = null; release(); });
  return { started: true };
}
```

Host-owned login windows, pending requests/cookie updates, import state, published
video and active streams independently veto retirement. Retained presentation
preferences veto it too. A successful idle stop runs the existing dispose/host
release path; it never touches the native audio host or playback queue. Shutdown
acknowledgement alone does not permit a second process: exit must be confirmed.
Automatic idle retirement never force-kills the process if disposal or exit is slow.
Failure to confirm exit keeps the wake gate closed until the app restarts.

The bundled osu! entry opts in but preserves API connection state, cached page
snapshots, queued/completed download state and background collection/drain work.
Bilibili MV, lyrics styles and NetEase's startup restore/playback relay retain
their existing lifetime. DeepSeek's sandboxed page already unmounts on route
exit; its separate background runtime/Auto DJ tasks are not retired here.
Updating the host alone does not change manifests of
already installed packages; package adoption requires their updated revisions.
