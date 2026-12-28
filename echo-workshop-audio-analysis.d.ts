/// <reference path="./echo-workshop-live-audio.d.ts" />
/** Stateless, source-file analysis. These are not output-device measurements. */
type EchoWorkshopAudioAnalysisConfig = {
  kind: 'waveform' | 'spectrum' | 'spectrogram' | 'levels' | 'measurements';
  startSeconds: number;
  durationSeconds: number;
  channels: 'mono' | 'stereo';
  sampleRate: number;
  points: number;
  pointsPerSecond:number|null;
  waveform: 'signed' | 'min-max' | 'peak' | 'rms';
  fftSize: number;
  window: 'blackman' | 'hann' | 'rectangular';
  smoothing: number;
  frames: number;
  /** Zero uses the legacy equally spaced frame count. */
  hopSamples: number;
  /** Zero preserves raw FFT bins. */
  frequencyBands: number;
  frequencyScale: 'linear' | 'log';
  aggregation: 'max' | 'mean-power';
  minFrequencyHz: number;
  maxFrequencyHz: number;
  format: 'byte' | 'db' | 'amplitude' | 'power';
  minDb: number;
  maxDb: number;
};
type EchoWorkshopAudioAnalysisRequest = {
  trackId: string;
  requestId: string;
  window?:{beforeSeconds:number;afterSeconds:number};
  config: Pick<EchoWorkshopAudioAnalysisConfig, 'kind'> & Partial<EchoWorkshopAudioAnalysisConfig>;
};
type EchoWorkshopAudioAnalysisResult = {
  trackId: string; requestId: string; config: EchoWorkshopAudioAnalysisConfig;
  status: 'ready' | 'partial' | 'unavailable'; reason: 'end-of-file' | 'empty-range' | null;
  source: 'local_file_pre_dsp'; affectedByVolume: false; affectedByReplayGain: false;
  sampleRate: number; frequencyLayout: 'raw-fft' | 'linear-bands' | 'log-bands' | 'none';
  frequencyRangesHz: [number, number][];
  channelOrder: string[];
  startSeconds: number; endSeconds: number; analyzedAtMs: number;
  /** Channel-major reduced data, then time-major and value; never a full PCM buffer. */
  window?:{anchorSeconds:number;requestedStartSeconds:number;requestedEndSeconds:number;clippedBefore:boolean;clippedAfter:boolean};
  measurements?:EchoWorkshopFileMeasurements;
  values: number[][]; timeSeconds: number[]; frequenciesHz: number[];
  unit: 'linear-amplitude' | 'linear-power' | 'dBFS' | 'byte';
  valueOrder: string[]; nonFinite: 'db-floor'|'null';
};

type EchoWorkshopAudioAnalysisNegotiation =
  | { supported: true; candidateIndex: number; config: EchoWorkshopAudioAnalysisConfig; changedParameters: string[] }
  | { supported: false; reasons: string[] };

interface EchoWorkshopAudioAnalysisCapabilities {
  version: 8;
  measurements: EchoWorkshopMeasurementCapabilities;
  outputAnalysis: EchoWorkshopOutputAnalysisCapabilities;
  tasks: { overviewSampleRates: readonly number[]; overviewDefaultPoints: number; maximumOverviewMs: number; maximumTrackSeconds: number;
    maximumTasks: number; maximumTasksPerClient: number; idleTimeoutMs: number; maximumLifetimeMs: number;
    chunkSeconds: { min: number; max: number; default: number }; continuity: string; prefetch: boolean; resultCache: boolean };
  playbackOutput: EchoWorkshopLiveAudioCapabilities;
  kinds: readonly EchoWorkshopAudioAnalysisConfig['kind'][];
  sources: readonly ('local_file_pre_dsp' | 'native_post_dsp')[];
  trackAccess: string;
  defaults: Omit<EchoWorkshopAudioAnalysisConfig, 'kind'>;
  parameters: { fftSize: readonly number[]; window: readonly string[]; sampleRate: readonly number[];
    channels: readonly string[]; waveform: readonly string[]; format: readonly string[];
    startSeconds: { min: number; max: number; step: string };
    durationSeconds: { min: number; max: number; step: string };
    pointsPerSecond:{min:number;max:number;exclusiveMin:boolean;maximumPoints:number};
    relativeWindow:{anchor:string;beforeSeconds:{min:number;max:number};afterSeconds:{min:number;max:number};maximumTotalSeconds:number};
    points: { min: number; max: number; step: number }; frames: { min: number; max: number; step: number };
    smoothing: { min: number; max: number; unit: string }; frequencyHz: { min: number; max: number; step: string };
    frequencyBands: { min: number; max: number; step: number }; frequencyScale: readonly string[]; aggregation: readonly string[];
    hopSamples: { min: number; max: number; step: number };
    db: { min: number; max: number; step: string };
  };
  fileMeasurements:{algorithm:string;maximumSeconds:number;maximumTaskMs:number;channels:readonly string[];certified:boolean;units:{loudness:string;truePeak:string;loudnessRange:string;crestFactor:string};source:string};
  fileSubscription:{maximumSubscriptions:number;maximumSubscriptionsPerClient:number;intervalMs:{min:number;max:number};expiresAfterMs:number;prefetch:boolean;resultCache:boolean};
  limits: { maximumConcurrentRequests: number; maximumConcurrentRequestsPerClient: number; maximumValues: number; maximumFftPointsPerRequest: number;
    maximumAnalysisMs: number; maximumResponseBytes: number };
  combinations: readonly string[];
  access: { query: boolean; runtimeConfiguration: boolean; subscription: boolean; history: boolean;
    future: boolean; fullTrackOverview: boolean; incremental: boolean; automaticDegradation: boolean };
  unsupported: readonly string[];
  lifecycle: string;
  negotiation: { explicitAlternatives: boolean; maximumAlternatives: number; selection: string; startsAnalysis: boolean };
}

