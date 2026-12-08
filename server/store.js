import { promises as fs } from 'node:fs';
import path from 'node:path';
import { seedHikes } from './seed.js';
import { defaultPlan } from './plan.js';

const DATA_DIR = process.env.DATA_DIR || path.resolve('data');
const DATA_FILE = path.join(DATA_DIR, 'hikes.json');
const PLAN_FILE = path.join(DATA_DIR, 'plan.json');
const PLAN_NOTES_FILE = path.join(DATA_DIR, 'plan-notes.json');
const BROADCASTS_FILE = path.join(DATA_DIR, 'broadcasts.json');
const AUDIO_DIR = path.join(DATA_DIR, 'broadcasts');
const YOUTUBE_FILE = path.join(DATA_DIR, 'youtube.json');

let cache = null;
let planCache = null;
let notesCache = null;
let broadcastCache = null;
let youtubeCache = null;

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function writeJson(file, payload) {
  await ensureDir();
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(payload, null, 2));
  await fs.rename(tmp, file);
}

async function persist(hikes) {
  await writeJson(DATA_FILE, { hikes });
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

// --- trip plan --------------------------------------------------------------

export async function readPlan() {
  if (planCache) return planCache;
  await ensureDir();
  try {
    const raw = await fs.readFile(PLAN_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    planCache = parsed?.plan && typeof parsed.plan === 'object' ? parsed.plan : defaultPlan();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    planCache = defaultPlan();
    await writeJson(PLAN_FILE, { plan: planCache });
  }
  return planCache;
}

export async function writePlan(plan) {
  planCache = plan;
  await writeJson(PLAN_FILE, { plan });
  return plan;
}

// --- field notes on the plan ------------------------------------------------

export async function listPlanNotes() {
  if (notesCache) return notesCache;
  await ensureDir();
  try {
    const raw = await fs.readFile(PLAN_NOTES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    notesCache = Array.isArray(parsed?.notes) ? parsed.notes : [];
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    notesCache = [];
    await writeJson(PLAN_NOTES_FILE, { notes: notesCache });
  }
  return notesCache;
}

export async function addPlanNote(note) {
  const notes = await listPlanNotes();
  const next = [note, ...notes];
  notesCache = next;
  await writeJson(PLAN_NOTES_FILE, { notes: next });
  return note;
}

export async function removePlanNote(id) {
  const notes = await listPlanNotes();
  const next = notes.filter((note) => note.id !== id);
  if (next.length === notes.length) return false;
  notesCache = next;
  await writeJson(PLAN_NOTES_FILE, { notes: next });
  return true;
}

// --- broadcasts (audio) -----------------------------------------------------

// Audio lives beside the JSON so a mounted /app/data volume keeps both together.
export function audioPath(file) {
  return path.join(AUDIO_DIR, path.basename(file));
}

export async function writeAudio(file, buffer) {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  await fs.writeFile(audioPath(file), buffer);
}

export async function listBroadcasts() {
  if (broadcastCache) return broadcastCache;
  await ensureDir();
  try {
    const raw = await fs.readFile(BROADCASTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    broadcastCache = Array.isArray(parsed?.broadcasts) ? parsed.broadcasts : [];
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    broadcastCache = [];
    await writeJson(BROADCASTS_FILE, { broadcasts: broadcastCache });
  }
  return broadcastCache;
}

export async function getBroadcast(id) {
  const broadcasts = await listBroadcasts();
  return broadcasts.find((broadcast) => broadcast.id === id) || null;
}

export async function addBroadcast(broadcast) {
  const broadcasts = await listBroadcasts();
  const next = [broadcast, ...broadcasts];
  broadcastCache = next;
  await writeJson(BROADCASTS_FILE, { broadcasts: next });
  return broadcast;
}

// --- youtube channel link ---------------------------------------------------

// The owner's Google tokens live in the data volume beside everything else, so the
// link survives a restart but never reaches the client or the repository.
export async function readYouTube() {
  if (youtubeCache) return youtubeCache;
  await ensureDir();
  try {
    const raw = await fs.readFile(YOUTUBE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    youtubeCache = parsed?.tokens && typeof parsed.tokens === 'object' ? parsed.tokens : null;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    youtubeCache = null;
  }
  return youtubeCache;
}

export async function writeYouTube(tokens) {
  youtubeCache = tokens;
  await writeJson(YOUTUBE_FILE, { tokens });
  return tokens;
}

export async function clearYouTube() {
  youtubeCache = null;
  try {
    await fs.unlink(YOUTUBE_FILE);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export async function removeBroadcast(id) {
  const broadcasts = await listBroadcasts();
  const found = broadcasts.find((broadcast) => broadcast.id === id);
  if (!found) return null;

  const next = broadcasts.filter((broadcast) => broadcast.id !== id);
  broadcastCache = next;
  await writeJson(BROADCASTS_FILE, { broadcasts: next });

  // Loom broadcasts carry no file, so there is nothing to unlink.
  if (found.audio?.file) {
    try {
      await fs.unlink(audioPath(found.audio.file));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return found;
}
