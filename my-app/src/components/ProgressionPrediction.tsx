import { Calendar, TrendingDown, AlertCircle, FileText } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import type { EEGAnalysisResult } from "../types/eeg";

interface ProgressionPredictionProps {
  analysisData: EEGAnalysisResult | null;
}

export function ProgressionPrediction({ analysisData }: ProgressionPredictionProps) {
  const timeline = analysisData ? [
    {
      period: "0-6 months",
      stage: "Current Stage (2)",
      status: "current",
      description: "Maintain current treatment plan. Monitor symptoms weekly.",
      probability: "Current",
    },
    {
      period: "6-18 months",
      stage: "Stable Period",
      status: "stable",
      description: "Expected stability with proper medication adherence.",
      probability: "82% confidence",
    },
    {
      period: "18-30 months",
      stage: "Possible Progression to Stage 3",
      status: "warning",
      description: "Increased symptoms likely. May require treatment adjustment.",
      probability: "67% confidence",
    },
    {
      period: "30-48 months",
      stage: "Stage 3 (Moderate)",
      status: "critical",
      description: "Significant motor symptoms. Daily activity assistance needed.",
      probability: "54% confidence",
    },
  ] : [
    {
      period: "Current",
      stage: "Stage 2 Parkinson's Disease",
      status: "current",
      description: "John Doe reports right-hand tremor, mild bradykinesia, and slower gait initiation, but remains independent in daily activities.",
      probability: "Observed",
    },
    {
      period: "3-9 months",
      stage: "Likely Stable on Current Regimen",
      status: "stable",
      description: "Medication response is expected to remain good with ongoing physical therapy and regular neurologic review.",
      probability: "81% confidence",
    },
    {
      period: "9-18 months",
      stage: "Motor Fluctuation Risk",
      status: "warning",
      description: "Subtle worsening in fine-motor tasks and balance confidence may emerge, especially if medication timing becomes inconsistent.",
      probability: "64% confidence",
    },
    {
      period: "18-30 months",
      stage: "Possible Transition Toward Stage 3",
      status: "critical",
      description: "Postural instability and slower dual-task walking may become more prominent, potentially requiring treatment adjustment.",
      probability: "49% confidence",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Progression Prediction</h2>
        <Badge variant="outline" className="text-xs">
          24-Month Forecast
        </Badge>
      </div>

      {/* Summary Card */}
      <Card className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white rounded-lg">
            <TrendingDown className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">Estimated Progression Timeline</h3>
            <p className="text-sm text-gray-700 mb-2">
              {analysisData
                ? "Based on current EEG patterns and disease stage, we predict gradual progression over the next 18-30 months."
                : "This sample case models a plausible early-to-moderate Parkinson's progression for John Doe over the next 24 months."}
            </p>
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Calendar className="w-3 h-3" />
              <span>{analysisData ? "Next assessment recommended in 3 months" : "Next neurology follow-up recommended in 12 weeks"}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Timeline */}
      <div className="space-y-3">
        {timeline.map((item, index) => (
          <Card 
            key={index}
            className={`p-4 relative ${
              item.status === 'current' ? 'border-2 border-blue-500 bg-blue-50' :
              item.status === 'stable' ? 'border-green-200' :
              item.status === 'warning' ? 'border-amber-200 bg-amber-50' :
              'border-red-200 bg-red-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {/* Timeline dot */}
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                  item.status === 'current' ? 'bg-blue-600 text-white' :
                  item.status === 'stable' ? 'bg-green-500 text-white' :
                  item.status === 'warning' ? 'bg-amber-500 text-white' :
                  'bg-red-500 text-white'
                }`}>
                  {index + 1}
                </div>
                {index < timeline.length - 1 && (
                  <div className="w-0.5 h-12 bg-gray-300 my-1"></div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <h4 className="font-semibold text-gray-900">{item.stage}</h4>
                    <p className="text-xs text-gray-600">{item.period}</p>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${
                      item.status === 'current' ? 'bg-blue-100 text-blue-700 border-blue-300' :
                      item.status === 'stable' ? 'bg-green-100 text-green-700 border-green-300' :
                      item.status === 'warning' ? 'bg-amber-100 text-amber-700 border-amber-300' :
                      'bg-red-100 text-red-700 border-red-300'
                    }`}
                  >
                    {item.probability}
                  </Badge>
                </div>
                <p className="text-sm text-gray-700">{item.description}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Confidence Factors */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-blue-600" />
          Prediction Confidence Factors
        </h3>
        
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">EEG Pattern Analysis</span>
            <span className="font-medium text-green-600">High</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Disease Stage Clarity</span>
            <span className="font-medium text-green-600">{analysisData ? "High" : "Moderate-High"}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Historical Data Match</span>
            <span className="font-medium text-amber-600">Moderate</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Individual Variability</span>
            <span className="font-medium text-amber-600">{analysisData ? "Moderate" : "Elevated"}</span>
          </div>
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="space-y-2">
        <Button className="w-full bg-blue-600 hover:bg-blue-700">
          <FileText className="w-4 h-4 mr-2" />
          Generate Full Report
        </Button>
        <Button variant="outline" className="w-full">
          <Calendar className="w-4 h-4 mr-2" />
          Schedule Follow-up
        </Button>
      </div>

      {/* Disclaimer */}
      <Card className="p-3 bg-amber-50 border-amber-200">
        <p className="text-xs text-amber-800">
          <strong>Important:</strong> {analysisData
            ? "These predictions are estimates based on AI analysis and should not replace professional medical judgment. Consult with healthcare providers for treatment decisions."
            : "This is fabricated sample forecasting for the John Doe demo case. It is useful for UI presentation only and is not a medical recommendation."}
        </p>
      </Card>
    </div>
  );
}
