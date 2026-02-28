import { useState } from "react";
import { ArrowLeft, Download, Share2 } from "lucide-react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { EEGVisualization } from "./EEGVisualization";
import { AIAnalysis } from "./AIAnalysis";
import { ProgressionPrediction } from "./ProgressionPrediction";
import { PatientInfo } from "./PatientInfo";
import type { EEGAnalysisResult } from "../types/eeg";

interface ResultsScreenProps {
  onBack: () => void;
  analysisData: EEGAnalysisResult | null;
}

export function ResultsScreen({ onBack, analysisData }: ResultsScreenProps) {
  const [activeTab, setActiveTab] = useState("analysis");
  const analysisDate = new Date(analysisData?.analyzedAt ?? Date.now()).toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-md mx-auto p-4">
          <div className="flex items-center justify-between mb-3">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onBack}
              className="flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Share2 className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <h1 className="text-xl font-bold text-gray-900">Analysis Complete</h1>
          <p className="text-sm text-gray-600">
            {analysisData
              ? `${analysisData.fileName} - ${analysisDate}`
              : `John Doe - Parkinson's follow-up sample - ${analysisDate}`}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="analysis" className="text-xs">Analysis</TabsTrigger>
            <TabsTrigger value="prediction" className="text-xs">Prediction</TabsTrigger>
            <TabsTrigger value="eeg" className="text-xs">EEG Data</TabsTrigger>
            <TabsTrigger value="patient" className="text-xs">Patient</TabsTrigger>
          </TabsList>

          <TabsContent value="analysis">
            <AIAnalysis analysisData={analysisData} />
          </TabsContent>

          <TabsContent value="prediction">
            <ProgressionPrediction analysisData={analysisData} />
          </TabsContent>

          <TabsContent value="eeg">
            <EEGVisualization analysisData={analysisData} />
          </TabsContent>

          <TabsContent value="patient">
            <PatientInfo analysisData={analysisData} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
