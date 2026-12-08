// Probes both processes the app container runs and names the one that failed.
const targets = [
  ['web', 'http://127.0.0.1:3000/'],
  ['api', 'http://127.0.0.1:8000/api/health'],
];

let failed = false;

await Promise.all(
  targets.map(async ([name, url]) => {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        console.log(`${name}: ok`);
      } else {
        failed = true;
        console.log(`${name}: FAILED with status ${res.status}`);
      }
    } catch (error) {
      failed = true;
      console.log(`${name}: FAILED (${error.message})`);
    }
  }),
);

process.exit(failed ? 1 : 0);
