# ==========================================================
# TelU Room Booking - Backend Dockerfile (FastAPI / Python)
# Twelve-Factor App: Dependencies (isolated) & Config (env)
# ==========================================================
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_HOST=0.0.0.0 \
    APP_PORT=8000

WORKDIR /app

# Install third-party Python dependencies explicitly from requirements.txt
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy backend source code
COPY app ./app
COPY .env.example ./.env.example

EXPOSE 8000

# Run FastAPI via Uvicorn using environment configuration
CMD ["sh", "-c", "uvicorn app.main:app --host ${APP_HOST:-0.0.0.0} --port ${APP_PORT:-8000}"]
