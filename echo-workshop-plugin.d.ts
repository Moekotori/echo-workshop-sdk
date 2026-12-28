/// <reference path="./echo-workshop-providers.d.ts" />
/// <reference path="./echo-workshop-audio-analysis.d.ts" />
/// <reference path="./echo-workshop-library.d.ts" />
/// <reference path="./echo-workshop-lyrics-authoring.d.ts" />
/** ECHO Workshop sandbox plug-in API v2. See echo-workshop-sdk.json for the version contract. */
/// <reference path="./echo-workshop-host-interfaces.d.ts" />

type EchoWorkshopUnsubscribe = () => void;

interface EchoWorkshopSteamPresence {
  available: boolean;
  enabled: boolean;
  mode: 'off' | 'basic' | 'detailed' | 'stalker';
  publicationState: 'disabled' | 'waiting' | 'published' | 'error';
  lastPublishedAt: string | null;
  lastError: 'write_failed' | null;
}

type EchoWorkshopSteamPresenceVariable = 'title' | 'artist' | 'album' | 'progress' | 'genre' | 'order' | 'bpm' | 'quality' | 'format'
  | 'bitPerfect' | 'speed' | 'device' | 'details' | 'playlist' | 'playlistProgress' | 'cpu' | 'gpu' | 'motherboard' | 'memory' | 'cpuUsage' | 'memoryUsage';
type EchoWorkshopSteamPresenceState = 'playing' | 'paused' | 'loading' | 'idle';
type EchoWorkshopSteamPresenceSharing = 'album' | 'progress' | 'progressBar' | 'playlist' | 'albumProgress' | 'todaySummary'
  | 'genre' | 'playbackOrder' | 'bpm' | 'quality' | 'format' | 'artist' | 'playbackRate' | 'device' | 'bitPerfect';
interface EchoWorkshopSteamPresenceSettings {
  style: 'classic' | 'neko' | 'night' | 'custom';
  emojiPrefix: string;
  templates: Partial<Record<EchoWorkshopSteamPresenceState, string>>;
  rotationSeconds: 0 | 30 | 60 | 120;
  frames: { enabled: boolean; states: Partial<Record<EchoWorkshopSteamPresenceState, Array<{ seconds: number; requiredField: EchoWorkshopSteamPresenceVariable | null }>>> };
  typewriter: { enabled: boolean; direction: 'forward' | 'reverse' | 'alternate'; stepMs: number; holdSeconds: number };
  away: { enabled: boolean; minutes: number; text: string };
  progressBarStyle: 'blocks' | 'line' | 'squares' | 'dots' | 'stars' | 'wave' | 'pixels' | 'cat' | 'space' | 'home' | 'custom';
  customProgress: { fill: string; empty: string; head: string; start: string; end: string; length: number };
  sharing: Record<EchoWorkshopSteamPresenceSharing, boolean>;
}
type EchoWorkshopSteamPresenceSettingsPatch = Partial<Omit<EchoWorkshopSteamPresenceSettings, 'frames' | 'typewriter' | 'away' | 'customProgress' | 'sharing'>> & {
  frames?: Partial<EchoWorkshopSteamPresenceSettings['frames']>;
  typewriter?: Partial<EchoWorkshopSteamPresenceSettings['typewriter']>;
  away?: Partial<EchoWorkshopSteamPresenceSettings['away']>;
  customProgress?: Partial<EchoWorkshopSteamPresenceSettings['customProgress']>;
  sharing?: Partial<EchoWorkshopSteamPresenceSettings['sharing']>;
};
interface EchoWorkshopSteamPresenceOptions {
  styles: EchoWorkshopSteamPresenceSettings['style'][];
  states: EchoWorkshopSteamPresenceState[];
  variables: EchoWorkshopSteamPresenceVariable[];
  rotationSeconds: EchoWorkshopSteamPresenceSettings['rotationSeconds'][];
  progressBarStyles: EchoWorkshopSteamPresenceSettings['progressBarStyle'][];
  typewriterDirections: EchoWorkshopSteamPresenceSettings['typewriter']['direction'][];
  limits: { templateLength: number; templateVariants: number; outputBytes: number; emojiPrefixBytes: number;
    frameSeconds: number[]; typewriterStepMs: number[]; typewriterHoldSeconds: number[];
    awayMinutes: number[]; awayTextLength: number; progressSymbolBytes: number; progressLength: number[] };
}

interface EchoWorkshopSpectrogram {
  trackId: string; source: 'local_file_pre_dsp'; sampleRate: 48000; durationSeconds: number;
  timeBins: 1024; frequencyBins: 256; frequencyScale: 'linear'; minFrequencyHz: 0; maxFrequencyHz: 24000;
  minDb: -100; maxDb: 0;
  /** Uint8 matrix, time-major, low-to-high frequency. Not encoded PNG or PCM. */
  dataBase64: string;
}

type EchoWorkshopMediaSessionCommand =
  | 'play'
  | 'pause'
  | 'playPause'
  | 'previous'
  | 'next'
  | 'stop'
  | { type: 'seek'; positionSeconds: number }
  | { type: 'setShuffle'; enabled: boolean }
  | { type: 'setRepeat'; mode: 'none' | 'track' | 'list' };

interface EchoWorkshopMediaSessionStatus {
  transport: 'smtc' | 'mpris';
  enabled: boolean;
  hostState: string;
  playbackState: string | null;
  positionSeconds: number | null;
  durationSeconds: number | null;
  enabledActions: { play: boolean; pause: boolean; previous: boolean; next: boolean; seek: boolean } | null;
  playbackModes: { shuffle: boolean; repeat: 'none' | 'track' | 'list' } | null;
  lyricsEnabled: boolean;
  playbackRate: number | null;
}

interface EchoWorkshopCompanionDesktopLyrics {
  visible: boolean;
  locked: boolean;
  enabled: boolean;
}

interface EchoWorkshopCompanionMiniPlayer {
  visible: boolean;
  locked: boolean;
  layout: 'compact' | 'expanded' | 'queue';
  queueOpen: boolean;
  dockEdge: 'top' | 'bottom' | 'left' | 'right' | null;
  enabled: boolean;
}

interface EchoWorkshopCompanionPet {
  visible: boolean;
  enabled: boolean;
  scalePercent: number;
}

interface EchoWorkshopCompanionTaskbar {
  visible: boolean;
  supported: boolean;
  unsupportedReason: string | null;
  edge: 'top' | 'bottom' | 'left' | 'right' | null;
  enabled: boolean;
}

interface EchoWorkshopCompanionState {
  surface: 'desktopLyrics' | 'miniPlayer' | 'pet' | 'taskbar';
  state: EchoWorkshopCompanionDesktopLyrics | EchoWorkshopCompanionMiniPlayer | EchoWorkshopCompanionPet | EchoWorkshopCompanionTaskbar;
}

interface EchoWorkshopSleepTimerStatus {
  isActive: boolean;
  remainingMs: number;
  action: 'pause' | 'stop' | 'quit';
  fadeOutEnabled: boolean;
  durationMinutes: number;
}

interface EchoWorkshopDiscordPresence {
  enabled: boolean;
  available: boolean;
  connected: boolean;
}

interface EchoWorkshopLastFmPresence {
  enabled: boolean;
  scrobbleEnabled: boolean;
  nowPlayingEnabled: boolean;
  connected: boolean;
  authPending: boolean;
}

interface EchoWorkshopListenBrainzPresence {
  enabled: boolean;
  nowPlayingEnabled: boolean;
  scrobbleEnabled: boolean;
  phase: 'disabled' | 'idle' | 'ready' | 'error';
  connected: boolean;
  tokenConfigured: boolean;
}

interface EchoWorkshopPlaybackStatus {
  playbackRate?: number;
  state: string;
  currentTrackId: string | null;
  positionSeconds: number;
  durationSeconds: number;
  volume: number | null;
  shuffleEnabled?: boolean;
  repeatMode?: 'off' | 'one' | 'all';
}

interface EchoWorkshopAudioVisualizationOptions {
  /** Latest 0..2048 mono samples; default 256. */
  waveformSamples?: number;
  spectrum?: boolean;
  levels?: boolean;
}
interface EchoWorkshopAudioVisualization {
  trackId: string | null;
  visualization: { waveformSamples: number; intervalMs: number; spectrum: boolean; levels: boolean };
  visualizationLimits: { maximumWaveformSamples: number; maximumMeterChannels: number;
    minimumIntervalMs: number; maximumIntervalMs: number; waveformLayout: 'mono'; continuous: false };
  levels?: { peakDb: number | null; rmsDb: number | null;
    source: 'native_post_dsp' | 'pre_native_estimated_post_dsp' | null;
    channels: { peakDb: number | null; rmsDb: number | null }[] };
  waveform: { samples: number[]; sampleRate: number; channels: 1; source: 'native_post_dsp' } | null;
  spectrum?: EchoWorkshopSpectrum;
}
interface EchoWorkshopSpectrum {
  bands: number[];
  energy: number;
  transient: number;
  state: string;
}

