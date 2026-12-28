# Read-only detail providers

Since ECHO 26.10.21, sandbox plugins can declare `contributes.metadataProviders[]`
with `entity: "artist"` or `entity: "album"`. An omitted `entity` retains the existing
track tag candidate contract. Entity providers are excluded from the track tag UI.

Register with the existing `echo.metadata.registerProvider(id, { title }, handler)`.
The handler receives `EchoWorkshopDetailRequest` and the existing abort signal:

```js
echo.metadata.registerProvider('artist-details', { title: 'My source' }, async (request, { signal }) => {
  // request: { entity: 'artist', name, force }
  // album additionally has artist and year. No paths or library IDs are sent.
  signal.throwIfAborted();
  return { title: request.name, description: null, extract: 'Plain text overview',
    language: 'en', sources: [{ label: 'Source', url: 'https://example.org' }] };
});
```

Album results can include `artistExtract` for the album information view.
Artist results can include `heroImages` (up to 3 HTTPS URLs with a valid `sourceIndex`)
and request `covers:read`. Only the host loads these public images, without API keys,
cookies or caller-controlled headers. It checks each redirect/address, restricts input
to 5 MB / 24 megapixels, rejects SVG/animation and images below 1200×600, and uses the
existing image worker for a maximum 2048-pixel JPEG. The page favors the selected artist
image over album artwork while retaining manually selected artist images. No source
media or permanent artist-avatar setting is changed. Temporary display handles cancel
on navigation, provider deactivation or plugin disable; no binary data crosses the SDK.

Titles, plain text and source links are bounded and copied by the host. Optional `facts`
populate artist information (12 rows, 60-character labels, 600-character values).
Each fact may include `sourceIndices` (up to 3 indices into `sources`). The host
renders these as clickable references and rejects facts whose explicitly supplied
indices contain no accepted source. Rejected source URLs never shift a reference
onto another page. Omit `sourceIndices` for legacy plain text facts; generated
URLs, HTML and Markdown inside values are never interpreted as links.
`relatedArtists` accepts 6 named relations with `sourceIndex` referencing an existing
source. Album `releaseDetails` and `credits` populate the existing release and contributor
sections (8 labels/formats/copyrights or credit roles, 12 people per role). All optional
fields are checked at the sandbox boundary. `releaseVersions` accepts at most 4 display
editions with an existing `sourceIndex`. The host supplies source links and provider
labels; these editions never acquire provider IDs or local-match status.
Provider identities, ratings, raw HTML,
tags, files and arbitrary object fields are not accepted.
These results only populate the current detail presentation; they do not write
media files, metadata candidates or library facts. Generated album text has a
provider label and does not receive Wikipedia attribution.

An entity declaration may include `activationStorageKey: "api-key"` and must then
request `fs:plugin`. The host selects it only while that plugin-isolated storage
entry contains nonblank text. Saving or removing the entry updates the current
detail immediately and cancels its old request. Only the namespace is included
in storage change notifications; the value is never published in registry state.

Album providers may declare `contributorCommandId`, referencing one of their declared
commands. While that provider is selected and activated, album credit cards offer its
command with `{ name, role }` (200/100 characters). It uses the existing lazy command
launch and panel APIs, without granting paths or an automatic network request.

Panels can publish up to 8 `{ label, url }` entries using
`echo.ui.setPanelPresentation({ sourceLinks })`. The host accepts only HTTP(S) URLs
without embedded credentials and renders clickable sources outside the sandbox.
Only a user's host-link click opens the browser; the iframe stays `allow-scripts` only.

The first visible enabled and activated declaration for the entity owns the overview. Errors
are shown by existing page error handling; no silent built-in fallback is made.
Disabling the plugin restores built-in providers. A mounted detail demands at
most one plugin runtime per entity; pressure parking and runtime shutdown remain
in force. Request timeout is 25 seconds and page changes cancel outstanding
invocations. Plugins must propagate the abort to any host network requests and
own bounded caches if needed. Declared network hosts and existing permission
approval still apply; no new IPC, arbitrary fetch, filesystem or playback access
is introduced.
