# Hosting the Texo OCR Backend

A step-by-step path from your local FastAPI server to a public HTTPS URL you can
point the ELaTeXo frontend at. Written against this repo as it stands today —
CPU-only Texo model, Pix2Tex fallback, `/upload` + `/upload_image` + `/health`.

## Contents

1. [Prep the repo for deployment](#1-prep-the-repo-for-deployment)
2. [Containerize the backend](#2-containerize-the-backend)
3. [Test the image locally](#3-test-the-image-locally)
4. [Push to GitHub](#4-push-to-github)
5. [Deploy on Render](#5-deploy-on-render)
6. [Verify the live deployment](#6-verify-the-live-deployment)
7. [Lock down CORS](#7-lock-down-cors)
8. [Point the frontend at it](#8-point-the-frontend-at-it)
9. [Alternative hosts](#alternative-hosts)
10. [Gotchas specific to this backend](#gotchas-specific-to-this-backend)

---

## 1. Prep the repo for deployment

This repo has no commits yet and (until now) no root `.gitignore` — both are needed
before anything gets pushed anywhere. The root already has `.gitignore`,
`Dockerfile`, and `.dockerignore`. The gitignore excludes `.venv/`,
`frontend/node_modules/`, `frontend/.next/`, and generated files in `outputs/` —
none of those belong in version control.

One judgment call: `model/model.safetensors` is ~80 MB. That's under GitHub's
100 MB hard limit, so a plain `git add` works, but a cleaner long-term choice is
Git LFS.

```bash
# Only if you want the model weights on Git LFS instead of a raw blob
git lfs install
git lfs track "model/*.safetensors"
git add .gitattributes
```

Then the initial commit:

```bash
git add .
git commit -m "Initial commit: Texo OCR backend + frontend"
```

---

## 2. Containerize the backend

Docker is the path of least resistance here because almost every host (Render,
Railway, Fly.io, a bare VPS) can build and run a `Dockerfile` directly — you write
it once and it's portable across all of them. The one already added at the repo
root (`Dockerfile`):

```dockerfile
FROM python:3.12-slim

# System libraries needed by opencv-python / pillow at runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# CPU-only torch/torchvision first — the default PyPI wheels pull in
# multi-GB CUDA deps this project doesn't need (Texo runs on CPU by design)
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchvision

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/
COPY model/ ./model/

# Pre-warm Pix2Tex so its weights are baked into the image, not
# downloaded on the first fallback request in production
RUN python -c "from pix2tex.cli import LatexOCR; LatexOCR()"

ENV TEXO_MODEL_PATH=./model
ENV PORT=8000
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${PORT}/health')" || exit 1

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]
```

> **Why not `python -m backend.main`?**
> `backend/main.py`'s `__main__` block binds to `host="localhost"` — correct for
> your laptop, unreachable from outside a container. The Dockerfile calls
> `uvicorn` directly with `--host 0.0.0.0` instead. Local dev is untouched; keep
> using `python -m backend.main` for that.

---

## 3. Test the image locally

Build and run it exactly as a host would, before trusting any platform with it:

```bash
docker build -t texo-backend .
docker run --rm -p 8000:8000 texo-backend

# in another terminal
curl http://localhost:8000/health
python local_client.py --url http://localhost:8000 --pdf tests/fixtures/sample_math.pdf
```

First build will take a few minutes (torch + transformers + the Pix2Tex weight
download). Expect the image to land somewhere around 2–3 GB — that's normal for
a CPU PyTorch stack, not a sign something's wrong.

---

## 4. Push to GitHub

Most PaaS hosts deploy by watching a GitHub repo. Create an empty repo on GitHub,
then:

```bash
git remote add origin https://github.com/<you>/project-H-Texo.git
git branch -M main
git push -u origin main
```

---

## 5. Deploy on Render

Recommended for this project specifically: Render builds straight from a
`Dockerfile`, gives you free HTTPS on a stable subdomain, and its Starter plan
(1 GB RAM) is enough headroom for the CPU torch stack. Railway and Fly.io work
too — see the comparison below if you'd rather use one of those.

1. Sign in at [render.com](https://render.com) → **New** → **Web Service**.
2. Connect your GitHub account, pick the `project-H-Texo` repo.
3. Render auto-detects the root `Dockerfile`. Leave **Root Directory** blank
   (the Dockerfile already scopes to `backend/` and `model/`).
4. Instance type: at least **Starter** (1 GB RAM) — the free tier's 512 MB will
   OOM loading torch + two model checkpoints.
5. Health check path: `/health` (already matches the FastAPI route).
6. No environment variables are required to boot — `TEXO_MODEL_PATH` and `PORT`
   are already set in the Dockerfile. Render injects its own `PORT` at runtime,
   which the `CMD` picks up automatically.
7. Click **Create Web Service**. First deploy takes ~5–10 minutes (same image
   build as step 3).

---

## 6. Verify the live deployment

Render gives you a URL like `https://texo-backend.onrender.com`. Confirm it
end-to-end:

```bash
curl https://texo-backend.onrender.com/health
python local_client.py --url https://texo-backend.onrender.com --pdf tests/fixtures/sample_math.pdf
```

---

## 7. Lock down CORS

`backend/main.py` currently sets `allow_origins=["*"]` — fine while you're the
only caller, but once the frontend has a real deployed URL, scope it down:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend-domain.com", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## 8. Point the frontend at it

`frontend/lib/api.ts` already reads `NEXT_PUBLIC_API_URL` with a
`localhost:8000` fallback — nothing to change in code. Add an env file:

```bash
# frontend/.env.local
NEXT_PUBLIC_API_URL=https://texo-backend.onrender.com
```

Set the same variable in whatever hosts the frontend (Vercel → Project Settings
→ Environment Variables). `NEXT_PUBLIC_*` vars are inlined at build time, so
redeploy the frontend after changing it.

---

## Alternative hosts

| Host | Setup | Cost floor | Cold starts | Best for |
| --- | --- | --- | --- | --- |
| **Render** | Dockerfile, zero config | Free (sleeps) / $7 mo | ~30s on free tier | Simplest path, used above |
| Railway | Dockerfile, zero config | ~$5/mo usage-based | Minimal | No free sleep tier, fast iterate |
| Fly.io | `fly launch` CLI | Free allowance, then usage | Configurable | Multi-region, more control |
| VPS (Lightsail/DO) | Manual: Docker + Caddy for HTTPS | ~$5–6/mo flat | None | Full control, no cold starts |

The Dockerfile from step 2 works unchanged on Railway and Fly.io. For a raw VPS,
add [Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy) as a
reverse proxy in front of the container — it gets you free auto-renewing HTTPS
with a two-line Caddyfile.

---

## Gotchas specific to this backend

### Memory

Torch + transformers + two model checkpoints resident in memory land around
700 MB–1 GB at idle. Anything under 1 GB RAM risks an OOM kill mid-request,
especially the first request that triggers the Pix2Tex fallback. Size the
instance accordingly — this is why step 5 calls out Starter over the free tier.

### Large PDF uploads

`frontend/lib/api.ts` sets a 120s XHR timeout. A dense multi-page PDF with many
equations can plausibly exceed that on a modest CPU instance, since every
equation block runs Texo (and possibly the Pix2Tex fallback) sequentially. If
you see timeouts on real documents, raise `xhr.timeout` in
`uploadPDF`/`uploadImage` before assuming the backend is broken.

### Free-tier cold starts

Render's free tier spins the container down after 15 minutes idle; the next
request eats a ~30s cold start on top of the 5–15s model pre-warm from
`lifespan()`. The frontend's 120s timeout comfortably covers this, but the
first upload after idle time will feel slow — that's expected, not a bug.

### Outbound network access during build

The Pix2Tex pre-warm step in the Dockerfile needs internet access at *build*
time to fetch its pretrained weights. All four hosts above allow outbound
access during image builds by default — only a network-isolated CI runner
would be a problem here.

---

*Dockerfile, .dockerignore, and .gitignore referenced above are already
committed to the repo root.*
