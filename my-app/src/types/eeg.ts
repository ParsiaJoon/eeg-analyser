export type EEGPoint = {
  time: number;
  [channelKey: string]: number;
};

export interface EEGChannel {
  key: string;
  label: string;
}

export interface EEGSummary {
  durationSeconds: number;
  sampleRateHz: number;
  sampleCount: number;
  plottedSampleCount: number;
  channelCount: number;
  sourceFormat: string;
}

export interface EEGSignalQuality {
  artifactLevelPercent: number;
  signalToNoiseDb: number;
}

export interface EEGSecondaryFinding {
  label: string;
  valueText: string;
  tone: "green" | "blue" | "amber";
}

export interface EEGBandPower {
  band: string;
  label: string;
  sharePercent: number;
}

export interface EEGDerivedMetrics {
  dominantFrequencyHz: number;
  alphaPeakFrequencyHz: number;
  thetaBetaRatio: number;
  hemisphericAsymmetryPercent: number;
  betaPowerSharePercent: number;
}

export interface EEGDerivedAnalysis {
  primaryPattern: string;
  confidencePercent: number;
  summary: string;
  indicators: string[];
  secondaryFindings: EEGSecondaryFinding[];
  stageLabel: string;
  stageProgressPercent: number;
  stageDescription: string;
  bandPowers: EEGBandPower[];
  metrics: EEGDerivedMetrics;
}

export interface EEGAnalysisResult {
  fileName: string;
  analyzedAt: string;
  channels: EEGChannel[];
  points: EEGPoint[];
  summary: EEGSummary;
  signalQuality: EEGSignalQuality;
  analysis: EEGDerivedAnalysis;
}