interface EchoWorkshopTransitionPreparation {
  sessionId: string;
  from: { trackId: string; queueId: string; title: string; durationSeconds: number };
  to: { trackId: string; queueId: string; title: string; durationSeconds: number };
  plan: { positionSeconds: number; currentFadeStartSeconds: number; nextStartSeconds: number; windowFrames: number };
  sampleRate: number;
  channels: 1 | 2;
}
interface EchoWorkshopTransitionProvider {
  windowFrames(input: Pick<EchoWorkshopTransitionPreparation, 'sampleRate' | 'plan'>): number | Promise<number>;
  prepare(input: EchoWorkshopTransitionPreparation): void | Promise<void>;
  /** Interleaved float32, exactly frameCount * channels samples. Called before arming output. */
  render(input: { frameOffset: number; frameCount: number; progress: number }): Float32Array | number[] | Promise<Float32Array | number[]>;
  /** Describes the provider; the host limits processing to its prepared window. */
  rewritesSamples(): boolean | Promise<boolean>;
}
interface EchoWorkshopTransitionCommitted {
  planId: string;
  fromTrackId: string;
  toTrackId: string;
  fromItemId: string;
  toItemId: string;
  queueRevision: number;
  outputFrame: number;
  sourcePositionSeconds: number;
}
interface EchoWorkshopOfflineAudioFormat {
  sampleRate: number;
  channels: 1 | 2;
  sampleFormat: 's16le' | 'f32le';
}

interface EchoWorkshopOfflineAudioSession {
  sessionId: string;
  trackId: string;
  title: string;
  durationSeconds: number;
  format: EchoWorkshopOfflineAudioFormat;
}

interface EchoWorkshopOfflineAudioChunk {
  sessionId: string;
  /** Raw interleaved PCM16 LE encoded as base64. Local paths are never exposed. */
  dataBase64: string;
  byteLength: number;
  frames: number;
  eof: boolean;
}

interface EchoWorkshopFileExportResult {
  saved: boolean;
  byteLength: number;
}

type EchoWorkshopDspRackModuleId = 'equalizer' | 'convolution' | 'replayGain' | 'compressor'
  | 'procedural' | 'multiband' | 'deesser' | 'crossfeed' | 'stereoField' | 'channelMatrix' | 'channelBalance';
type EchoWorkshopDspModuleId = Exclude<EchoWorkshopDspRackModuleId, 'procedural'> | 'workshopAudioEffect';

type EchoWorkshopEqFilterType = 'peaking' | 'lowShelf' | 'highShelf' | 'lowPass' | 'highPass' | 'notch';

interface EchoWorkshopDspEqualizerBand {
  frequencyHz: number;
  gainDb: number;
  q: number;
  filterType?: EchoWorkshopEqFilterType;
  enabled?: boolean;
}

interface EchoWorkshopDspEqualizerState {
  enabled: boolean;
  preampDb: number;
  dspHeadroomDb?: number;
  dspSafetyLimiterEnabled?: boolean;
  bands: EchoWorkshopDspEqualizerBand[];
  presetId: string;
  presetName: string;
  clippingRisk: boolean;
}

interface EchoWorkshopDspEqualizerPatch {
  enabled?: boolean;
  preampDb?: number;
  dspHeadroomDb?: number;
  dspSafetyLimiterEnabled?: boolean;
  bands?: Array<Partial<EchoWorkshopDspEqualizerBand> & { band: number }>;
}

interface EchoWorkshopDspConvolutionState {
  enabled: boolean;
  status: 'empty' | 'loaded' | 'active' | 'error';
  irId: string | null;
  irName: string | null;
  channelMode: 'none' | 'mono' | 'stereo';
  sampleRate: number | null;
  tapCount: number;
  trimDb: number;
  latencySamples: number;
  clippingRisk: boolean;
  error?: string | null;
}

interface EchoWorkshopDspReplayGainState {
  enabled: boolean;
  mode: 'off' | 'track' | 'album';
  targetLufs: number;
  preampDb: number;
}

interface EchoWorkshopDspCompressorWritableState {
  enabled: boolean;
  thresholdDb: number;
  ratio: number;
  attackMs: number;
  releaseMs: number;
  kneeDb: number;
  makeupDb: number;
  mix: number;
  detectorMode: 'peak' | 'rms';
  sidechainHighpassEnabled: boolean;
  sidechainHighpassHz: number;
  autoRelease: boolean;
  rangeDb: number;
  stereoLink: number;
}

interface EchoWorkshopDspCompressorState extends EchoWorkshopDspCompressorWritableState {
  inputPeakDb: number[];
  inputRmsDb: number[];
  outputPeakDb: number[];
  outputRmsDb: number[];
  gainReductionDb: number;
  gainReductionDbByChannel: number[];
  outputHeadroomDb: number;
  clippingRisk: boolean;
}

interface EchoWorkshopDspCrossfeedState {
  enabled: boolean;
  amount: number;
  cutoffHz: number;
}

interface EchoWorkshopDspStereoFieldState {
  enabled: boolean;
  width: number;
  centerGainDb: number;
  sideGainDb: number;
  clippingRisk: boolean;
}

interface EchoWorkshopDspChannelMatrixState {
  enabled: boolean;
  leftToLeft: number;
  rightToLeft: number;
  leftToRight: number;
  rightToRight: number;
  clippingRisk: boolean;
}

interface EchoWorkshopDspChannelBalanceBandGain {
  leftGainDb: number;
  rightGainDb: number;
}

interface EchoWorkshopDspChannelBalanceState {
  enabled: boolean;
  balance: number;
  leftGainDb: number;
  rightGainDb: number;
  bandGains?: Partial<Record<'low' | 'mid' | 'high', EchoWorkshopDspChannelBalanceBandGain>>;
  leftDelayMs?: number;
  rightDelayMs?: number;
  swapLeftRight: boolean;
  monoMode: 'off' | 'sum' | 'left' | 'right';
  invertLeft: boolean;
  invertRight: boolean;
  constantPower: boolean;
  clippingRisk?: boolean;
}

interface EchoWorkshopAudioEffectState {
  enabled: boolean;
  effect: 'bitcrusher' | 'chiptune' | 'vocalCut';
  bitDepth: number;
  sampleRateHz: number;
  mix: number;
  outputGainDb: number;
  pulseMix: number;
  triangleMix: number;
  noiseMix: number;
  drive: number;
  vocalCutStrength: number;
  vocalCutBassPreserveHz: number;
}

interface EchoWorkshopMultibandBand {
  enabled: boolean;
  thresholdDb: number;
  ratio: number;
  attackMs: number;
  releaseMs: number;
  makeupDb: number;
  kneeDb: number;
}
interface EchoWorkshopMultibandWritableState {
  enabled: boolean;
  lowCrossoverHz: number;
  highCrossoverHz: number;
  mix: number;
  stereoLink: number;
  /** Complete low, mid and high band configuration when supplied. */
  bands: [EchoWorkshopMultibandBand, EchoWorkshopMultibandBand, EchoWorkshopMultibandBand];
}
interface EchoWorkshopDeEsserWritableState {
  enabled: boolean;
  frequencyHz: number;
  q: number;
  thresholdDb: number;
  ratio: number;
  attackMs: number;
  releaseMs: number;
  mix: number;
  kneeDb: number;
  rangeDb: number;
}
interface EchoWorkshopDspModuleStateMap {
  equalizer: EchoWorkshopDspEqualizerState;
  convolution: EchoWorkshopDspConvolutionState;
  replayGain: EchoWorkshopDspReplayGainState;
  compressor: EchoWorkshopDspCompressorState;
  multiband: EchoWorkshopMultibandWritableState & { gainReductionDb: number[] };
  deesser: EchoWorkshopDeEsserWritableState & { gainReductionDb: number };
  crossfeed: EchoWorkshopDspCrossfeedState;
  stereoField: EchoWorkshopDspStereoFieldState;
  channelMatrix: EchoWorkshopDspChannelMatrixState;
  channelBalance: EchoWorkshopDspChannelBalanceState;
  workshopAudioEffect: EchoWorkshopAudioEffectState;
}

