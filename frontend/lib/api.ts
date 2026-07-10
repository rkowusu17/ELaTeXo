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

// OCR requests run synchronously on the backend (upload -> process -> respond),
// so a large PDF or a cold model load can legitimately take minutes with zero
// XHR activity in between. A flat xhr.timeout can't tell "slow" apart from
// "dead", so instead we track liveness via periodic /health heartbeats: as
// long as the backend answers, it's presumably still queued/working on the
// request, and we keep resetting an idle timer instead of failing it.
const IDLE_TIMEOUT_MS = 45_000; // no upload progress AND no successful heartbeat in this window -> assume dead
const HEARTBEAT_INTERVAL_MS = 15_000; // how often to ping /health while waiting
const HARD_CEILING_MS = 10 * 60_000; // absolute safety net regardless of heartbeats

/**
 * Upload a file to an OCR endpoint. Shared by uploadPDF/uploadImage.
 * Supports upload progress reporting via XHR, and stays alive through long
 * server-side processing as long as /health heartbeats keep succeeding.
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
    let settled = false;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let heartbeatId: ReturnType<typeof setInterval> | undefined;
    let ceilingTimer: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      if (idleTimer) clearTimeout(idleTimer);
      if (heartbeatId) clearInterval(heartbeatId);
      if (ceilingTimer) clearTimeout(ceilingTimer);
    };

    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      fn();
    };

    const resetIdleTimer = () => {
      if (settled) return;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        settle(() => {
          xhr.abort();
          reject(new Error("Backend stopped responding — request timed out"));
        });
      }, IDLE_TIMEOUT_MS);
    };

    xhr.upload.onprogress = (e) => {
      resetIdleTimer();
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 90));
      }
    };

    xhr.onload = () => {
      settle(() => {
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
      });
    };

    xhr.onerror = () => settle(() => reject(new Error("Network error — is the backend running?")));

    xhr.open("POST", url);
    xhr.send(form);

    resetIdleTimer();

    // While the request is in flight (including the long server-side OCR
    // phase, which produces no XHR events at all), periodically confirm the
    // backend is still alive. Each successful ping resets the idle timer so
    // a queued/working backend never trips a false timeout.
    heartbeatId = setInterval(() => {
      checkHealth().then((alive) => {
        if (alive) resetIdleTimer();
      });
    }, HEARTBEAT_INTERVAL_MS);

    // Absolute ceiling so a request can't hang forever even if heartbeats
    // keep succeeding (e.g. backend alive but stuck processing this file).
    ceilingTimer = setTimeout(() => {
      settle(() => {
        xhr.abort();
        reject(new Error("Request exceeded the maximum allowed processing time"));
      });
    }, HARD_CEILING_MS);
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
