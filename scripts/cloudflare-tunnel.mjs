#!/usr/bin/env node
// Creates (or reuses) the Cloudflare Tunnel that publishes the journal, points it at the
// app container, adds the DNS record, and writes the connector token to .env.cloudflare.
// Run it once from the machine that hosts the app:
//
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node scripts/cloudflare-tunnel.mjs trail.example.com
//
// The API token needs, on the account: Cloudflare Tunnel > Edit; on the zone: DNS > Edit
// and Zone > Read. Re-running is safe: an existing tunnel and record are updated in place.

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://api.cloudflare.com/client/v4';
const TUNNEL_NAME = 'trail-journal';
// Must match the service name and port in docker-compose.tunnel.yml.
const APP_ORIGIN = 'http://app:3000';

const token = String(process.env.CLOUDFLARE_API_TOKEN || '').trim();
const accountId = String(process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
const hostname = String(process.argv[2] || process.env.TRAIL_HOSTNAME || '')
  .trim()
  .toLowerCase();

function fail(message) {
  console.error(`cloudflare-tunnel: ${message}`);
  process.exit(1);
}

if (!token) {
  fail('set CLOUDFLARE_API_TOKEN (Cloudflare Tunnel > Edit, and DNS > Edit on the zone).');
}
if (!accountId) fail('set CLOUDFLARE_ACCOUNT_ID (shown on the Cloudflare dashboard overview).');
if (!hostname.includes('.')) fail('pass the hostname to publish, e.g. trail.example.com');

async function api(method, pathname, body) {
  const response = await fetch(`${API}${pathname}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    const detail = (data?.errors || []).map((error) => error.message).join('; ');
    fail(`${method} ${pathname} — ${detail || `HTTP ${response.status}`}`);
  }
  return data.result;
}

// The zone is whichever suffix of the hostname Cloudflare hosts, so try each of them.
async function findZone(name) {
  const labels = name.split('.');
  for (let i = 0; i <= labels.length - 2; i += 1) {
    const candidate = labels.slice(i).join('.');
    const zones = await api(
      'GET',
      `/zones?name=${encodeURIComponent(candidate)}&account.id=${encodeURIComponent(accountId)}`,
    );
    if (zones.length) return zones[0];
  }
  return null;
}

const zone = await findZone(hostname);
if (!zone) fail(`no Cloudflare zone in this account covers ${hostname}.`);

const tunnels = await api(
  'GET',
  `/accounts/${accountId}/cfd_tunnel?name=${TUNNEL_NAME}&is_deleted=false`,
);
const tunnel =
  tunnels[0] ||
  (await api('POST', `/accounts/${accountId}/cfd_tunnel`, {
    name: TUNNEL_NAME,
    // Remote-managed config, so the ingress rules below are the ones the connector uses.
    config_src: 'cloudflare',
  }));

await api('PUT', `/accounts/${accountId}/cfd_tunnel/${tunnel.id}/configurations`, {
  config: {
    ingress: [{ hostname, service: APP_ORIGIN }, { service: 'http_status:404' }],
  },
});

const target = `${tunnel.id}.cfdargotunnel.com`;
const record = {
  type: 'CNAME',
  name: hostname,
  content: target,
  proxied: true,
  comment: 'trail journal cloudflare tunnel',
};
const existing = await api(
  'GET',
  `/zones/${zone.id}/dns_records?name=${encodeURIComponent(hostname)}`,
);
if (existing.length) {
  await api('PUT', `/zones/${zone.id}/dns_records/${existing[0].id}`, record);
} else {
  await api('POST', `/zones/${zone.id}/dns_records`, record);
}

// The connector token is a credential: write it to the gitignored env file, never print it.
const connectorToken = await api(
  'GET',
  `/accounts/${accountId}/cfd_tunnel/${tunnel.id}/token`,
);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await writeFile(path.join(root, '.env.cloudflare'), `TUNNEL_TOKEN=${connectorToken}\n`, {
  mode: 0o600,
});

console.log(`tunnel ${tunnel.id} (${tunnel.name}) → ${hostname} → ${APP_ORIGIN}`);
console.log(`dns      ${hostname} CNAME ${target} (proxied, zone ${zone.name})`);
console.log('token    saved to .env.cloudflare (gitignored)');
console.log('');
console.log('next:');
console.log('  docker compose -f docker-compose.tunnel.yml up -d --build');
console.log(`  open https://${hostname}`);
console.log(
  `  add https://${hostname}/api/auth/google/callback to the Google OAuth client`,
);
