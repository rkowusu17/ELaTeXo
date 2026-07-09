// API response type matching the FastAPI backend
export interface OCRResponse {
  latex: string;
  plain_text: string;
  filename: string;
  equations_found: number;
  status: string;
  timestamp: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

/**
 * Upload a PDF file to the backend OCR pipeline.
 * Supports upload progress reporting via XHR.
 */
export function uploadPDF(
  file: File,
  onProgress?: (pct: number) => void
): Promise<OCRResponse> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 90));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as OCRResponse);
        } catch {
          reject(new Error("Invalid response from server"));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.detail || `Server error ${xhr.status}`));
        } catch {
          reject(new Error(`Server error ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error("Network error — is the backend running?"));
    xhr.ontimeout = () => reject(new Error("Request timed out"));
    xhr.timeout = 120_000;

    xhr.open("POST", `${API_BASE}/upload`);
    xhr.send(form);
  });
}

/**
 * Upload a single image (PNG/JPG/WEBP) for OCR.
 */
export function uploadImage(
  file: File,
  onProgress?: (pct: number) => void
): Promise<OCRResponse> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 90));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as OCRResponse);
        } catch {
          reject(new Error("Invalid response from server"));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.detail || `Server error ${xhr.status}`));
        } catch {
          reject(new Error(`Server error ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error("Network error — is the backend running?"));
    xhr.ontimeout = () => reject(new Error("Request timed out"));
    xhr.timeout = 120_000;

    xhr.open("POST", `${API_BASE}/upload_image`);
    xhr.send(form);
  });
}

/**
 * Check if the backend is available.
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}