interface EchoWorkshopDspWritableStateMap {
  equalizer: EchoWorkshopDspEqualizerPatch;
  convolution: Pick<EchoWorkshopDspConvolutionState, 'enabled' | 'trimDb'>;
  replayGain: EchoWorkshopDspReplayGainState;
  compressor: EchoWorkshopDspCompressorWritableState;
  multiband: EchoWorkshopMultibandWritableState;
  deesser: EchoWorkshopDeEsserWritableState;
  crossfeed: EchoWorkshopDspCrossfeedState;
  stereoField: Omit<EchoWorkshopDspStereoFieldState, 'clippingRisk'>;
  channelMatrix: Omit<EchoWorkshopDspChannelMatrixState, 'clippingRisk'>;
  channelBalance: Omit<EchoWorkshopDspChannelBalanceState, 'clippingRisk'>;
  workshopAudioEffect: EchoWorkshopAudioEffectState;
}

interface EchoWorkshopPageQuery extends EchoWorkshopLibraryQuery {
  page?: number;
  pageSize?: number;
  search?: string;
}

interface EchoWorkshopTrack {
  id: string;
  mediaType: 'local' | 'remote' | 'streaming';
  title: string;
  artist: string;
  album: string;
  albumArtist: string;
  trackNo: number | null;
  discNo: number | null;
  year: number | null;
  genre: string | null;
  durationSeconds: number;
  codec: string | null;
  sampleRate: number | null;
  bitDepth: number | null;
  bitrate: number | null;
  coverUrl: string | null;
  unavailable: boolean;
  /** Present only when `library:path` is approved, and only for a local file. */
  path?: string;
}

interface EchoWorkshopAlbum {
  id: string;
  mediaType: 'local' | 'remote' | 'streaming';
  title: string;
  albumArtist: string;
  year: number | null;
  trackCount: number;
  durationSeconds: number;
  coverUrl: string | null;
}

interface EchoWorkshopArtist {
  id: string;
  mediaType: 'local' | 'remote';
  name: string;
  role: 'track' | 'album' | 'both';
  trackCount: number;
  albumCount: number;
  coverUrl: string | null;
}

interface EchoWorkshopGenre {
  id: string;
  mediaType: 'local' | 'remote';
  name: string;
  unclassified: boolean;
  trackCount: number;
  albumCount: number;
  coverUrl: string | null;
}

interface EchoWorkshopPlaylist {
  id: string;
  name: string;
  description: string | null;
  kind: 'manual' | 'smart' | 'synced' | 'system';
  itemCount: number;
  coverUrl: string | null;
  sortMode?: EchoWorkshopPlaylistSort;
}

interface EchoWorkshopPage<T> {
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
  items: T[];
}

interface EchoWorkshopPlaylistItem {
  id: string;
  playlistId: string;
  position: number;
  unavailable: boolean;
  track: EchoWorkshopTrack | null;
  album?: EchoWorkshopAlbum | null;
}

interface EchoWorkshopLibrarySummary {
  trackCount: number;
  albumCount: number;
  artistCount: number;
  totalDurationSeconds: number;
}

interface EchoWorkshopLikedTrackResult {
  trackId: string;
  liked: boolean;
}

interface EchoWorkshopLikedAlbumResult {
  albumId: string;
  liked: boolean;
}

interface EchoWorkshopTrackActionResult {
  track: EchoWorkshopTrack;
}

interface EchoWorkshopTracksActionResult {
  tracks: EchoWorkshopTrack[];
}

interface EchoWorkshopCollectionPlayResult extends EchoWorkshopTrackActionResult {
  count: number;
}

interface EchoWorkshopQueueItem {
  queueId: string;
  track: EchoWorkshopTrack;
}

interface EchoWorkshopQueueSnapshot {
  currentQueueId: string | null;
  currentTrack: EchoWorkshopTrack | null;
  canGoPrevious: boolean;
  canGoNext: boolean;
  shuffleEnabled: boolean;
  repeatMode: 'off' | 'one' | 'all';
  items: EchoWorkshopQueueItem[];
}

interface EchoWorkshopQueuePageQuery {
  offset?: number;
  /** 1–100, defaults to 100. */
  limit?: number;
  /** Pass both fields from the first page to reject mixed queue revisions. */
  sessionId?: string;
  revision?: number;
}

interface EchoWorkshopQueuePage {
  offset: number;
  limit: number;
  total: number;
  hasMore: boolean;
  sessionId: string | null;
  revision: number | null;
  currentQueueId: string | null;
  items: EchoWorkshopQueueItem[];
}

interface EchoWorkshopNextQueueIdentity { sessionId: string; revision: number; currentQueueId: string; }
interface EchoWorkshopRecommendationContext {
  sessionId: string; revision: number; currentQueueId: string | null; currentTrack: EchoWorkshopTrack | null;
  repeatMode: 'off' | 'one' | 'all'; shuffleEnabled: boolean;
  upcoming: Array<EchoWorkshopQueueItem & { queuedNext: boolean }>;
}
interface EchoWorkshopPreparedNextResult {
  committed: boolean; reason?: 'stale' | 'repeat-one' | 'next-up-exists'; items: EchoWorkshopQueueItem[];
}

interface EchoWorkshopDirectSource {
  /** Public HTTP(S) artwork URL used by the host player and queue. */
  coverUrl?: string;
  /** Known song duration in seconds; omit for unknown or live streams. */
  durationSeconds?: number;
  /** HTTP(S) stream URL without embedded credentials, or a persistent echo-workshop-source reference; see persistent-sources.md. */
  url: string;
  title?: string;
  artist?: string;
  album?: string;
  live?: boolean;
}

interface EchoWorkshopSourceTrack {
  /** Track count when kind is collection. */
  itemCount?: number;
  providerTrackId: string;
  title: string;
  artist?: string;
  album?: string;
  durationSeconds?: number | null;
  source?: string;
  coverUrl?: string;
  kind?: 'track' | 'collection';
  live?: boolean;
  playable?: boolean;
  unavailableReason?: string;
}

interface EchoWorkshopSourceSearchRequest {
  query: string;
  page: number;
  pageSize: number;
}

interface EchoWorkshopSourceBrowseRequest {
  page?: number;
  pageSize?: number;
}

interface EchoWorkshopSourceCollectionRequest {
  collectionId: string;
  query?: string;
  page?: number;
  pageSize?: number;
}

interface EchoWorkshopSourceSearchResult {
  tracks: EchoWorkshopSourceTrack[];
  total?: number | null;
  hasMore?: boolean;
}

interface EchoWorkshopSourceProviderHandlers {
  search(request: EchoWorkshopSourceSearchRequest): EchoWorkshopSourceSearchResult | Promise<EchoWorkshopSourceSearchResult>;
  resolve(request: { providerTrackId: string }): EchoWorkshopDirectSource | Promise<EchoWorkshopDirectSource>;
  /** At most 50 sources, in request order. Omission uses sequential resolve calls. */
  resolveMany?(request: { providerTrackIds: string[] }): EchoWorkshopDirectSource[] | Promise<EchoWorkshopDirectSource[]>;
  browse?(request: EchoWorkshopSourceBrowseRequest): EchoWorkshopSourceSearchResult | Promise<EchoWorkshopSourceSearchResult>;
  listCollection?(request: EchoWorkshopSourceCollectionRequest): EchoWorkshopSourceSearchResult | Promise<EchoWorkshopSourceSearchResult>;
}

interface EchoWorkshopLyricsCandidate {
  providerResult?: EchoWorkshopLyricsProviderResult;
  providerLyricsId?: string;
  instrumental?: boolean;
  karaokeLyrics?: string;
  translationLyrics?: string;
  romanizationLyrics?: string;
  matchReasons?: string[];
  ttml?: string;
  artist?: string;
  album?: string;
  durationSeconds?: number;
  title?: string;
  language?: string;
  source?: string;
  sourceUrl?: string;
  confidence?: number;
  lrc?: string;
  text?: string;
}

interface EchoWorkshopLyricsProviderResult {
  provider: string;
  providerLyricsId: string | null;
  title: string;
  artist: string;
  album: string | null;
  durationSeconds: number | null;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
  karaokeLyrics?: string | null;
  translationLyrics?: string | null;
  romanizationLyrics?: string | null;
  sourceUrl?: string | null;
  sourceLabel?: string;
  matchReasons?: string[];
  raw?: unknown;
}

