// The only thing Laawab keeps on disk: a list of the kinds of post already made, so that nobody gets the same one twice.
import fs from 'node:fs/promises';
import path from 'node:path';

const root = () => path.resolve(process.env.DATA_DIR || './data');
const USED = 'used-pictures.txt'; // one short description per post somebody picked, with nothing personal in it
let used = [];

export async function load() {
  await fs.mkdir(root(), { recursive: true });
  used = (await fs.readFile(path.join(root(), USED), 'utf8').catch(() => '')).split('\n').filter(Boolean);
}

export const usedPictures = () => used;
export async function usePicture(kind) {
  used.push(kind);
  await fs.mkdir(root(), { recursive: true });
  await fs.appendFile(path.join(root(), USED), `${kind}\n`);
}
