// Collects the files the game needs into dist/, ready for any static web host.
// The code goes in a folder named after its contents, so a browser never mixes
// cached files from an old version with new ones.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { images } from './images.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const folders = ['src', 'vendor'];
const entry = './src/main.js';

const files = [];
for (const folder of folders) {
  for (const item of await readdir(join(root, folder), { recursive: true, withFileTypes: true })) {
    if (item.isFile()) files.push(join(item.parentPath, item.name));
  }
}
const hash = createHash('sha256');
for (const file of files.sort()) hash.update(file.slice(root.length)).update(await readFile(file));
const version = `v-${hash.digest('hex').slice(0, 10)}`;

const html = await readFile(join(root, 'index.html'), 'utf8');
if (html.split(entry).length !== 2) throw new Error(`index.html must mention ${entry} exactly once`);

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
for (const folder of folders) {
  await cp(join(root, folder), join(dist, version, folder), { recursive: true });
}
await writeFile(join(dist, 'index.html'), html.replace(entry, `./${version}/src/main.js`));
const pictures = Object.entries(images);
for (const [name, paint] of pictures) await writeFile(join(dist, name), paint());
console.log(`Built dist/ with ${files.length + 1 + pictures.length} files (${version})`);