interface EchoWorkshopLyricsRequest {
  lookup?: {
    /** Full host-normalized identity; contains no file path. */
    normalized?: {
      osuIdentity?: {title:string|null;artist:string|null};
      rawTitle:string;rawArtist:string;rawAlbum:string|null;durationSeconds:number|null;
      searchTitle:string;searchArtist:string;searchAlbum:string|null;
      identityTitle:string;identityArtist:string;identityAlbum:string|null;
      versionFlags:Record<string,boolean>;coverIntent:boolean;hasReliableDuration:boolean;
      possibleOriginalTitle:string|null;possibleCoverTitle:string|null;
      searchVariants:Array<{title:string;artist:string;album:string|null;reason:string;priority:number}>;
    };
    timeoutMs: number;
    collectAllCandidates: boolean;
    searchVariants: Array<{ title: string; artist: string; album: string | null; reason: string; priority: number }>;
    identity?: {
      versionFlags: Record<string, boolean>;
      coverIntent: boolean;
      possibleOriginalTitle: string | null;
      osuIdentity?: { title: string | null; artist: string | null };
    };
  };
  track: {
    id: string | null;
    title: string;
    artist: string;
    album: string | null;
    durationSeconds: number | null;
    mediaType?: 'local' | 'remote' | 'streaming';
    sourceId?: string | null;
    stableKey?: string | null;
    osuIdentity?: {title:string|null;artist:string|null};
  };
  query?: string;
}

interface EchoWorkshopMetadataCandidate {
  title?: string;
  artist?: string;
  album?: string;
  albumArtist?: string;
  genre?: string;
  year?: number;
  trackNo?: number;
  discNo?: number;
  bpm?: number;
  confidence?: number;
  source?: string;
  sourceUrl?: string;
}

interface EchoWorkshopCoverCandidate {
  imageUrl: string;
  title?: string;
  source?: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
  confidence?: number;
}

/** Declare contributes.metadataProviders[].entity to replace read-only detail text. */
interface EchoWorkshopDetailRequest {
  entity: 'artist' | 'album'; name: string; artist?: string; year?: number | null; force: boolean;
}
interface EchoWorkshopDetailInfo {
  title: string; description: string | null; extract: string; language: string;
  artistExtract?: string | null; sources: Array<{ label: string; url: string }>;
  /** Max 3 sourced HTTPS images. Requires covers:read; host checks real pixels and issues a temporary hero URL. */
  heroImages?: Array<{ url: string; sourceIndex: number }>;
  /** Artist display facts, max 12, label 60 and value 600 characters; up to 3 source indices per fact. */
  facts?: Array<{ label: string; value: string; sourceIndices?: number[] }>;
  /** Max 6 relations. sourceIndex references sources; no arbitrary generated URLs. */
  relatedArtists?: Array<{ name: string; type: string | null; sourceIndex: number }>;
  releaseDetails?: {
    title: string; date: string | null; country: string | null; barcode: string | null; status: string | null;
    labels: Array<{ name: string; catalogNumber: string | null }>;
    mediaFormats: string[]; copyrights: string[];
  } | null;
  /** Max 4 display editions, referenced by sourceIndex; no provider IDs or local match claims. */
  releaseVersions?: Array<{
    title: string; date: string | null; country: string | null; note: string | null;
    mediaFormats: string[]; labels: string[]; catalogNumbers: string[]; trackCount: number | null;
    barcode: string | null; status: string | null; sourceIndex: number;
  }>;
  /** Max 8 roles, 12 people per role. Display only; never saved as local tags. */
  credits?: Array<{ role: string; people: Array<{ name: string; detail: string | null; trackTitle: string | null }> }>;
}

interface EchoWorkshopNetworkRequest {
  /** remoteModels packages only. Requests trusted host consent for an exact HTTPS hostname; returns 204 without sending a request. */
  approveHost?: boolean;
  requestId?: string;
  url: string;
  method?: 'GET' | 'HEAD' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS';
  headers?: Record<string, string>;
  body?: string;
}

interface EchoWorkshopNetworkResponse {
  /** Present for bounded byte-range responses; decode with a streaming TextDecoder. */
  bodyBase64?: string;
  url: string;
  status: number;
  statusText: string;
  ok: boolean;
  headers: Record<string, string>;
  body: string;
}


interface EchoWorkshopSandboxLyrics {
  kind: 'empty' | 'plain' | 'synced' | 'instrumental';
  title: string;
  artist: string;
  album: string | null;
  durationSeconds: number | null;
  offsetMs: number;
  provider: 'none' | 'local' | 'manual' | 'cached' | 'remote';
  lines: Array<{
    timeMs: number;
    text: string;
    translation: string | null;
    romanization: string | null;
    kana: string | null;
    words: Array<{ text: string; startMs: number; endMs: number | null }>;
  }>;
  plainText: string | null;
  syncedText: string | null;
}

interface EchoWorkshopRegisteredCommand {
  id: string;
  title: string;
}

type EchoWorkshopHostUnavailableReason =
  | 'unsupported-platform'
  | 'not-entitled'
  | 'capability-not-approved'
  | 'audio-core-unavailable'
  | 'library-unavailable'
  | 'queue-unavailable'
  | 'decoder-unavailable'
  | 'current-mode-incompatible'
  | 'local-track-required'
  | 'feature-disabled';

interface EchoWorkshopHostFeatureAvailability {
  supported: boolean;
  granted: boolean;
  available: boolean;
  reason: EchoWorkshopHostUnavailableReason | null;
}

interface EchoWorkshopHostCapabilities {
  apiVersion: 2;
  domains?: Record<string, { contract: string; owner: string; minimumEchoVersion: string; limits: Record<string, number> }>;
  features: Record<string, EchoWorkshopHostFeatureAvailability>;
}

/**
 * Host-owned panel sizes. `immersive` fills the whole ECHO window content area (including over the
 * player bar) with no host chrome at all, so the panel must offer its own way out via
 * `echo.ui.closePanel()` (the host's `Ctrl+Shift+Esc` emergency exit always remains). Hosts older
 * than the version that introduced it reject the value with `invalid-payload`, so fall back to `full`
 * when the request fails.
 */
type EchoWorkshopPanelSize = 'compact' | 'comfortable' | 'wide' | 'full' | 'immersive';
type EchoWorkshopPanelAttention = 'none' | 'info' | 'warning';

interface EchoWorkshopPanelPresentation {
  /** Up to 8 HTTP(S) sources shown by host chrome; only a user click opens a browser. */
  sourceLinks?: Array<{ label: string; url: string }>;
  title: string;
  badge: string | null;
  dirty: boolean;
  attention: EchoWorkshopPanelAttention;
  size: EchoWorkshopPanelSize;
}

interface EchoWorkshopUiAppearance {
  accent: string;
  accentText: string;
  panel: string;
  text: string;
  heading: string;
  muted: string;
  appBg: string;
  border: string;
  player: string;
}

interface EchoWorkshopParentPage {
  routeId: string;
  title: string | null;
  pluginPage: { pluginId: string; panelId: string } | null;
  selection: Array<{ trackId: string; path?: string }>;
}

interface EchoWorkshopUiContext {
  surface: 'runtime' | 'panel';
  /** Host MV view activity, including MV used as the lyrics background; independent of panel visibility. */
  mvViewActive?: boolean;
  /** Present only in a host-managed desktop runtime. */
  desktop?: { bottomInset: number };
  panel: { id: string; purpose?: 'mv-settings'; placement: 'main' | 'utility' | 'drawer' | 'sidebar' | 'home' | 'playlists' | 'lyrics' | 'home-widget' | 'lyrics-widget' | 'desktop-widget' | 'queue' | 'track-detail' | 'player' | 'page' } | null;
  visible: boolean;
  locale: string;
  direction: 'ltr' | 'rtl';
  colorScheme: 'light' | 'dark';
  reducedMotion: boolean;
  viewport: { width: number; height: number };
  /** A bounded snapshot of ECHO semantic theme tokens. */
  appearance: EchoWorkshopUiAppearance;
  presentation: EchoWorkshopPanelPresentation | null;
}

type EchoWorkshopCommandInput = Record<string, string | number | boolean | null>;

type EchoWorkshopExtensionKind = 'command' | 'page' | 'panel' | 'agent' | 'source-provider' | 'lyrics-provider' | 'metadata-provider'
  | 'cover-provider' | 'theme-preset' | 'track-action' | 'main-menu' | 'column' | 'player-action' | 'settings';
type EchoWorkshopExtensionJson = null | boolean | number | string | EchoWorkshopExtensionJson[] | { [key: string]: EchoWorkshopExtensionJson };

interface EchoWorkshopExtension {
  key: string;
  kind: EchoWorkshopExtensionKind;
  id: string;
  title: string;
  description: string | null;
  pluginId: string;
  pluginName: string;
  ready: boolean;
  hasParameters: boolean;
  requiresConfirmation: boolean;
  pluginVersion: string;
  sourceId: string;
  itemId: string;
  placement: string | null;
  launchable: boolean;
  invokeKey?: string;
}

