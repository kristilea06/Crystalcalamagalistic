import path from 'node:path';
import { seedHikes } from './seed.js';
import { defaultPlan } from './plan.js';
import { deleteBlob, readBlob, writeBlob } from './blobs.js';

// Names inside the store, not filesystem paths: blobs.js decides whether they are files
// under DATA_DIR or objects in the R2 bucket.
const DATA_FILE = 'hikes.json';
const PLAN_FILE = 'plan.json';
const PLAN_NOTES_FILE = 'plan-notes.json';
const BROADCASTS_FILE = 'broadcasts.json';
const YOUTUBE_FILE = 'youtube.json';

let cache = null;
let planCache = null;
let notesCache = null;
let broadcastCache = null;
let youtubeCache = null;

async function writeJson(name, payload) {
  await writeBlob(name, Buffer.from(JSON.stringify(payload, null, 2)));
}

async function readJson(name) {
  const raw = await readBlob(name);
  if (raw === null) return null;
  return JSON.parse(raw.toString('utf8'));
}

async function persist(hikes) {
  await writeJson(DATA_FILE, { hikes });
}

export async function listHikes() {
  if (cache) return cache;
  const parsed = await readJson(DATA_FILE);
  if (parsed === null) {
    cache = seedHikes();
    await persist(cache);
    return cache;
  }
  cache = Array.isArray(parsed?.hikes) ? parsed.hikes : [];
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
  const parsed = await readJson(PLAN_FILE);
  if (parsed === null) {
    planCache = defaultPlan();
    await writeJson(PLAN_FILE, { plan: planCache });
    return planCache;
  }
  planCache = parsed?.plan && typeof parsed.plan === 'object' ? parsed.plan : defaultPlan();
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
  const parsed = await readJson(PLAN_NOTES_FILE);
  if (parsed === null) {
    notesCache = [];
    await writeJson(PLAN_NOTES_FILE, { notes: notesCache });
    return notesCache;
  }
  notesCache = Array.isArray(parsed?.notes) ? parsed.notes : [];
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

export async function writeAudio(file, buffer, mime) {
  await writeBlob(`broadcasts/${path.basename(file)}`, buffer, mime || 'application/octet-stream');
}

export async function listBroadcasts() {
  if (broadcastCache) return broadcastCache;
  const parsed = await readJson(BROADCASTS_FILE);
  if (parsed === null) {
    broadcastCache = [];
    await writeJson(BROADCASTS_FILE, { broadcasts: broadcastCache });
    return broadcastCache;
  }
  broadcastCache = Array.isArray(parsed?.broadcasts) ? parsed.broadcasts : [];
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

// The owner's Google tokens live beside everything else, so the link survives a restart
// but never reaches the client or the repository.
export async function readYouTube() {
  if (youtubeCache) return youtubeCache;
  const parsed = await readJson(YOUTUBE_FILE);
  youtubeCache = parsed?.tokens && typeof parsed.tokens === 'object' ? parsed.tokens : null;
  return youtubeCache;
}

export async function writeYouTube(tokens) {
  youtubeCache = tokens;
  await writeJson(YOUTUBE_FILE, { tokens });
  return tokens;
}

export async function clearYouTube() {
  youtubeCache = null;
  await deleteBlob(YOUTUBE_FILE);
}

export async function removeBroadcast(id) {
  const broadcasts = await listBroadcasts();
  const found = broadcasts.find((broadcast) => broadcast.id === id);
  if (!found) return null;

  const next = broadcasts.filter((broadcast) => broadcast.id !== id);
  broadcastCache = next;
  await writeJson(BROADCASTS_FILE, { broadcasts: next });

  // Loom broadcasts carry no file, so there is nothing to delete.
  if (found.audio?.file) {
    await deleteBlob(`broadcasts/${path.basename(found.audio.file)}`);
  }
  return found;
}
