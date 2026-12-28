type EchoWorkshopLiveAudioConfig = {
  intervalMs: number;
  waveformSamples: number;
  spectrum: boolean;
  levels: boolean;
};
type EchoWorkshopLiveAudioOptions = Partial<EchoWorkshopLiveAudioConfig>;
type EchoWorkshopLiveAudioFrame = {
  source: 'native_post_dsp';
  status: 'ready' | 'pending' | 'paused' | 'unavailable' | 'stale';
  reason: string | null;
  trackId: string | null;
  playbackGeneration: number | null;
  sequence: number;
  timelineRevision: number;
  config: EchoWorkshopLiveAudioConfig;
  receivedAtMs: number | null;
  readAtMs: number;
  ageMs: number | null;
  positionSeconds: number;
  timing: 'host-status-observation';
  processingStage: 'native-meter-post-dsp';
  volumeEffect: 'backend-dependent';
  waveform: { samples: number[]; sampleRate: number; channels: 1; unit: 'linear-amplitude'; continuous: false } | null;
  spectrum: { values: number[]; frequenciesHz: number[]; unit: 'native-shaped-unit'; layout: 'logarithmic-probes'; rawFft: false } | null;
  levels: { channels: { peakDb: number; rmsDb: number }[]; unit: 'dBFS'; floorDb: -60 } | null;
};
type EchoWorkshopLiveAudioLease = { subscriptionId: string; config: EchoWorkshopLiveAudioConfig; expiresAfterMs: 3000 };

interface EchoWorkshopLiveAudioSubscription extends EchoWorkshopLiveAudioLease {
  unsubscribe(): Promise<void>;
}
interface EchoWorkshopLiveAudioCapabilities {
  source: 'native_post_dsp'; snapshot: boolean; subscription: boolean;
  delivery: string; maximumSubscriptions: number; maximumSubscriptionsPerClient: number;
  expiresAfterMs: number; maximumFrameAgeMs: number; maximumFrameBytes: number;
  defaults: EchoWorkshopLiveAudioConfig;
  parameters: { intervalMs: { min: number; max: number; step: number }; waveformSamples: { min: number; max: number; step: number };
    spectrum: readonly boolean[]; levels: readonly boolean[] };
  waveform: { channels: string; continuous: boolean; reduction: string; sampleRate: string };
  spectrum: { points: number; layout: string; windowSamples: number; window: string; minFrequencyHz: number; maxFrequencyHz: string;
    unit: string; rawFft: boolean; configurableFft: boolean; configurableSmoothing: boolean };
  levels: { channelLimit: number; unit: string; floorDb: number; window: string; truePeak: boolean };
  supportedBackends: string; policy: string;
}
