#!/usr/bin/env bash
# =============================================================================
#  user-data.sh - dijalankan otomatis saat EC2 pertama kali boot
#  Memasang dan menjalankan TelU Room Booking pada Amazon Linux 2023.
#  Tempel isi berkas ini pada kolom "User data" saat Launch Instance.
# =============================================================================
set -euxo pipefail

dnf update -y
dnf install -y python3.11 python3.11-pip nginx git

APP_DIR=/opt/telu
git clone https://github.com/SAlHakimm/Tel-U-Room-Booking-for-Project-Cloud-Computing.git "$APP_DIR" || true

# ---------- Back-end: FastAPI sebagai service systemd ----------
python3.11 -m pip install -r "$APP_DIR/backend/requirements.txt"

cat >/etc/systemd/system/telu-api.service <<'UNIT'
[Unit]
Description=TelU Room Booking API (FastAPI)
After=network.target

[Service]
User=ec2-user
WorkingDirectory=/opt/telu/backend
ExecStart=/usr/bin/python3.11 -m uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now telu-api

# ---------- Front-end: hasil build React dilayani Nginx ----------
# Build dilakukan di laptop (npm run build), lalu folder dist/ di-commit atau
# disalin via scp. Nginx melayani berkas statis dan mem-proxy /api ke FastAPI.
cat >/etc/nginx/conf.d/telu.conf <<'NGINX'
server {
    listen 80;
    root /opt/telu/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
NGINX

systemctl enable --now nginx
systemctl reload nginx

# ---------- Pemantauan berkala ----------
chmod +x "$APP_DIR/infra/monitor.sh"
echo "*/5 * * * * ec2-user $APP_DIR/infra/monitor.sh" >/etc/cron.d/telu-monitor
