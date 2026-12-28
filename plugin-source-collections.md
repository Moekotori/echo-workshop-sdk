# Plugin-page collection playback

Plugins may use `echo.sources.playCollection(providerId, collectionId, { title?, startTrackId? })` to play a complete declared provider collection from their own page. Both `sources:provide` and `sources:direct` are required. The host invokes the owner's `listCollection` and `resolveMany` in pages of 50, stages membership in the existing Core disk queue, then starts the requested track. It retains the existing 20,000-item bound and incomplete/changing-directory checks. No local playlist is created or updated.

`echo.sources.cancelCollection()` cancels only the requesting frame's preparation. Starting another preparation from that frame cancels its previous one. Frame teardown and the five-minute request timeout abort preparation; the old queue remains active until a complete replacement commits. Provider implementations, login, service domains, credentials and stream resolution stay in the plugin. Queueing, decoding, device state and completion remain with Core/native host.

The author mock previews only its current fixture page through the existing queue preview; it performs no network, complete-directory preparation or real playback.
