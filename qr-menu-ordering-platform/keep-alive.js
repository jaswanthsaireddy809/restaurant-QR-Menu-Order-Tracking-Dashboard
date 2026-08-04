const { spawn } = require('child_process');
const path = require('path');

function start() {
  const child = spawn('npx', ['next', 'start', '-p', '3000'], {
    cwd: path.join(__dirname),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_ENV: 'production' }
  });
  
  child.stdout.on('data', (d) => process.stdout.write(d));
  child.stderr.on('data', (d) => process.stderr.write(d));
  
  child.on('exit', (code) => {
    console.log(`Server exited with code ${code}, restarting in 2s...`);
    setTimeout(start, 2000);
  });
  
  return child;
}

const server = start();

// Keep the parent alive
process.on('SIGTERM', () => { process.exit(0); });
