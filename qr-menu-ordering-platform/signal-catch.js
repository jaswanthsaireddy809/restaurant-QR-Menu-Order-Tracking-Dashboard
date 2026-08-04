process.on('SIGTERM', (sig) => { console.error(`[CATCH] SIGTERM received`); setTimeout(() => process.exit(143), 500); });
process.on('SIGINT', (sig) => { console.error(`[CATCH] SIGINT received`); setTimeout(() => process.exit(130), 500); });
process.on('SIGHUP', (sig) => { console.error(`[CATCH] SIGHUP received`); });
process.on('SIGUSR1', (sig) => { console.error(`[CATCH] SIGUSR1 received`); });
process.on('SIGUSR2', (sig) => { console.error(`[CATCH] SIGUSR2 received`); });
process.on('uncaughtException', (err) => { console.error(`[CATCH] Uncaught: ${err.message}`); });
process.on('unhandledRejection', (reason) => { console.error(`[CATCH] Unhandled rejection: ${reason}`); });

const { spawn } = require('child_process');
const child = spawn('npx', ['next', 'start', '-p', '3000'], {
  cwd: '/home/z/my-project',
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'production' }
});

child.stdout.on('data', d => process.stdout.write(d));
child.stderr.on('data', d => process.stderr.write(d));
child.on('exit', (code, sig) => {
  console.error(`[CATCH] Child exited: code=${code} signal=${sig}`);
  setTimeout(() => process.exit(code || 1), 2000);
});
