// Collects the files the game needs into dist/, ready for any static web host.
// The code goes in a folder named after its contents, so a browser never mixes
// cached files from an old version with new ones.
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { images } from './images.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const entry = './src/main.js';
const pixi = './node_modules/pixi.js';
const pixiFile = `${pixi}/dist/pixi.min.mjs`;

const outputs = new Map(); // path in the version folder -> contents
for (const item of await readdir(join(root, 'src'), { recursive: true, withFileTypes: true })) {
  if (!item.isFile()) continue;
  const file = join(item.parentPath, item.name);
  outputs.set(relative(root, file), await readFile(file));
}
const pixiCode = await readFile(join(root, pixiFile), 'utf8');
// The source map is not published, so do not send developer tools looking for it.
outputs.set('vendor/pixi.min.mjs', pixiCode.replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'));
outputs.set('vendor/pixi.LICENSE', await readFile(join(root, pixi, 'LICENSE')));

const hash = createHash('sha256');
for (const name of [...outputs.keys()].sort()) hash.update(name).update(outputs.get(name));
const version = `v-${hash.digest('hex').slice(0, 10)}`;

let html = await readFile(join(root, 'index.html'), 'utf8');
for (const [from, to] of [[entry, `./${version}/src/main.js`], [pixiFile, `./${version}/vendor/pixi.min.mjs`]]) {
  if (html.split(from).length !== 2) throw new Error(`index.html must mention ${from} exactly once`);
  html = html.replace(from, to);
}

await rm(dist, { recursive: true, force: true });
for (const [name, contents] of outputs) {
  const target = join(dist, version, name);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents);
}
await writeFile(join(dist, 'index.html'), html);
const pictures = Object.entries(images);
for (const [name, paint] of pictures) await writeFile(join(dist, name), paint());
console.log(`Built dist/ with ${outputs.size + 1 + pictures.length} files (${version})`);
