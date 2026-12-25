// The hall: one folder per show that somebody chose to hang up. Nothing else is written to disk.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = () => path.resolve(process.env.DATA_DIR || './data');
const hall = new Map();
export const newId = () => randomBytes(12).toString('base64url');

export async function load() {
  await fs.mkdir(root(), { recursive: true });
  hall.clear();
  for (const name of await fs.readdir(root())) {
    if (name.endsWith('.tmp')) continue;
    try { hall.set(name, JSON.parse(await fs.readFile(path.join(root(), name, 'show.json'), 'utf8'))); } catch (err) { console.error(`Skipped ${name}: ${err.message}`); }
  }
}

export async function hang(show, card) {
  const id = newId();
  const entry = { ...show, id, removeKey: newId() + newId(), at: Date.now() };
  const draft = path.join(root(), `${id}.tmp`);
  await fs.mkdir(draft, { recursive: true });
  await fs.writeFile(path.join(draft, 'card.jpg'), card);
  await fs.writeFile(path.join(draft, 'show.json'), JSON.stringify(entry));
  await fs.rename(draft, path.join(root(), id));
  hall.set(id, entry);
  return entry;
}

export async function takeDown(id) {
  hall.delete(id);
  await fs.rm(path.join(root(), id), { recursive: true, force: true });
}

export const find = (id) => hall.get(id);
export const newest = (n) => [...hall.values()].sort((a, b) => b.at - a.at).slice(0, n);
export const cardOf = (id) => fs.readFile(path.join(root(), id, 'card.jpg'));
