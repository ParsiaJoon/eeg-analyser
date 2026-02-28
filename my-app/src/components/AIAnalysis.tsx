import { Activity, Brain, Gauge, Waves } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import type { EEGAnalysisResult, EEGDerivedAnalysis, EEGSecondaryFinding } from "../types/eeg";

const demoAnalysis: EEGDerivedAnalysis = {
  primaryPattern: "Parkinsonian slowing pattern",
  confidencePercent: 84.7,
  summary:
    "Sample analysis for John Doe shows frontal slowing, reduced beta contribution, and mild left-right asymmetry consistent with an early-to-moderate Parkinsonian resting EEG profile.",
  indicators: [
    "Theta/beta ratio is elevated, suggesting greater slow-wave weight in frontal channels.",
    "Alpha peak is shifted below a typical resting adult rhythm.",
    "Beta power share is reduced, which can align with motor-circuit dysfunction.",
    "Paired hemispheric channels show mild asymmetry in alpha and beta content.",
  ],
  secondaryFindings: [
    { label: "Theta/Beta Ratio", valueText: "1.94", tone: "amber" },
    { label: "Alpha Peak", valueText: "8.70 Hz", tone: "amber" },
    { label: "Beta Power Share", valueText: "12.8%", tone: "blue" },
    { label: "Hemispheric Asymmetry", valueText: "11.2%", tone: "blue" },
  ],
  stageLabel: "Moderate deviation",
  stageProgressPercent: 63,
  stageDescription:
    "The sample EEG shows enough slowing and asymmetry to justify closer follow-up, but it still looks consistent with a manageable ambulatory case rather than severe instability.",
  bandPowers: [
    { band: "delta", label: "Delta", sharePercent: 19.2 },
    { band: "theta", label: "Theta", sharePercent: 24.8 },
    { band: "alpha", label: "Alpha", sharePercent: 23.1 },
    { band: "beta", label: "Beta", sharePercent: 12.8 },
    { band: "gamma", label: "Gamma", sharePercent: 20.1 },
  ],
  metrics: {
    dominantFrequencyHz: 8.9,
    alphaPeakFrequencyHz: 8.7,
    thetaBetaRatio: 1.94,
    hemisphericAsymmetryPercent: 11.2,
    betaPowerSharePercent: 12.8,
  },
};

interface AIAnalysisProps {
  analysisData: EEGAnalysisResult | null;
}

function toneClasses(tone: EEGSecondaryFinding["tone"]) {
  if (tone === "amber") {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (tone === "blue") {
    return "bg-blue-50 text-blue-800 border-blue-200";
  }
  return "bg-green-50 text-green-800 border-green-200";
}

export function AIAnalysis({ analysisData }: AIAnalysisProps) {
  const analysis = analysisData?.analysis ?? demoAnalysis;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">AI Analysis Results</h2>

      <Card className="p-4 border-2 border-blue-200">
        <div className="flex items-start gap-3 mb-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Brain className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">Primary Signal Pattern</h3>
            <Badge className="bg-blue-600">{analysis.primaryPattern}</Badge>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Model Confidence</span>
              <span className="font-medium text-gray-900">{analysis.confidencePercent}%</span>
            </div>
            <Progress value={analysis.confidencePercent} className="h-2" />
          </div>

          <p className="text-sm text-gray-700">{analysis.summary}</p>

          <div className="bg-gray-50 rounded p-3 text-xs space-y-1">
            <p className="text-gray-700">
              <span className="font-medium">Key Indicators:</span>
            </p>
            <ul className="ml-4 space-y-1 text-gray-600">
              {analysis.indicators.map((indicator) => (
                <li key={indicator}>• {indicator}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Derived Signal Findings</h3>

        <div className="space-y-3">
          {analysis.secondaryFindings.map((finding) => (
            <div
              key={finding.label}
              className={`flex items-center justify-between p-3 rounded border ${toneClasses(finding.tone)}`}
            >
              <span className="text-sm font-medium">{finding.label}</span>
              <span className="text-sm">{finding.valueText}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Signal Deviation Assessment</h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Current Status</span>
            <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-300">
              {analysis.stageLabel}
            </Badge>
          </div>

          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Balanced</span>
              <span>Review</span>
              <span>Pronounced</span>
            </div>
            <Progress value={analysis.stageProgressPercent} className="h-2" />
          </div>

          <div className="text-xs text-gray-600 bg-gray-50 rounded p-3">
            {analysis.stageDescription}
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Waves className="w-4 h-4 text-blue-600" />
          <h3 className="font-semibold text-gray-900">Spectral Breakdown</h3>
        </div>
        <div className="space-y-3">
          {analysis.bandPowers.map((band) => (
            <div key={band.band}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">{band.label}</span>
                <span className="font-medium text-gray-900">{band.sharePercent}%</span>
              </div>
              <Progress value={band.sharePercent} className="h-2" />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-3 bg-gray-50">
        <div className="flex items-start gap-3 text-xs text-gray-600">
          <div className="p-2 bg-white rounded-lg">
            <Gauge className="w-4 h-4 text-blue-600" />
          </div>
          <div className="space-y-1">
            <p><strong>Dominant Frequency:</strong> {analysis.metrics.dominantFrequencyHz} Hz</p>
            <p><strong>Alpha Peak:</strong> {analysis.metrics.alphaPeakFrequencyHz} Hz</p>
            <p><strong>Theta/Beta Ratio:</strong> {analysis.metrics.thetaBetaRatio}</p>
            <p><strong>Hemispheric Asymmetry:</strong> {analysis.metrics.hemisphericAsymmetryPercent}%</p>
            <p className="pt-1 text-[11px]">
              Heuristic feature extraction from the uploaded EEG. This is a signal summary, not a clinical diagnosis.
            </p>
          </div>
        </div>
      </Card>

      {!analysisData ? (
        <Card className="p-3 bg-blue-50 border-blue-200">
          <div className="flex items-center gap-2 text-xs text-blue-800">
            <Activity className="w-4 h-4" />
            Showing the built-in John Doe sample case until you upload a TSV, CSV, EDF, or BDF recording.
          </div>
        </Card>
      ) : null}
    </div>
  );
}
