# Trusted archive import bridge

Available with the ECHO 26.10.21 source changes. These are `context.hostInvoke`
methods in a `trustedEntry`, under the existing subscriber-approved
`system:full` and `network:request` permissions. They do not give the sandbox
filesystem paths, Cookie values, archive bytes or raw IPC.

Configure the package's isolated session with `web.configure` first.
`web.configure({ loginUrl, title?, downloadPorts? })` may declare up to eight
additional HTTPS download ports (integers 1–65535). They apply only to archive
downloads on declared hosts; account/page requests retain the default HTTPS port.
`web.fetchText({ url, referer?, requestGroup? })` reads up to 4 MiB of UTF-8
website text on declared hosts. Unlike a browser frame, it executes no remote
HTML or scripts. `web.fetchJson` retains its existing JSON contract.

| Method | Input | Result |
| --- | --- | --- |
| `mediaImport.state` | none | Latest task snapshot and selected directory basename |
| `mediaImport.lookup` | `{ filenames: string[], includeDownloaded?: boolean }` (at most 100 archive names) | Existing imports as `{ filename, trackId }[]`; downloaded-only matches use `trackId: null` when requested; no filesystem paths |
| `mediaImport.chooseDirectory` | none | Starts native picker; returns immediately |
| `mediaImport.start` | `{ format: 'osu', url, filename, referer, credentials?: 'include' \| 'omit' }` | Starts download/import; returns immediately |
| `mediaImport.cancel` | none | Cancels download; current local import completes |

Poll `state` only while `phase` is `choosing`, `downloading` or `importing`.
Snapshots contain `jobId`, `phase`, `directory`, `receivedBytes`, `totalBytes`,
`importedCount` and `error`. Terminal phases are `done`, `error` and `cancelled`;
`idle` indicates no task. Errors expose codes, never system paths or signed URLs.
The native folder picker has its own Cancel button.

Each package has one task and one persistent native-picked destination. Initial
selection may be an existing nonempty directory. Existing files are retained;
an archive with the same name is never overwritten. The host remembers its real path and
filesystem identity privately across restarts. The source URL, every redirect,
DNS target and HTTPS connection use the existing declared-host/public-address
transport. Account cookies are attached only when the initial download origin is
the configured login origin, never forwarded to a redirected file host.
`credentials: 'omit'` skips reading or sending cookies and ignores response
cookies for the entire download, including redirects. There are at most three redirects,
a five-minute download deadline and a 256 MiB compressed archive limit.

The host streams to an exclusively created temporary file, then preserves the
archive and invokes the existing format importer. Only `osu` / `.osz` is
currently supported. Imported media and storyboard use the existing library
pipeline; there is no platform-specific endpoint, account parser or provider in
the host. Completed receipts are disk-backed; no growing in-memory history or
second track catalog is maintained. Disabling cancels downloads and cleans
staging; a local import already underway is allowed to finish safely.

`lookup` reads the package's persisted import receipts without downloading. It
recognizes receipts in the currently granted directory, and keeps small on-disk
pointers for imports across later destination changes. Missing output files do
not produce imported results. A returned track ID can be passed to the existing
`echo.queue.playTrack` after the subscriber approves `queue:control`.

With `includeDownloaded: true`, `lookup` also matches existing `.osz` files in
the selected directory, using either `ID.osz` or `ID Artist - Title.osz`. These
additional results have `trackId: null`: they are downloaded archives, not
playable library entries. The default receipt-only response is unchanged.
The directory is streamed without recursion and only requested matches are
retained. No media files are modified or imported by this check.
