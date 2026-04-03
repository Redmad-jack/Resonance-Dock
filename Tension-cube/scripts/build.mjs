import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const outDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(root, 'dist');
const entries = ['index.html', 'src'];
const skipNames = new Set(['.DS_Store']);

function shouldSkip(name) {
  return skipNames.has(name) || name.startsWith('._');
}

async function copyEntry(relativePath) {
  const source = path.join(root, relativePath);
  const target = path.join(outDir, relativePath);
  const info = await stat(source);

  if (info.isDirectory()) {
    await mkdir(target, { recursive: true });
    const children = await readdir(source);
    for (const child of children) {
      if (shouldSkip(child)) continue;
      await copyEntry(path.join(relativePath, child));
    }
    return;
  }

  await mkdir(path.dirname(target), { recursive: true });
  const content = await readFile(source);
  await writeFile(target, content);
}

async function pruneAppleDouble(directory) {
  const children = await readdir(directory, { withFileTypes: true });

  for (const child of children) {
    const childPath = path.join(directory, child.name);

    if (child.name.startsWith('._')) {
      await rm(childPath, { recursive: true, force: true });
      continue;
    }

    if (child.isDirectory()) {
      await pruneAppleDouble(childPath);
    }
  }
}

async function main() {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  for (const entry of entries) {
    await copyEntry(entry);
  }

  await pruneAppleDouble(outDir);

  console.log(`Built static site into ${path.relative(root, outDir)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
