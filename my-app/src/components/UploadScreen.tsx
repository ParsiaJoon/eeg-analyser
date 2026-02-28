import { useState, type ChangeEvent, type DragEvent } from "react";
import { Upload, Activity, FileUp, LoaderCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

interface UploadScreenProps {
  onAnalyze: (file?: File) => Promise<void> | void;
  isAnalyzing: boolean;
  uploadError: string | null;
}

export function UploadScreen({
  onAnalyze,
  isAnalyzing,
  uploadError,
}: UploadScreenProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleAnalyzeClick = async () => {
    await onAnalyze(selectedFile ?? undefined);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4">
      <div className="max-w-md mx-auto pt-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
            <Activity className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">NeuroPredict AI</h1>
          <p className="text-gray-600">EEG Analysis & Disease Progression Prediction</p>
        </div>

        {/* Demo Notice */}
        <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
          <p className="text-sm text-amber-800">
            <strong>Demo Prototype</strong> - This is a demonstration for ideathon purposes only. Not for clinical use.
          </p>
        </Card>

        {/* Upload Card */}
        <Card className="p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Upload EEG Data</h2>

          <label
            htmlFor="eeg-upload"
            className={`block border-2 border-dashed rounded-lg p-8 text-center mb-4 transition-colors cursor-pointer ${
              isDragging
                ? "border-blue-500 bg-blue-50"
                : "border-gray-300 hover:border-blue-400"
            }`}
            onDragEnter={() => setIsDragging(true)}
            onDragLeave={() => setIsDragging(false)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          >
            <input
              id="eeg-upload"
              type="file"
              accept=".edf,.bdf,.csv,.tsv,text/csv,text/tab-separated-values"
              className="sr-only"
              onChange={handleFileSelection}
            />
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-gray-600 mb-1">Click to upload or drag and drop</p>
            <p className="text-xs text-gray-400">EDF, BDF, CSV, or TSV files</p>
          </label>

          {selectedFile ? (
            <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 mb-4 text-sm text-blue-900">
              <FileUp className="w-4 h-4" />
              <span className="truncate">{selectedFile.name}</span>
            </div>
          ) : null}

          {uploadError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 mb-4 text-sm text-red-700">
              {uploadError}
            </div>
          ) : null}

          <Button
            onClick={handleAnalyzeClick}
            className="w-full bg-blue-600 hover:bg-blue-700"
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <LoaderCircle className="w-4 h-4 animate-spin" />
                Uploading EEG Data
              </>
            ) : selectedFile ? (
              "Analyze Uploaded EEG"
            ) : (
              "Analyze Sample EEG"
            )}
          </Button>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">98.5%</div>
            <div className="text-xs text-gray-600">Model Accuracy</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">10k+</div>
            <div className="text-xs text-gray-600">Analyses Run</div>
          </Card>
        </div>

        {/* Features */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
            <div>
              <p className="text-sm font-medium text-gray-900">AI-Powered Analysis</p>
              <p className="text-xs text-gray-600">Deep learning models trained on thousands of EEG recordings</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
            <div>
              <p className="text-sm font-medium text-gray-900">Progression Prediction</p>
              <p className="text-xs text-gray-600">Estimate disease progression timeline with confidence intervals</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
            <div>
              <p className="text-sm font-medium text-gray-900">Multi-Disease Detection</p>
              <p className="text-xs text-gray-600">Analyze patterns for Parkinson's and Alzheimer's disease</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
