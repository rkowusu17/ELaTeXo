"""
local_client.py
───────────────────────────────────────────────────────────────────────────────
Call the FastAPI backend running on Colab from your local Windows machine.

Usage:
    python local_client.py --url https://xxxx.ngrok-free.app --pdf path/to/file.pdf
    python local_client.py --url https://xxxx.ngrok-free.app --health
"""

import argparse
import sys
import os
import requests


def health_check(base_url: str):
    try:
        r = requests.get(f"{base_url}/health", timeout=10)
        r.raise_for_status()
        print(f"✅ Server is up: {r.json()}")
    except requests.exceptions.ConnectionError:
        print(f"❌ Cannot reach {base_url}. Is the Colab notebook running?")
        sys.exit(1)


def upload_pdf(base_url: str, pdf_path: str, save_to: str = "outputs/output.tex"):
    if not os.path.isfile(pdf_path):
        print(f"❌ File not found: {pdf_path}")
        sys.exit(1)

    print(f"📤 Uploading: {pdf_path}")
    print(f"   → {base_url}/upload")

    with open(pdf_path, "rb") as f:
        try:
            response = requests.post(
                f"{base_url}/upload",
                files={"file": (os.path.basename(pdf_path), f, "application/pdf")},
                timeout=300,  # OCR can take a while
            )
        except requests.exceptions.ConnectionError:
            print(f"❌ Cannot reach {base_url}. Is the Colab notebook running?")
            sys.exit(1)

    if response.status_code != 200:
        print(f"❌ Server error {response.status_code}: {response.json().get('detail', response.text)}")
        sys.exit(1)

    body = response.json()
    print(f"\n✅ Done!")
    print(f"   File     : {body['filename']}")
    print(f"   Status   : {body['status']}")
    print(f"   Timestamp: {body['timestamp']}")

    # Save locally
    os.makedirs(os.path.dirname(save_to) or ".", exist_ok=True)
    with open(save_to, "w", encoding="utf-8") as out:
        out.write(body["latex"])
    print(f"   Saved to : {save_to}")

    # Print preview
    preview = "\n".join(body["latex"].splitlines()[:20])
    print(f"\n── LaTeX Preview (first 20 lines) ──────────────────────────\n{preview}\n{'─'*60}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="LaTeX OCR local client — connects to Colab backend")
    parser.add_argument("--url", required=True, help="ngrok public URL, e.g. https://xxxx.ngrok-free.app")
    parser.add_argument("--pdf", default=None, help="Path to the PDF file to process")
    parser.add_argument("--health", action="store_true", help="Only run a health check")
    parser.add_argument("--out", default="outputs/output.tex", help="Where to save the output .tex file")
    args = parser.parse_args()

    # Strip trailing slash
    base_url = args.url.rstrip("/")

    if args.health or args.pdf is None:
        health_check(base_url)

    if args.pdf:
        upload_pdf(base_url, args.pdf, args.out)
