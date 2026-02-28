import { User, Calendar, Activity, FileText } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import type { EEGAnalysisResult } from "../types/eeg";

interface PatientInfoProps {
  analysisData: EEGAnalysisResult | null;
}

export function PatientInfo({ analysisData }: PatientInfoProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Patient Information</h2>

      <Card className="p-4">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">
              {analysisData ? "Uploaded EEG Case" : "John Doe (Sample Patient)"}
            </h3>
            <p className="text-sm text-gray-600">
              {analysisData ? `Source: ${analysisData.fileName}` : "ID: PT-2026-1842"}
            </p>
          </div>
          <Badge className={analysisData ? "bg-blue-600" : "bg-green-600"}>
            {analysisData ? "Uploaded" : "Active"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-600 text-xs mb-1">Age</p>
            <p className="font-medium text-gray-900">{analysisData ? "Not provided" : "67 years"}</p>
          </div>
          <div>
            <p className="text-gray-600 text-xs mb-1">Gender</p>
            <p className="font-medium text-gray-900">{analysisData ? "Not provided" : "Male"}</p>
          </div>
          <div>
            <p className="text-gray-600 text-xs mb-1">{analysisData ? "Recording Type" : "Diagnosis Date"}</p>
            <p className="font-medium text-gray-900">
              {analysisData ? analysisData.summary.sourceFormat : "Sep 14, 2022"}
            </p>
          </div>
          <div>
            <p className="text-gray-600 text-xs mb-1">{analysisData ? "Channels" : "Time Since Dx"}</p>
            <p className="font-medium text-gray-900">
              {analysisData ? `${analysisData.summary.channelCount} channels` : "3 years, 5 months"}
            </p>
          </div>
          <div>
            <p className="text-gray-600 text-xs mb-1">Primary Diagnosis</p>
            <p className="font-medium text-gray-900">
              {analysisData ? "Derived from uploaded signal" : "Idiopathic Parkinson's disease"}
            </p>
          </div>
          <div>
            <p className="text-gray-600 text-xs mb-1">Current Stage</p>
            <p className="font-medium text-gray-900">
              {analysisData ? analysisData.analysis.stageLabel : "Hoehn and Yahr Stage 2"}
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4 text-blue-600" />
          Current Medications
        </h3>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
            <span className="text-gray-900">Levodopa/Carbidopa</span>
            <span className="text-gray-600">25/100mg, 1 tab TID</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
            <span className="text-gray-900">Rasagiline</span>
            <span className="text-gray-600">1mg each morning</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
            <span className="text-gray-900">Physical therapy</span>
            <span className="text-gray-600">2 sessions weekly</span>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-600" />
          Previous Assessments
        </h3>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 bg-blue-50 rounded text-sm border border-blue-200">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span className="text-gray-900">Feb 28, 2026</span>
            </div>
            <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700">
              {analysisData ? "Current Upload" : "Current"}
            </Badge>
          </div>
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-gray-600" />
              <span className="text-gray-900">Nov 18, 2025</span>
            </div>
            <span className="text-xs text-gray-600">Mild bilateral symptoms</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-gray-600" />
              <span className="text-gray-900">Jul 09, 2025</span>
            </div>
            <span className="text-xs text-gray-600">Medication adjustment</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-gray-600" />
              <span className="text-gray-900">Mar 03, 2025</span>
            </div>
            <span className="text-xs text-gray-600">Baseline EEG follow-up</span>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Clinical Notes</h3>
        <p className="text-sm text-gray-700 leading-relaxed">
          {analysisData
            ? "Metadata was not supplied with the upload, so this view is showing only file-derived information and a generic placeholder profile."
            : "John Doe has a 3-year history of idiopathic Parkinson's disease with resting tremor more pronounced on the right, mild bradykinesia, and subtle gait slowing. He remains independent, exercises regularly, and reports good symptom control between medication doses with occasional early-morning stiffness."}
        </p>
      </Card>
    </div>
  );
}
