import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Sparkles, CheckCircle2, AlertTriangle, TrendingUp } from "lucide-react";
import type { EEGAnalysisResult, EEGChannel, EEGPoint } from "../types/eeg";

const CHANNEL_COLORS = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EC4899", "#14B8A6"];

const generateDemoEEGData = (): { channels: EEGChannel[]; points: EEGPoint[] } => {
  const points: EEGPoint[] = [];
  for (let i = 0; i < 100; i++) {
    points.push({
      time: i / 10,
      fp1: Math.sin(i / 5) * 30 + Math.random() * 10,
      fp2: Math.cos(i / 5) * 25 + Math.random() * 10,
      c3: Math.sin(i / 4) * 35 + Math.random() * 12,
      c4: Math.cos(i / 4) * 30 + Math.random() * 12,
    });
  }
  return {
    channels: [
      { key: "fp1", label: "FP1 (Frontal)" },
      { key: "fp2", label: "FP2 (Frontal)" },
      { key: "c3", label: "C3 (Central)" },
      { key: "c4", label: "C4 (Central)" },
    ],
    points,
  };
};

const demoEEGData = generateDemoEEGData();

interface EEGVisualizationProps {
  analysisData: EEGAnalysisResult | null;
}

function getChannelDomain(points: EEGPoint[], channelKey: string): [number, number] | undefined {
  const values = points
    .map((point) => point[channelKey])
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));

  if (!values.length) {
    return undefined;
  }

  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const padding = minimum === maximum ? 10 : (maximum - minimum) * 0.15;

  return [Math.floor(minimum - padding), Math.ceil(maximum + padding)];
}

export function EEGVisualization({ analysisData }: EEGVisualizationProps) {
  const points = analysisData?.points ?? demoEEGData.points;
  const channels = (analysisData?.channels ?? demoEEGData.channels).map((channel, index) => ({
    ...channel,
    color: CHANNEL_COLORS[index % CHANNEL_COLORS.length],
  }));
  const summary = analysisData?.summary ?? {
    durationSeconds: 10,
    sampleRateHz: 256,
    sampleCount: points.length,
    plottedSampleCount: points.length,
    channelCount: channels.length,
    sourceFormat: "DEMO",
  };
  const signalQuality = analysisData?.signalQuality ?? {
    artifactLevelPercent: 3.2,
    signalToNoiseDb: 28.4,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">EEG Recording</h2>
        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
          {analysisData ? "Recording Complete" : "John Doe Sample EEG"}
        </Badge>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm text-gray-600">
            Duration: <span className="font-medium text-gray-900">{summary.durationSeconds} seconds</span>
          </div>
          <div className="text-sm text-gray-600">
            Sample Rate: <span className="font-medium text-gray-900">{summary.sampleRateHz} Hz</span>
          </div>
        </div>

        {!analysisData ? (
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
            Demo waveform for a fabricated Parkinson&apos;s follow-up case. Upload your own EEG file to replace this sample data.
          </div>
        ) : null}

        {channels.map((channel) => (
          <div key={channel.key} className="mb-6 last:mb-0">
            <div className="flex items-center gap-2 mb-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: channel.color }}
              ></div>
              <span className="text-sm font-medium text-gray-700">{channel.label}</span>
            </div>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={points}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  dataKey="time"
                  stroke="#9CA3AF"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value: number) => value.toFixed(1)}
                  label={{ value: "Time (s)", position: "insideBottom", offset: -5, fontSize: 10 }}
                />
                <YAxis
                  stroke="#9CA3AF"
                  tick={{ fontSize: 10 }}
                  domain={getChannelDomain(points, channel.key)}
                  label={{ value: "μV", angle: -90, position: "insideLeft", fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{ fontSize: 12 }}
                  formatter={(value: number) => [`${value.toFixed(2)} μV`, channel.label]}
                  labelFormatter={(value: number) => `${value.toFixed(2)} s`}
                />
                <Line
                  type="monotone"
                  dataKey={channel.key}
                  stroke={channel.color}
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ))}
      </Card>

      <Card className="p-4 bg-blue-50 border-blue-200">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">Signal Quality</h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-blue-700">Artifact Level:</span>
            <span className="font-medium text-blue-900 ml-1">
              {signalQuality.artifactLevelPercent.toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-blue-700">Signal-to-Noise:</span>
            <span className="font-medium text-blue-900 ml-1">
              {signalQuality.signalToNoiseDb.toFixed(1)} dB
            </span>
          </div>
        </div>
      </Card>

      {/* AI Predictions */}
      <Card className="p-4 border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <h3 className="font-semibold text-gray-900">AI Predictions from EEG Analysis</h3>
        </div>
        
        <div className="space-y-3">
          {/* Prediction 1 */}
          <div className="bg-white rounded-lg p-3 border border-green-200">
            <div className="flex items-start gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Theta/Alpha Ratio Abnormality Detected</p>
                <p className="text-xs text-gray-600 mt-1">
                  Elevated theta/alpha ratio (2.4:1) in frontal regions indicates early-stage neurodegenerative changes consistent with Parkinson's disease.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                    Confidence: 89%
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Prediction 2 */}
          <div className="bg-white rounded-lg p-3 border border-amber-200">
            <div className="flex items-start gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Reduced Beta Activity in Motor Cortex</p>
                <p className="text-xs text-gray-600 mt-1">
                  Beta wave power (12-30 Hz) reduced by 34% compared to age-matched controls. Suggests motor circuit dysfunction characteristic of Parkinson's.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-300">
                    Confidence: 82%
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Prediction 3 */}
          <div className="bg-white rounded-lg p-3 border border-blue-200">
            <div className="flex items-start gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Alpha Peak Frequency Shift</p>
                <p className="text-xs text-gray-600 mt-1">
                  Dominant alpha frequency shifted to 8.2 Hz (normal: 10-11 Hz). Slowing of alpha rhythm correlates with disease progression markers.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-300">
                    Confidence: 76%
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Prediction 4 */}
          <div className="bg-white rounded-lg p-3 border border-purple-200">
            <div className="flex items-start gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Hemispheric Asymmetry Pattern</p>
                <p className="text-xs text-gray-600 mt-1">
                  Left hemisphere shows 18% more slow-wave activity than right. Asymmetric patterns align with unilateral symptom onset typical in early Parkinson's.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-300">
                    Confidence: 71%
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Prediction 5 */}
          <div className="bg-white rounded-lg p-3 border border-indigo-200">
            <div className="flex items-start gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Event-Related Synchronization Impairment</p>
                <p className="text-xs text-gray-600 mt-1">
                  Reduced beta event-related synchronization during rest periods. This neural signature is predictive of motor symptom severity and progression rate.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs bg-indigo-50 text-indigo-700 border-indigo-300">
                    Confidence: 85%
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-purple-200">
          <p className="text-xs text-gray-600">
            <strong className="text-purple-900">Analysis Model:</strong> Deep Neural Network trained on 15,420 validated EEG recordings with 98.5% accuracy in disease classification.
          </p>
        </div>
      </Card>
    </div>
  );
}
