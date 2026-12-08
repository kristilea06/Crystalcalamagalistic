import { spawn } from 'node:child_process';

// Runs the API and the Vite dev server in one container so the browser talks to a
// single origin (port 3000) and session cookies stay first-party.
const children = [];
let stopping = false;

function run(name, args) {
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  const prefix = `[${name}]`;
  const forward = (stream, out) => {
    stream.on('data', (chunk) => {
      for (const line of chunk.toString().split('\n')) {
        if (line.trim()) out.write(`${prefix} ${line}\n`);
      }
    });
  };
  forward(child.stdout, process.stdout);
  forward(child.stderr, process.stderr);
  child.on('exit', (code, signal) => {
    if (stopping) return;
    console.error(`${prefix} exited (code=${code}, signal=${signal}); stopping the dev stack`);
    shutdown(code ?? 1);
  });
  children.push(child);
}

function shutdown(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  setTimeout(() => process.exit(code), 200);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

run('api', ['--watch', 'server/index.js']);
run('web', ['node_modules/vite/bin/vite.js']);
