import { promises as fs } from 'node:fs';
import path from 'node:path';
import { seedHikes } from './seed.js';

const DATA_DIR = process.env.DATA_DIR || path.resolve('data');
const DATA_FILE = path.join(DATA_DIR, 'hikes.json');

let cache = null;

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function persist(hikes) {
  await ensureDir();
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify({ hikes }, null, 2));
  await fs.rename(tmp, DATA_FILE);
}

export async function listHikes() {
  if (cache) return cache;
  await ensureDir();
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    cache = Array.isArray(parsed?.hikes) ? parsed.hikes : [];
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    cache = seedHikes();
    await persist(cache);
  }
  return cache;
}

export async function getHike(id) {
  const hikes = await listHikes();
  return hikes.find((hike) => hike.id === id) || null;
}

export async function addHike(hike) {
  const hikes = await listHikes();
  const next = [hike, ...hikes];
  cache = next;
  await persist(next);
  return hike;
}

export async function replaceHike(id, hike) {
  const hikes = await listHikes();
  const index = hikes.findIndex((item) => item.id === id);
  if (index === -1) return null;
  const next = hikes.map((item, i) => (i === index ? hike : item));
  cache = next;
  await persist(next);
  return hike;
}

export async function removeHike(id) {
  const hikes = await listHikes();
  const next = hikes.filter((hike) => hike.id !== id);
  if (next.length === hikes.length) return false;
  cache = next;
  await persist(next);
  return true;
}
