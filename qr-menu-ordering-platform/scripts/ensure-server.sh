#!/bin/bash
# If server not running on 3000, start it
if ! curl -s -o /dev/null -w "" http://localhost:3000 2>/dev/null; then
    fuser -k 3000/tcp 2>/dev/null
    cd /home/z/my-project/.next/standalone
    export PORT=3000
    export FC_CUSTOM_LISTEN_PORT=81
    export DATABASE_URL="file:/home/z/my-project/db/custom.db"
    export NEXTAUTH_SECRET="REPLACE_WITH_YOUR_OWN_NEXTAUTH_SECRET"
    export NEXTAUTH_URL="http://localhost:3000"
    nohup node server.js > /tmp/chilli-server.log 2>&1 &
fi
