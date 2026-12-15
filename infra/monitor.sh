#!/usr/bin/env bash
# =============================================================================
#  monitor.sh - Script bash sederhana untuk EC2 (Amazon Linux 2023)
#  Tugas-11 Komputasi Awan dan Terdistribusi - Kelompok HOREEE (IF-48-03)
#
#  Fungsi : memantau kesehatan instance EC2 dan aplikasi TelU Room Booking,
#           lalu menuliskan ringkasannya ke berkas log.
#  Jalankan: chmod +x monitor.sh && ./monitor.sh
#  Otomatis: */5 * * * * /home/ec2-user/app/infra/monitor.sh   (crontab -e)
# =============================================================================
set -uo pipefail

API_URL="${API_URL:-http://localhost:8000/health}"
WEB_URL="${WEB_URL:-http://localhost/}"
LOG_FILE="${LOG_FILE:-/var/log/telu-monitor.log}"
DISK_THRESHOLD=80   # persen
CPU_THRESHOLD=75    # persen

# Jika tidak punya izin tulis ke /var/log, pakai direktori home.
if ! touch "$LOG_FILE" 2>/dev/null; then
    LOG_FILE="$HOME/telu-monitor.log"
    touch "$LOG_FILE"
fi

garis() { printf '%s\n' "------------------------------------------------------------"; }

log() {
    # Tulis ke layar sekaligus ke berkas log, dengan stempel waktu.
    printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" | tee -a "$LOG_FILE"
}

cek_http() {
    # $1 = nama layanan, $2 = URL. Mengembalikan 0 bila HTTP 200.
    local nama="$1" url="$2" kode
    kode=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" 2>/dev/null)
    if [ "$kode" = "200" ]; then
        log "OK      $nama merespons HTTP $kode"
        return 0
    fi
    log "GAGAL   $nama tidak merespons (HTTP ${kode:-timeout})"
    return 1
}

# ----------------------------- 1. Identitas instance -------------------------
garis
echo "   LAPORAN KESEHATAN - TelU Room Booking (EC2)"
garis

# Instance Metadata Service v2 (IMDSv2) memakai token; aman bila gagal.
TOKEN=$(curl -s --noproxy '*' -X PUT "http://169.254.169.254/latest/api/token" \
        -H "X-aws-ec2-metadata-token-ttl-seconds: 60" --max-time 2 2>/dev/null)
meta() {
    # Mengembalikan "-" bila metadata tidak tersedia (mis. dijalankan di luar EC2).
    local nilai
    nilai=$(curl -s --noproxy '*' -H "X-aws-ec2-metadata-token: ${TOKEN}" --max-time 2 \
            "http://169.254.169.254/latest/meta-data/$1" 2>/dev/null)
    case "$nilai" in
        ''|*' '*) echo "-" ;;
        *)        echo "$nilai" ;;
    esac
}

log "Hostname        : $(hostname)"
log "Sistem operasi  : $(grep -oP '(?<=^PRETTY_NAME=").*(?=")' /etc/os-release 2>/dev/null || uname -s)"
log "Kernel          : $(uname -r)"
log "Instance ID     : $(meta instance-id)"
log "Tipe instance   : $(meta instance-type)"
log "Availability Zone: $(meta placement/availability-zone)"
log "IP publik       : $(meta public-ipv4)"
log "Uptime          : $(uptime -p 2>/dev/null || uptime)"

# ----------------------------- 2. Sumber daya --------------------------------
garis
CPU_IDLE=$(top -bn1 | grep -m1 -E '^%?Cpu' | awk '{for(i=1;i<=NF;i++) if($i ~ /id,?$/) print $(i-1)}')
CPU_IDLE=${CPU_IDLE:-100}
CPU_USED=$(awk -v idle="${CPU_IDLE%\%}" 'BEGIN{printf "%.1f", 100-idle}')
log "Pemakaian CPU   : ${CPU_USED}%"

read -r MEM_TOTAL MEM_USED MEM_PCT < <(free -m | awk '/^Mem:/{printf "%s %s %.1f", $2, $3, $3/$2*100}')
log "Pemakaian RAM   : ${MEM_USED} MB / ${MEM_TOTAL} MB (${MEM_PCT}%)"

DISK_PCT=$(df -h / | awk 'NR==2{gsub("%","",$5); print $5}')
DISK_INFO=$(df -h / | awk 'NR==2{print $3" / "$2}')
log "Pemakaian disk  : ${DISK_INFO} (${DISK_PCT}%)"

# ----------------------------- 3. Layanan aplikasi ---------------------------
garis
GAGAL=0
for svc in nginx telu-api; do
    if systemctl is-active --quiet "$svc" 2>/dev/null; then
        log "OK      service $svc aktif"
    else
        log "GAGAL   service $svc TIDAK aktif"
        GAGAL=$((GAGAL+1))
    fi
done

cek_http "Back-end FastAPI" "$API_URL" || GAGAL=$((GAGAL+1))
cek_http "Front-end Nginx " "$WEB_URL" || GAGAL=$((GAGAL+1))

# ----------------------------- 4. Peringatan ambang batas --------------------
garis
if [ "${DISK_PCT:-0}" -ge "$DISK_THRESHOLD" ]; then
    log "PERINGATAN  Disk terpakai ${DISK_PCT}% (ambang ${DISK_THRESHOLD}%)"
    GAGAL=$((GAGAL+1))
fi
if awk -v c="$CPU_USED" -v t="$CPU_THRESHOLD" 'BEGIN{exit !(c>=t)}'; then
    log "PERINGATAN  CPU terpakai ${CPU_USED}% (ambang ${CPU_THRESHOLD}%)"
    log "            Pada arsitektur satu instance, lonjakan ini tidak dapat"
    log "            dialihkan ke node lain - lihat analisis soal no. 4."
    GAGAL=$((GAGAL+1))
fi

# ----------------------------- 5. Kesimpulan ---------------------------------
garis
if [ "$GAGAL" -eq 0 ]; then
    log "HASIL: SEHAT - seluruh pemeriksaan lulus"
else
    log "HASIL: PERLU PERHATIAN - $GAGAL pemeriksaan gagal"
fi
log "Log tersimpan di $LOG_FILE"
garis
exit 0
