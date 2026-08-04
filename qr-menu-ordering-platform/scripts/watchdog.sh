#!/bin/bash
# Watchdog: auto-restarts Next.js server if it dies
cd /home/z/my-project/.next/standalone

export PORT=3000
export FC_CUSTOM_LISTEN_PORT=81
export DATABASE_URL="file:/home/z/my-project/db/custom.db"
export NEXTAUTH_SECRET="REPLACE_WITH_YOUR_OWN_NEXTAUTH_SECRET"
export NEXTAUTH_URL="http://localhost:3000"

while true; do
    node server.js >> /tmp/chilli-server.log 2>&1
    echo "[$(date)] Server died, restarting in 2s..." >> /tmp/chilli-server.log
    sleep 2
done