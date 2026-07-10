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

// OCR requests run synchronously on a single backend worker (upload ->
// process -> respond), so a large PDF or a cold model load can legitimately
// take minutes with zero XHR activity in between, and the worker can't
// answer separate /health pings while it's busy processing. So: one flat,
// generous timeout for the whole request instead of any liveness probing.
const UPLOAD_TIMEOUT_MS = 5 * 60_000; // 5 minutes

/**
 * Upload a file to an OCR endpoint. Shared by uploadPDF/uploadImage.
 * Supports upload progress reporting via XHR.
 */
function uploadFile(
  url: string,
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
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    xhr.open("POST", url);
    xhr.send(form);
  });
}

/**
 * Upload a PDF file to the backend OCR pipeline.
 */
export function uploadPDF(
  file: File,
  onProgress?: (pct: number) => void
): Promise<OCRResponse> {
  return uploadFile(`${API_BASE}/upload`, file, onProgress);
}

/**
 * Upload a single image (PNG/JPG/WEBP) for OCR.
 */
export function uploadImage(
  file: File,
  onProgress?: (pct: number) => void
): Promise<OCRResponse> {
  return uploadFile(`${API_BASE}/upload_image`, file, onProgress);
}