interface EchoWorkshopApi {
  extensions: {
    /** Defaults to commands and native pages. Use scope: 'all' or a specific kind for other contributions. */
    list(query?: { page?: number; pageSize?: number; search?: string; kind?: EchoWorkshopExtensionKind;
      scope?: 'all'; pluginId?: string; exported?: boolean }): Promise<EchoWorkshopPage<EchoWorkshopExtension>>;
    /** Requires extensions:launch. Uses host forms/confirmation and lazy runtime startup.
     * Resolves when the launch is accepted; it does not return the target command's result. */
    launch(key: string): Promise<null>;
    /** Plug-in only. Requires extensions:invoke, an import declaration and the current invokeKey of an exported command. */
    invoke(key: string, input?: EchoWorkshopExtensionJson): Promise<EchoWorkshopExtensionJson>;
    onChanged(handler: (payload: { revision: number }) => unknown): EchoWorkshopUnsubscribe;
  };
  /** Package-local URLs work in plugin panels and full UI runtimes. No host paths or external URLs. */
  assets: {
    url(path: string): string;
    text(path: string): Promise<string>;
    arrayBuffer(path: string): Promise<ArrayBuffer>;
  };
  window: {
    /** Host window facts; requires window:control. No polling is needed for changes. */
    isMaximized(): Promise<boolean>;
    isFullscreen(): Promise<boolean>;
    onMaximizedChange(handler: (maximized: boolean) => unknown): EchoWorkshopUnsubscribe;
    onFullscreenChange(handler: (fullscreen: boolean) => unknown): EchoWorkshopUnsubscribe;
    minimize(): Promise<null>;
    toggleMaximize(): Promise<null>;
    toggleFullscreen(): Promise<null>;
    close(): Promise<null>;
    getDesktopWall(): Promise<{ supported: boolean; enabled: boolean }>;
    setDesktopWall(enabled: boolean): Promise<{ supported: boolean; enabled: boolean }>;
  };
  host: {
    onChanged(handler: (change: { domain: 'dsp' | 'home' | 'presence' | 'bridge' | 'media-session' }) => unknown): EchoWorkshopUnsubscribe;
    /** Returns sanitized API 2 feature states; it never includes account, device, path, or license data. */
    getCapabilities(): Promise<EchoWorkshopHostCapabilities>;
    /** Accepts an API action id (for example audio:getSpectrum) or a declared capability id. */
    getFeatureAvailability(featureId: string): Promise<EchoWorkshopHostFeatureAvailability>;
  };
  commands: {
    /**
     * A single-track context command receives one sanitized EchoWorkshopTrack.
     * A `selection: "multiple"` command receives EchoWorkshopTrack[] (at most 100).
     * From ECHO 26.10.18, track commands with parameters receive (values, selection)
     * after the host form submits; confirmation-only commands retain (selection).
     * Player buttons and main-menu shortcuts also support host parameters/confirmation.
     * A playlist column command receives EchoWorkshopTrack[] for the visible rows and
     * returns `{ trackId, value }[]`, with each value at most 24 characters.
     */
    /** A parameterized command receives one host-validated EchoWorkshopCommandInput as its first argument. */
    register<TInput = unknown, TResult = unknown>(id: string, metadata: { title: string }, handler: (input: TInput, ...args: unknown[]) => TResult | Promise<TResult>): void;
    /** Compose declared commands inside the same sandbox without adding a host permission. */
    execute<TResult = unknown>(id: string, input?: unknown): Promise<TResult>;
    /** Return commands registered by this plug-in runtime. */
    list(): ReadonlyArray<EchoWorkshopRegisteredCommand>;
  };
  events: {
    /** Sent only to the frame preparing this collection; processed counts staged or skipped source entries. */
    on(eventName: 'sources:collection-progress', handler: (progress: { providerId: string; collectionId: string;
      stage: 'reading' | 'resolving' | 'writing' | 'committing' | 'starting'; page: number; processed: number; total: number | null }) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'window:maximized-changed' | 'window:fullscreen-changed', handler: (value: boolean) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'extensions:changed', handler: (payload: { revision: number }) => unknown): EchoWorkshopUnsubscribe;
    /** Available in full UI runtimes; sampledAtMs is the host monotonic browser time. */
    on(eventName: 'playback:clock', handler: (clock: { currentTrackId: string | null; state: string; positionSeconds: number; durationSeconds: number; playbackRate: number; sampledAtMs: number; generation: number | null }) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'lyrics:changed', handler: (value: { trackId: string | null; revision: number; lyrics: EchoWorkshopSandboxLyrics | null }) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'transition:committed', handler: (payload: EchoWorkshopTransitionCommitted) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'playback:status' | 'audio:spectrum' | 'queue:changed' | 'library:changed' | 'library:liked-changed' | 'settings:changed', handler: (payload: unknown) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'media-session:command', handler: (payload: EchoWorkshopMediaSessionCommand) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'companion:state', handler: (payload: EchoWorkshopCompanionState) => unknown): EchoWorkshopUnsubscribe;
    on(eventName: 'sleep-timer:tick', handler: (payload: { remainingMs: number }) => unknown): EchoWorkshopUnsubscribe;
  };
  navigation: {
    /**
     * Opens a built-in route, or a native sidebar page.
     * Page route ids are `plugin:<pluginId>:<panelId>`.
     * Opening this plug-in's own page does not require `navigation`; every other route does.
     * Unknown ids reject with `invalid-payload`; a well-formed page id that is
     * not currently registered is ignored by the host.
     */
    /** UI runtimes exit by default; dismissRuntime: false preserves the custom interface. */
    open(routeId: string, options?: { dismissRuntime?: boolean }): Promise<null>;
  };
  mediaSession: {
    onChanged(handler: (change: null) => unknown): EchoWorkshopUnsubscribe;
    setEnabled(enabled: boolean): Promise<EchoWorkshopMediaSessionStatus>;
    /** Windows SMTC lyric-title display. Linux MPRIS reports unsupported-platform. */
    setLyricsEnabled(enabled: boolean): Promise<EchoWorkshopMediaSessionStatus>;
    /** Also available to full shell themes declaring the same runtime capability. */
    /** Windows SMTC or Linux MPRIS. Requires `media-session:control`. Paths and host names are omitted. */
    getStatus(): Promise<EchoWorkshopMediaSessionStatus>;
    setEnabledActions(actions: { play: boolean; pause: boolean; previous: boolean; next: boolean; seek?: boolean }): Promise<null>;
    setPlaybackModes(modes: { shuffle: boolean; repeat: 'none' | 'track' | 'list' }): Promise<null>;
    restart(): Promise<EchoWorkshopMediaSessionStatus>;
    onCommand(handler: (command: EchoWorkshopMediaSessionCommand) => unknown): EchoWorkshopUnsubscribe;
  };
  companion: {
    desktopWidgets: EchoWorkshopDesktopWidgetsApi;
    /** Full shell themes may declare companion:control for these actions and state events. */
    /** Local companion windows. Requires `companion:control`. Bounds and file paths are omitted. */
    desktopLyrics: {
      getState(): Promise<EchoWorkshopCompanionDesktopLyrics>;
      show(): Promise<EchoWorkshopCompanionDesktopLyrics>;
      hide(): Promise<EchoWorkshopCompanionDesktopLyrics>;
      setLocked(locked: boolean): Promise<EchoWorkshopCompanionDesktopLyrics>;
      reset(): Promise<EchoWorkshopCompanionDesktopLyrics>;
    };
    miniPlayer: {
      getState(): Promise<EchoWorkshopCompanionMiniPlayer>;
      show(): Promise<EchoWorkshopCompanionMiniPlayer>;
      hide(): Promise<EchoWorkshopCompanionMiniPlayer>;
      setLocked(locked: boolean): Promise<EchoWorkshopCompanionMiniPlayer>;
      setLayout(layout: 'compact' | 'expanded' | 'queue'): Promise<EchoWorkshopCompanionMiniPlayer>;
      reset(): Promise<EchoWorkshopCompanionMiniPlayer>;
    };
    pet: {
      getState(): Promise<EchoWorkshopCompanionPet>;
      show(): Promise<EchoWorkshopCompanionPet>;
      hide(): Promise<EchoWorkshopCompanionPet>;
      setScale(scalePercent: number): Promise<EchoWorkshopCompanionPet>;
      reset(): Promise<EchoWorkshopCompanionPet>;
    };
    /** Missing on non-Windows hosts; those calls reject with `unsupported-platform`. */
    taskbar: {
      getState(): Promise<EchoWorkshopCompanionTaskbar>;
      show(): Promise<EchoWorkshopCompanionTaskbar>;
      hide(): Promise<EchoWorkshopCompanionTaskbar>;
      setEnabled(enabled: boolean): Promise<EchoWorkshopCompanionTaskbar>;
    };
    onState(handler: (payload: EchoWorkshopCompanionState) => unknown): EchoWorkshopUnsubscribe;
  };
  sleepTimer: {
    /** Requires `sleep-timer:control`. Duration is 1 to 720 minutes. */
    getStatus(): Promise<EchoWorkshopSleepTimerStatus>;
    start(request: { durationMinutes: number; action: 'pause' | 'stop' | 'quit'; fadeOut: boolean }): Promise<EchoWorkshopSleepTimerStatus>;
    cancel(): Promise<EchoWorkshopSleepTimerStatus>;
    onTick(handler: (payload: { remainingMs: number }) => unknown): EchoWorkshopUnsubscribe;
  };
  presence: {
    onChanged(handler: (change: null) => unknown): EchoWorkshopUnsubscribe;
    /** Requires `presence:control`; shared with theme runtimes. Changes persist in ECHO settings. */
    steam: {
      /** No Steam identity, status preview, computer or process fields. */
      getStatus(): Promise<EchoWorkshopSteamPresence>;
      /** Whitelisted configuration only; monitored apps, profiles, identity and hardware values are excluded. */
      getSettings(): Promise<EchoWorkshopSteamPresenceSettings>;
      /** Merge supplied fields; replace only supplied per-state frame arrays. Empty template text restores that state's default.
       * Does not change mode or enable presence. Invalid shapes reject as invalid-payload, invalid templates as invalid-template. */
      updateSettings(patch: EchoWorkshopSteamPresenceSettingsPatch): Promise<EchoWorkshopSteamPresenceSettings>;
      getOptions(): Promise<EchoWorkshopSteamPresenceOptions>;
      /** Enabling from off selects detailed mode; other enabled modes are preserved. */
      setEnabled(enabled: boolean): Promise<EchoWorkshopSteamPresence>;
      setMode(mode: EchoWorkshopSteamPresence['mode']): Promise<EchoWorkshopSteamPresence>;
      /** Literal text, at most 160 characters; host output is bounded to 220 UTF-8 bytes.
       * includeTrack defaults false; expiresAt is Unix milliseconds or null (manual clear).
       * Does not enable presence or bypass off/basic/privacy policy. */
      setTemporaryStatus(status: { text: string; includeTrack?: boolean; expiresAt?: number | null }): Promise<EchoWorkshopSteamPresence>;
      clearTemporaryStatus(): Promise<EchoWorkshopSteamPresence>;
    };
    /** Requires `presence:control`. Login, tokens, passwords and account names are not exposed. */
    discord: {
      getStatus(): Promise<EchoWorkshopDiscordPresence>;
      setEnabled(enabled: boolean): Promise<EchoWorkshopDiscordPresence>;
    };
    lastfm: {
      getStatus(): Promise<EchoWorkshopLastFmPresence>;
      setEnabled(enabled: boolean): Promise<EchoWorkshopLastFmPresence>;
      setNowPlayingEnabled(enabled: boolean): Promise<EchoWorkshopLastFmPresence>;
      setScrobbleEnabled(enabled: boolean): Promise<EchoWorkshopLastFmPresence>;
      disconnect(): Promise<EchoWorkshopLastFmPresence>;
    };
    listenBrainz: {
      getStatus(): Promise<EchoWorkshopListenBrainzPresence>;
      setFlags(flags: { enabled?: boolean; nowPlayingEnabled?: boolean; scrobbleEnabled?: boolean }): Promise<EchoWorkshopListenBrainzPresence>;
      disconnect(): Promise<EchoWorkshopListenBrainzPresence>;
    };
  };
  bridge: {
    onChanged(handler: (change: null) => unknown): EchoWorkshopUnsubscribe;
    /** Requires `bridge:control`. Addresses, ports, passwords, topics and pairing material are omitted. */
    stage: {
      getStatus(): Promise<{ running: boolean; obsEnabled: boolean; apiEnabled: boolean; eventClients: number }>;
      setEnabled(patch: { obsBrowserSourceEnabled?: boolean; stageApiEnabled?: boolean }): Promise<{ running: boolean; obsEnabled: boolean; apiEnabled: boolean; eventClients: number }>;
    };
    obsBrowser: {
      getStatus(): Promise<{ enabled: boolean; fontSize: number; translation: boolean; romanization: boolean; showTrack: boolean; background: 'transparent' | 'cover'; offsetMs: number; clients: number }>;
      update(patch: { enabled?: boolean; fontSize?: number; translation?: boolean; romanization?: boolean; showTrack?: boolean; background?: 'transparent' | 'cover'; offsetMs?: number }): Promise<{ enabled: boolean; fontSize: number; translation: boolean; romanization: boolean; showTrack: boolean; background: 'transparent' | 'cover'; offsetMs: number; clients: number }>;
    };
    obsWebSocket: {
      getStatus(): Promise<{ enabled: boolean; phase: 'disabled' | 'connecting' | 'connected' | 'error'; connected: boolean; passwordConfigured: boolean }>;
      setEnabled(enabled: boolean): Promise<{ enabled: boolean; phase: 'disabled' | 'connecting' | 'connected' | 'error'; connected: boolean; passwordConfigured: boolean }>;
    };
    mqtt: {
      getStatus(): Promise<{ enabled: boolean; phase: 'disabled' | 'connecting' | 'connected' | 'error'; connected: boolean; passwordConfigured: boolean; homeAssistantDiscoveryEnabled: boolean }>;
      setEnabled(enabled: boolean): Promise<{ enabled: boolean; phase: 'disabled' | 'connecting' | 'connected' | 'error'; connected: boolean; passwordConfigured: boolean; homeAssistantDiscoveryEnabled: boolean }>;
    };
    hqPlayer: {
      getStatus(): Promise<{ enabled: boolean; state: string; mediaServerEnabled: boolean; defaultPlaybackBackend: 'echoNative' | 'hqplayer' | 'ask' }>;
      setEnabled(enabled: boolean): Promise<{ enabled: boolean; state: string; mediaServerEnabled: boolean; defaultPlaybackBackend: 'echoNative' | 'hqplayer' | 'ask' }>;
      sendLastControl(): Promise<{ state: string; reason: string | null; command: string }>;
    };
    echoLink: {
      getStatus(): Promise<{ enabled: boolean; running: boolean; pairingActive: boolean; clientCount: number }>;
      setEnabled(enabled: boolean): Promise<{ enabled: boolean; running: boolean; pairingActive: boolean; clientCount: number }>;
    };
  };
  playback: {
    getStatus(): Promise<EchoWorkshopPlaybackStatus>;
    getRate(): Promise<number>;
    setRate(rate: number): Promise<number>;
    play(): Promise<null>;
    pause(): Promise<null>;
    stop(): Promise<null>;
    seek(positionSeconds: number): Promise<null>;
    previous(): Promise<null>;
    next(): Promise<null>;
    /** Schedule the boundary at this media position of the currently playing track. */
    nextAt(positionSeconds: number): Promise<EchoWorkshopTransitionPreparation>;
    setVolume(volume: number): Promise<null>;
    setShuffle(enabled: boolean): Promise<null>;
    toggleShuffle(): Promise<null>;
    setRepeat(mode: 'off' | 'one' | 'all'): Promise<null>;
    cycleRepeat(): Promise<null>;
    playUrl(url: string, metadata?: Omit<EchoWorkshopDirectSource, 'url'>): Promise<EchoWorkshopTrackActionResult>;
  };
  audio: {
    output: EchoWorkshopAudioOutputApi;
    getSpectrum(): Promise<EchoWorkshopSpectrum>;
    /** Current native visualization snapshot. Requires audio:spectrum; does not start a decoder or add a poller. */
    getVisualization(options?: EchoWorkshopAudioVisualizationOptions): Promise<EchoWorkshopAudioVisualization>;
    /** Full current local file, pre-DSP mono downmix. One on-demand analysis; may take up to 60s.
     * Bytes are time-major, 0..255 maps linearly to -100..0 dBFS; aggregate is peak per cell.
     * Rejects on track change, unavailable resources/decoder, remote tracks or revoked permission. */
    readAnalysis(subscriptionId: string): Promise<EchoWorkshopLiveAudioFrame>;
    unsubscribeAnalysis(subscriptionId: string): Promise<null>;
    getOutputAnalysis(options?: EchoWorkshopLiveAudioOptions): Promise<EchoWorkshopLiveAudioFrame>;
    subscribeAnalysis(options: EchoWorkshopLiveAudioOptions, handler: (frame: EchoWorkshopLiveAudioFrame) => unknown | Promise<unknown>, onError: (error: Error) => unknown | Promise<unknown>): Promise<EchoWorkshopLiveAudioSubscription>;
    subscribeOutputAnalysis(options: EchoWorkshopOutputAnalysisOptions, handler: (frame: EchoWorkshopOutputAnalysisFrame) => unknown | Promise<unknown>, onError: (error: Error) => unknown | Promise<unknown>): Promise<EchoWorkshopOutputAnalysisLease & {unsubscribe(): Promise<void>}>;
    readOutputAnalysis(subscriptionId: string): Promise<EchoWorkshopOutputAnalysisFrame>;
    unsubscribeOutputAnalysis(subscriptionId: string): Promise<null>;
    subscribeMeasurements(options: EchoWorkshopMeasurementOptions, handler: (frame: EchoWorkshopMeasurementFrame) => unknown | Promise<unknown>, onError: (error: Error) => unknown | Promise<unknown>): Promise<EchoWorkshopMeasurementLease & {unsubscribe(): Promise<void>}>;
    readMeasurements(subscriptionId:string):Promise<EchoWorkshopMeasurementFrame>;
    resetMeasurements(subscriptionId:string):Promise<null>;
    unsubscribeMeasurements(subscriptionId:string):Promise<null>;
    getAnalysisAvailability():Promise<EchoWorkshopAnalysisAvailability>;
    subscribeFileAnalysis(options:EchoWorkshopFileAnalysisOptions,handler:(frame:EchoWorkshopFileAnalysisFrame)=>unknown|Promise<unknown>,onError:(error:Error)=>unknown|Promise<unknown>):Promise<EchoWorkshopFileAnalysisLease & {unsubscribe():Promise<void>;update(options:EchoWorkshopFileAnalysisOptions):Promise<EchoWorkshopFileAnalysisLease>}>;
    readFileAnalysis(subscriptionId:string):Promise<EchoWorkshopFileAnalysisFrame>;
    updateFileAnalysis(subscriptionId:string,options:EchoWorkshopFileAnalysisOptions):Promise<EchoWorkshopFileAnalysisLease>;
    unsubscribeFileAnalysis(subscriptionId:string):Promise<null>;
    getAnalysisCapabilities(): Promise<EchoWorkshopAudioAnalysisCapabilities>;
    negotiateAnalysis(options: EchoWorkshopAudioAnalysisRequest, alternatives?: EchoWorkshopAudioAnalysisRequest['config'][]): Promise<EchoWorkshopAudioAnalysisNegotiation>;
    analyze(options: EchoWorkshopAudioAnalysisRequest): Promise<EchoWorkshopAudioAnalysisResult>;
    getWaveformOverview(options: EchoWorkshopWaveformOverviewRequest): Promise<EchoWorkshopAudioAnalysisResult>;
    openAnalysisTask(options: EchoWorkshopAudioRangeRequest): Promise<EchoWorkshopAudioRangeTask>;
    readAnalysisTask(taskId: string): Promise<EchoWorkshopAudioRangeChunk>;
    cancelAnalysisTask(taskId: string): Promise<null>;
    releaseAnalysis(): Promise<null>;
    getSpectrogram(options: { trackId: string }): Promise<EchoWorkshopSpectrogram>;
    transition: {
      registerProvider(id: string, meta: { name?: string }, provider: EchoWorkshopTransitionProvider): Promise<() => Promise<void>>;
    };
    dsp: {
      onChanged(handler: (change: null) => unknown): EchoWorkshopUnsubscribe;
      /** Full shell themes may declare audio:dsp-read / audio:dsp-write for built-in rack modules.
       * workshopAudioEffect remains tied to a verified plug-in identity. Native entitlement and mode checks still apply. */
      listModules(): Promise<EchoWorkshopDspModuleId[]>;
      /** audio:dsp-read. Reads the saved rack configuration. */
      getGraph(): Promise<EchoWorkshopDspGraph>;
      /** audio:dsp-read + audio:dsp-graph-write. Applies a complete graph using its read revision. */
      applyGraph(graph: EchoWorkshopDspGraph): Promise<EchoWorkshopDspGraph>;
      getModule<T extends EchoWorkshopDspModuleId>(moduleId: T): Promise<EchoWorkshopDspModuleStateMap[T]>;
      setModule<T extends EchoWorkshopDspModuleId>(moduleId: T, state: Partial<EchoWorkshopDspWritableStateMap[T]>): Promise<EchoWorkshopDspModuleStateMap[T]>;
      getRackOrder(): Promise<EchoWorkshopDspRackModuleId[]>;
      setRackOrder(order: EchoWorkshopDspRackModuleId[]): Promise<EchoWorkshopDspRackModuleId[]>;
    };
    offline: {
      /** Starts a host-decoded local-track PCM stream after per-track user confirmation. */
      open(options: { trackId: string; sampleRate?: number; channels?: 1 | 2; sampleFormat?: 's16le' | 'f32le' }): Promise<EchoWorkshopOfflineAudioSession>;
      /** Reads a bounded sequential PCM chunk. At most one read may be pending per session. */
      read(sessionId: string, options?: { maxFrames?: number }): Promise<EchoWorkshopOfflineAudioChunk>;
      /** Replaces the decoder with an accurate input-side seek; rejects while a read is pending. */
      seek(sessionId: string, positionSeconds: number): Promise<null>;
      close(sessionId: string): Promise<null>;
    };
  };
  library: EchoWorkshopLibraryApi;
  queue: {
    get(): Promise<EchoWorkshopQueueSnapshot>;
    /** Bounded access beyond the 500-item snapshot; requires ECHO 26.10.18. */
    getPage(query?: EchoWorkshopQueuePageQuery): Promise<EchoWorkshopQueuePage>;
    /** Core-backed bounded context, including four upcoming occurrences. Requires supporting ECHO build. */
    recommendationContext(): Promise<EchoWorkshopRecommendationContext>;
    /** At most three local tracks. Atomic identity check; never starts or interrupts playback. */
    prepareNext(input: { identity: EchoWorkshopNextQueueIdentity; trackIds: string[] }): Promise<EchoWorkshopPreparedNextResult>;
    /** Removes specified pending next-up occurrences only; current audio is protected. */
    cancelPrepared(input: { identity: EchoWorkshopNextQueueIdentity; queueIds: string[] }): Promise<EchoWorkshopPreparedNextResult>;
    playTrack(trackId: string, queueTrackIds?: string[]): Promise<EchoWorkshopTrackActionResult>;
    enqueueTrack(trackId: string): Promise<EchoWorkshopTrackActionResult>;
    playItem(queueId: string): Promise<null>;
    moveItem(queueId: string, toIndex: number): Promise<null>;
    /** Exact complete permutation of queue identities; current playback stays active. */
    reorder(queueIds: string[]): Promise<null>;
    removeItem(queueId: string): Promise<null>;
    clear(): Promise<null>;
    playAlbum(albumId: string): Promise<EchoWorkshopCollectionPlayResult>;
    playArtist(artistId: string): Promise<EchoWorkshopCollectionPlayResult>;
    playGenre(genreId: string): Promise<EchoWorkshopCollectionPlayResult>;
    playPlaylist(playlistId: string): Promise<EchoWorkshopCollectionPlayResult>;
    playLiked(): Promise<EchoWorkshopCollectionPlayResult>;
  };
  sources: {
    playDirect(source: EchoWorkshopDirectSource): Promise<EchoWorkshopTrackActionResult>;
    enqueueDirect(source: EchoWorkshopDirectSource): Promise<EchoWorkshopTrackActionResult>;
    playQueue(sources: EchoWorkshopDirectSource[]): Promise<EchoWorkshopTracksActionResult>;
    registerProvider(id: string, metadata: { title: string }, handlers: EchoWorkshopSourceProviderHandlers): void;
    search(providerId: string, request: Partial<EchoWorkshopSourceSearchRequest>): Promise<EchoWorkshopSourceSearchResult>;
    browse(providerId: string, request?: EchoWorkshopSourceBrowseRequest): Promise<EchoWorkshopSourceSearchResult>;
    listCollection(providerId: string, collectionId: string, request?: EchoWorkshopSourceBrowseRequest): Promise<EchoWorkshopSourceSearchResult>;
    /** Pages into Core's disk queue. progressive starts after the selected batch commits; cancellation retains committed batches. */
    playCollection(providerId: string, collectionId: string, options?: { title?: string; startTrackId?: string; progressive?: boolean }): Promise<null>;
    cancelCollection(): Promise<null>;
    resolve(providerId: string, providerTrackId: string): Promise<EchoWorkshopDirectSource>;
  };
  agents: {
    register(id: string, metadata: { title: string }, handler: (input: unknown, context: { agentId: string }) => unknown | Promise<unknown>): void;
    run(agentId: string, input: unknown): Promise<unknown>;
  };
  network: {
    cancel(requestId: string): Promise<null>;
    request(options: EchoWorkshopNetworkRequest): Promise<EchoWorkshopNetworkResponse>;
    get(url: string, options?: Omit<EchoWorkshopNetworkRequest, 'url' | 'method' | 'body'>): Promise<EchoWorkshopNetworkResponse>;
    post(url: string, body: string, options?: Omit<EchoWorkshopNetworkRequest, 'url' | 'method' | 'body'>): Promise<EchoWorkshopNetworkResponse>;
  };
  home: EchoWorkshopHomeApi;
  lyrics: EchoWorkshopLyricsWorkflows & EchoWorkshopLyricsSourceApi & {
    registerProvider(id: string, metadata: { title: string }, handler: (request: EchoWorkshopLyricsRequest, context: { providerId: string; signal: AbortSignal }) => { candidates: EchoWorkshopLyricsCandidate[] } | Promise<{ candidates: EchoWorkshopLyricsCandidate[] }>): void;
    get(trackId?: string): Promise<EchoWorkshopSandboxLyrics | null>;
    createTimeline(document: EchoWorkshopSandboxLyrics): EchoWorkshopLyricsTimeline;
    getDisplayPreferences(): Promise<EchoWorkshopLyricsDisplayPreferences>;
    onDisplayPreferencesChanged(handler: (value: EchoWorkshopLyricsDisplayPreferences) => unknown): Promise<EchoWorkshopAsyncUnsubscribe>;
    /** Explicit user action; writes current-track cached lyrics offset only, range -60000..60000 ms. */
    setCurrentOffset(offsetMs: number): Promise<EchoWorkshopSandboxLyrics | null>;
  };
  metadata: EchoWorkshopMetadataWorkflows & {
    registerProvider(id: string, metadata: { title: string }, handler: (request: { track: EchoWorkshopTrack }, context: { providerId: string; signal: AbortSignal }) => { candidates: EchoWorkshopMetadataCandidate[] } | Promise<{ candidates: EchoWorkshopMetadataCandidate[] }>): void;
    registerProvider(id: string, metadata: { title: string }, handler: (request: EchoWorkshopDetailRequest, context: { providerId: string; signal: AbortSignal }) => EchoWorkshopDetailInfo | Promise<EchoWorkshopDetailInfo>): void;
  };
  covers: EchoWorkshopCoversWorkflows & {
    registerProvider(id: string, metadata: { title: string }, handler: (request: { track: EchoWorkshopTrack }, context: { providerId: string; signal: AbortSignal }) => { candidates: EchoWorkshopCoverCandidate[] } | Promise<{ candidates: EchoWorkshopCoverCandidate[] }>): void;
  };
  settings: {
    /** Runtime theme/lyrics packages declare runtime.settings and grant storage; values are isolated per verified package. */
    get(): Promise<Record<string, string | number | boolean | null>>;
    get(settingId: string): Promise<string | number | boolean | null>;
    set(settingId: string, value: string | number | boolean | null): Promise<Record<string, string | number | boolean | null>>;
    onChanged(handler: (values: Record<string, string | number | boolean | null>) => unknown): EchoWorkshopUnsubscribe;
  };
  storage: {
    files: {
      get(key: string): Promise<unknown>;
      set(key: string, value: unknown): Promise<null>;
      remove(key: string): Promise<null>;
      records: EchoWorkshopApi['storage']['records'];
      cache: EchoWorkshopApi['storage']['cache'];
      locations: {
        get(): Promise<{ data: { directory: string; file: string; ready: boolean }; cache: { directory: string; file: string; ready: boolean } }>;
        choose(kind: 'data' | 'cache', mode: 'move' | 'use'): Promise<{ canceled?: boolean; data?: { directory: string; file: string; ready: boolean }; cache?: { directory: string; file: string; ready: boolean } }>;
      };
    };
    /** Async per-record cache, isolated by source/item/plugin. Never use for credentials. */
    records: {
      get(bucket: string, key: string): Promise<{ value: unknown; summary: unknown; revision: number } | null>;
      list(bucket: string, options: { limit: number; before?: number }): Promise<{ items: { key: string; summary: unknown; revision: number }[]; nextCursor: number | null }>;
      set(bucket: string, key: string, value: unknown, summary: unknown, limits: { maxEntries: number; maxBytes: number }, expectedRevision?: number | null): Promise<{ revision: number }>;
      remove(bucket: string, key: string, expectedRevision?: number): Promise<null>;
    };
    cache: {
      get<T = unknown>(bucket: string, key: string): Promise<T | null>;
      /** Atomically stores and evicts oldest accessed records to satisfy both budgets. */
      set(bucket: string, key: string, value: unknown, limits: { maxEntries: number; maxBytes: number; expiresAt: number; ifAbsent?: boolean }): Promise<boolean>;
      remove(bucket: string, key: string): Promise<null>;
    };
    /** Whether this declared activationStorageKey uses host-owned encrypted storage. */
    isSecure(key: string): Promise<boolean>;
    get<T = unknown>(key: string): Promise<T | null>;
    set(key: string, value: unknown): Promise<null>;
    remove(key: string): Promise<null>;
  };
  files: {
    /** Opens a host save dialog; the plug-in never receives the selected local path. */
    export(options: { suggestedName: string; mimeType: string; dataBase64: string }): Promise<EchoWorkshopFileExportResult>;
  };
  trusted: {
    /**
     * Calls the package's trustedEntry in a separate ECHO utility process.
     * Requires system:full approval. The trusted module has normal Node.js system access.
     */
    invoke<TResult = unknown>(method: string, input?: unknown): Promise<TResult>;
  };
  artwork: {
    getPalette(): Promise<EchoWorkshopArtworkPalette>;
    /** Await registration, and await the returned function to release the sampling lease. */
    onPaletteChanged(handler: (value: EchoWorkshopArtworkPalette) => unknown): Promise<EchoWorkshopAsyncUnsubscribe>;
  };
  ui: {
    getLayout(): Promise<EchoWorkshopRuntimeLayout>;
    onLayoutChanged(handler: (value: EchoWorkshopRuntimeLayout) => unknown): Promise<EchoWorkshopAsyncUnsubscribe>;
    getRenderBudget(): Promise<EchoWorkshopRuntimeRenderBudget>;
    onRenderBudgetChanged(handler: (value: EchoWorkshopRuntimeRenderBudget) => unknown): Promise<EchoWorkshopAsyncUnsubscribe>;
    /** Release RAF, subscriptions and GPU resources when this frame is unloaded. */
    onDispose(handler: () => void): EchoWorkshopUnsubscribe;
    notify(message: string): Promise<null>;
    /** Returns a sanitized responsive/theme context for this runtime or visible panel. */
    getContext(): Promise<EchoWorkshopUiContext>;
    /**
     * Returns the host page the plug-in is attached to: route, title and the current
     * library selection. This is not the live parent document. Track ids require
     * `library:read` or `library:path`; file paths require `library:path`.
     */
    getParentPage(): Promise<EchoWorkshopParentPage>;
    /** Updates only the host-owned shell around the current panel. Background runtimes are rejected. */
    setPanelPresentation(presentation: Partial<EchoWorkshopPanelPresentation>): Promise<EchoWorkshopPanelPresentation>;
    /** Open an HTTP(S) URL already registered in this visible panel's sourceLinks, following a user click. Background runtimes reject. */
    openSourceLink(url: string): Promise<null>;
    /**
     * Opens one of this plug-in's declared panels. Background runtimes may call this so
     * `playerBarActions` and dock commands can show a panel. Pass a panel id to open it
     * immediately. Omit the id to let the host choose: one visible panel opens directly,
     * several panels show a host-owned chooser. Returns the opened panel, or `null` if the
     * user dismissed the chooser. Unknown ids reject with `panel-undeclared`.
     */
    openPanel(panelId?: string): Promise<{ id: string; title: string } | null>;
    /** Closes the current visible panel. Background runtimes are rejected. */
    closePanel(): Promise<null>;
    /** Fires when theme, locale, visibility, viewport, or host-owned presentation changes. */
    onContextChanged(handler: (context: EchoWorkshopUiContext) => unknown): EchoWorkshopUnsubscribe;
  };
}

declare const echo: EchoWorkshopApi;
