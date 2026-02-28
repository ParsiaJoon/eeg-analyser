import { useState } from "react";
import { ResultsScreen } from "./components/ResultsScreen";
import { UploadScreen } from "./components/UploadScreen";
import { uploadEEGFile } from "./lib/eegApi";
import type { EEGAnalysisResult } from "./types/eeg";

export default function App() {
  const [showResults, setShowResults] = useState(false);
  const [analysisData, setAnalysisData] = useState<EEGAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAnalyze = async (file?: File) => {
    setUploadError(null);

    if (!file) {
      setAnalysisData(null);
      setShowResults(true);
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await uploadEEGFile(file);
      setAnalysisData(result);
      setShowResults(true);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "The upload could not be analyzed.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen w-full">
      {!showResults ? (
        <UploadScreen
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          uploadError={uploadError}
        />
      ) : (
        <ResultsScreen
          onBack={() => setShowResults(false)}
          analysisData={analysisData}
        />
      )}
    </div>
  );
}
