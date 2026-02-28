import type { EEGAnalysisResult } from "../types/eeg";

export async function uploadEEGFile(file: File): Promise<EEGAnalysisResult> {
  const formData = new FormData();
  formData.append("file", file);

  let response: Response;
  try {
    response = await fetch("/api/analyze-upload", {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error("The upload API is unreachable. Start the Python backend and try again.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.detail ?? "Upload failed.");
  }

  return payload as EEGAnalysisResult;
}