type EchoWorkshopWaveformOverviewRequest = {
  trackId: string; requestId: string; points?: number; channels?: 'mono' | 'stereo';
  waveform?: 'min-max' | 'peak' | 'rms'; sampleRate?: number;
};
type EchoWorkshopAudioRangeRequest = {
  trackId: string; requestId: string; startSeconds?: number; endSeconds?: number; chunkSeconds?: number;
  config: Pick<EchoWorkshopAudioAnalysisConfig, 'kind'> & Partial<Omit<EchoWorkshopAudioAnalysisConfig, 'startSeconds' | 'durationSeconds'>>;
};
type EchoWorkshopAudioRangeTask = {
  taskId: string; trackId: string; requestId: string; config: EchoWorkshopAudioAnalysisConfig;
  startSeconds: number; endSeconds: number; chunkSeconds: number; totalChunks: number;
  expiresAfterMs: number; maximumLifetimeMs: number; continuity: 'independent-windows';
};
type EchoWorkshopAudioRangeChunk = {
  taskId: string; index: number; result: EchoWorkshopAudioAnalysisResult;
  nextStartSeconds: number; completedSeconds: number; done: boolean; continuity: 'independent-windows';
};

type EchoWorkshopOutputAnalysisConfig = {
  intervalMs: number; waveformSamples: number; spectrum: boolean; channels: 'mono' | 'stereo';
  fftSize: number; window: 'hann' | 'blackman' | 'rectangular'; smoothing: number;
  format: 'amplitude' | 'power' | 'db' | 'byte';
  sampleRate:number|null;minDb:number;maxDb:number;frequencyBands:number;frequencyScale:'linear'|'log';aggregation:'max'|'mean-power';
  waveformIntervalMs:number|null;spectrumIntervalMs:number|null; minFrequencyHz: number; maxFrequencyHz: number | null;
};
type EchoWorkshopOutputAnalysisOptions = Partial<EchoWorkshopOutputAnalysisConfig>;
type EchoWorkshopOutputAnalysisFrame = {
  source: 'native_post_dsp'; processingStage: 'native-meter-post-dsp'; volumeEffect: 'backend-dependent';
  status: 'ready' | 'pending' | 'paused' | 'unavailable' | 'stale'; reason: string | null;
  trackId: string | null; playbackGeneration: number | null; positionSeconds: number;
  timing: 'host-status-observation'; continuous: false;
  config?: EchoWorkshopOutputAnalysisConfig; sampleRate?: number; channelOrder?: string[];
  sourceSampleRate?:number;updates?:{waveform:boolean;spectrum:boolean};
  sequence?: number; nativeGeneration?: number; ageMs?: number; windowEndFrame?: number;
  waveform?: { values: number[][]; samples: number; unit: 'linear-amplitude' } | null;
  spectrum?: { values: number[][]; frequenciesHz: number[]; rawFft:boolean;layout:'raw-fft'|'linear-bands'|'log-bands';frequencyRangesHz:[number,number][];unit:'dBFS'|'linear-power'|'linear-amplitude'|'byte' } | null;
};
type EchoWorkshopOutputAnalysisLease = { subscriptionId: string; config: EchoWorkshopOutputAnalysisConfig; expiresAfterMs: 3000 };

interface EchoWorkshopOutputAnalysisCapabilities {
  source: string; delivery: string; maximumSubscriptions: number; maximumSubscriptionsPerClient: number;
  expiresAfterMs: number; maximumFrameAgeMs: number; maximumFrameBytes: number; nativeWindowSamples: number;
  capturedChannels: number; sampleRate: string; continuous: false; defaults: EchoWorkshopOutputAnalysisConfig;
  parameters: {fftSize: readonly number[]; window: readonly string[]; channels: readonly string[];
    waveformSamples: {min:number;max:number}; intervalMs: {min:number;max:number}; smoothing: {min:number;max:number;unit:string};
    sampleRate:readonly number[];minDb:{min:number;max:number};maxDb:{min:number;max:number};frequencyBands:{min:number;max:number};frequencyScale:readonly string[];aggregation:readonly string[];waveformIntervalMs:{min:number;max:number};spectrumIntervalMs:{min:number;max:number};
    format: readonly string[]; frequencyHz: {min:number;max:string;step:string}; maxFrequencyHzNull:string};
  resampling:{algorithm:string;edge:string;maximumSourceFrames:number;maximumResampledWindowSamples:number;quality:string};combinations:readonly string[];
  supportedBackends: string; memory: string;
}

