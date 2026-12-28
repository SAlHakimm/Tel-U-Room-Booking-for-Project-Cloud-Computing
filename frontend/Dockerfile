# ==========================================================
# TelU Room Booking - Frontend Dockerfile (React + Vite + Nginx)
# Twelve-Factor App: Dependencies (package.json) & Config (env)
# ==========================================================

# Stage 1: Install third-party dependencies & build static bundle
FROM node:20-alpine AS builder

WORKDIR /app

# Install third-party JS dependencies explicitly from package.json & lockfile
COPY package.json package-lock.json ./
RUN npm ci

# Copy frontend source code
COPY . .

# Build-time configuration (injected via build args / env)
ARG VITE_APP_NAME="TelU Room Booking"
ARG VITE_APP_ENV="production"
ARG VITE_API_BASE_URL="http://localhost:8000"
ARG VITE_DEBUG="false"

ENV VITE_APP_NAME=$VITE_APP_NAME \
    VITE_APP_ENV=$VITE_APP_ENV \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_DEBUG=$VITE_DEBUG

RUN npm run build

# Stage 2: Serve production build with Nginx
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
