import os, sys

def daemonize():
    if os.fork() > 0: sys.exit(0)
    os.setsid()
    if os.fork() > 0: sys.exit(0)
    os.chdir("/home/z/my-project")
    sys.stdin.close()
    sys.stdout.close()
    sys.stderr.close()
    fd = open("/tmp/chilli-server.log", "a")
    os.dup2(fd.fileno(), 1)
    os.dup2(fd.fileno(), 2)
    fd.close()

daemonize()

# Set env vars explicitly for standalone mode
os.environ["PORT"] = "3000"
os.environ["FC_CUSTOM_LISTEN_PORT"] = "81"
os.environ["DATABASE_URL"] = "file:/home/z/my-project/db/custom.db"
os.environ["NEXTAUTH_SECRET"] = "REPLACE_WITH_YOUR_OWN_NEXTAUTH_SECRET"
os.environ["NEXTAUTH_URL"] = "http://localhost:3000"

os.execvp("node", ["node", ".next/standalone/server.js"])