type EchoWorkshopMeasurementConfig = {
  intervalMs:number; truePeak:boolean; clipping:boolean; peakHoldMs:number; peakDecayDbPerSecond:number;
  loudness:boolean; integrated:boolean; maxIntegratedSeconds:number; loudnessRange:boolean;
};
type EchoWorkshopMeasurementOptions = Partial<EchoWorkshopMeasurementConfig>;
type EchoWorkshopMeasurementFrame = {
  source:'native_post_dsp'; processingStage:'native-meter-post-dsp'; volumeEffect:'backend-dependent';
  status:'ready'|'pending'|'paused'|'unavailable'|'stale';reason:string|null;
  trackId:string|null;playbackGeneration:number|null;positionSeconds:number;timing:'host-status-observation';continuous:false;
  config?:EchoWorkshopMeasurementConfig;sampleRate?:number;channelOrder?:string[];ageMs?:number;nativeGeneration?:number;
  measurementRevision?:number;observedFrames?:number;peakWindowFrames?:number;truePeakOversampleFactor?:number;
  channels?:{samplePeakDbFS:number;rmsDbFS:number;crestFactorDb:number|null;peakHoldDbFS:number;truePeakDbTP:number|null;maximumTruePeakDbTP:number|null;
    sampleClipped:boolean|null;clippedSinceReset:boolean|null;clippedSamples:number|null;truePeakOver:boolean|null}[];
  loudness?:{momentaryLufs:number|null;shortTermLufs:number|null;momentaryReady:boolean;shortTermReady:boolean;
    peakToLoudnessDb:number|null;loudnessRangeLu:number|null;loudnessRangeStatus:'disabled'|'warming'|'below-gate'|'ready'|'limit-reached';
    integratedLufs:number|null;integratedStatus:'disabled'|'warming'|'below-gate'|'ready'|'limit-reached'}|null;
};
type EchoWorkshopMeasurementLease={subscriptionId:string;config:EchoWorkshopMeasurementConfig;expiresAfterMs:3000};

interface EchoWorkshopMeasurementCapabilities {
  source:string;delivery:string;maximumSubscriptions:number;maximumSubscriptionsPerClient:number;expiresAfterMs:number;maximumFrameAgeMs:number;maximumFrameBytes:number;
  capture:{channels:number;blockFrames:number;slots:number;overflow:string};defaults:EchoWorkshopMeasurementConfig;
  parameters:{intervalMs:{min:number;max:number};peakHoldMs:{min:number;max:number};peakDecayDbPerSecond:{min:number;max:number};maxIntegratedSeconds:{min:number;max:number}};
  truePeak:{algorithm:string;factor:string;unit:string;certified:boolean};clipping:{sampleThreshold:number;inclusive:boolean;truePeakThresholdDbTP:number;observesHardwareClipping:boolean};
  loudness:{algorithm:string;momentaryMs:number;shortTermMs:number;integratedBlockMs:number;integratedStepMs:number;absoluteGateLufs:number;relativeGateLu:number;maximumEnergyRecordsPerLease:number;certified:boolean};
  loudnessRange:{algorithm:string;unit:string;windowMs:number;stepMs:number;absoluteGateLufs:number;relativeGateLu:number;lowPercentile:number;highPercentile:number;percentileMethod:string;maximumEnergyRecordsPerLease:number;certified:boolean};
  dynamics:{crestFactor:{unit:string;window:string;definition:string};peakToLoudness:{unit:string;window:string;definition:string}};
  supportedFormats:string;
}

type EchoWorkshopFileAnalysisOptions={request:EchoWorkshopAudioAnalysisRequest;intervalMs?:number};
type EchoWorkshopFileAnalysisLease={subscriptionId:string;config:{intervalMs:number;request:EchoWorkshopAudioAnalysisRequest};expiresAfterMs:65000};
type EchoWorkshopFileAnalysisFrame=EchoWorkshopAudioAnalysisResult & {subscriptionId:string;sequence:number;playbackGeneration:number|null};
type EchoWorkshopFileMeasurements={
  algorithm:'ffmpeg-ebur128-astats';certified:false;observedSeconds:number;
  momentaryLufs:number|null;shortTermLufs:number|null;integratedLufs:number|null;loudnessRangeLu:number|null;
  loudnessStatus:'warming'|'below-gate'|'ready';
  channels:{samplePeakDbFS:number|null;rmsDbFS:number|null;truePeakDbTP:number|null;crestFactorDb:number|null;dynamicRangeDb:number|null}[];
};
type EchoWorkshopAnalysisAvailability={
  state:string;trackId:string|null;backend:string|null;codec:string|null;sampleRate:number|null;channels:number|null;
  file:{available:boolean;reason:string|null};output:{available:boolean;reason:string|null};
  measurements:{available:boolean;reason:string|null};formatSupport:'decode-on-request';
  resourceAvailable:boolean;timing:'host-observation-not-device-presentation';
};
