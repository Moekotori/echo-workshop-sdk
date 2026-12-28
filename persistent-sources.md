# Persistent source references

Sources whose playback URLs expire across host or plug-in restarts can return a
stable reference in `EchoWorkshopDirectSource.url`:

```text
echo-workshop-source://resolve/<sourceId>/<itemId>/<providerId>/<providerTrackId>
```

Encode each path segment with `encodeURIComponent`. A trusted runtime receives
its `sourceId` and `itemId` in `activate(context)`. The provider must be declared
in the package and the enabled package must have approved `sources:provide`,
`sources:direct` and `system:full` capabilities.

Before opening audio, the host invokes the trusted entry's fixed `sources:resolve`
method with `{ providerId, providerTrackId }`. Its result must contain one current
HTTP(S) `url`, without embedded credentials. The trusted entry should await its
account restoration before resolving. References never reach the native decoder;
decode, seek, output and EOF remain owned by Audio Core.

Only the reference and existing track metadata enter the queue. Ports, session
tokens and CDN URLs are resolved again after restart. Queue order, item identity
and resume position remain unchanged. Disabled, unapproved or missing providers
fail before audio opens. CLI previews retain these references as fixture data and
do not run trusted code or perform playback.

`sources:resolve` may additionally return `durationSeconds` (positive seconds or
`null`) and `coverUrl` (HTTP(S), without credentials, or `null`). The host validates
these fields and updates the existing Core queue track, without changing its
identity or order. A missing/null cover preserves the existing artwork. Late
results cannot update a replaced queue. The audio host remains the time authority.

## Missing queue durations

The Core queue reads missing, non-live Workshop durations in 64-item pages,
with one background metadata request at a time. The approved owning trusted
provider may implement `sources:metadata` with
`{ providerId, providerTrackId, requestId, includeArtwork?: true }` and return
`{ durationSeconds: number | null, coverUrl?: string | null }`. When artwork is
requested, the pass also visits tracks with a known duration so a provider can
replace game jackets with the matched recording's album cover. Return `null` when there is no reliable
match. This operation must only read metadata; it must not prepare playback,
resolve a CDN URL, download audio, or change the playing song.

Implement `sources:cancelMetadata` with `{ requestId }` to cancel that request's
network work. Queue replacement, library changes and queue-owner release
invalidate the old result. Successful durations use the existing Core track
patch and update queue totals without replacing queue identities or audio.
Admission follows the background memory broker, and one failed provider is
skipped for the remainder of the current pass. Providers without this method
continue to play through `sources:resolve`.
