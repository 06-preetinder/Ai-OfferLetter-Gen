# Multi-stage build: build the React frontend, then serve it from a lean Python backend.

# ---- Stage 1: build the frontend ----
FROM node:20-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: Python backend ----
FROM python:3.11-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libffi-dev libxml2-dev \
    && rm -rf /var/lib/apt/lists/*

# Dependencies copied and installed BEFORE the rest of the code, so Docker only
# re-runs this (slow) layer when requirements.txt actually changes, not on every
# code edit. This is the single biggest lever for fast redeploys.
COPY requirements.txt .

# torch defaults to pulling CUDA/GPU wheels even on a CPU-only host like Render's
# free tier — that alone can add 1-2GB for nothing. Installing the CPU-only build
# from PyTorch's own index first, then the rest of requirements.txt, keeps the
# image small and the build fast.
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch==2.4.1 --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirements.txt

# Pre-download the embedding model at BUILD time, not on first request. Without
# this, the free tier's cold start (spins down after inactivity) means the first
# visitor after a gap waits on a HuggingFace download on top of everything else.
# Baked into the image here, it's instant at runtime.
ENV HF_HOME=/app/hf_cache
RUN python -c "from langchain_huggingface import HuggingFaceEmbeddings; HuggingFaceEmbeddings(model_name='all-MiniLM-L6-v2')"

# Code changes land last — this layer rebuilds on every push, but it's fast
# since the heavy dependency layer above is cached.
COPY backend/ ./backend/
COPY --from=frontend-build /app/frontend/build ./frontend/build

ENV PYTHONPATH=. \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/app/hf_cache

EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
