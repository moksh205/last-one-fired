import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const shell = ['index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

export function offlineBuild() {
  return {
    name: 'offline-game',
    apply: 'build',
    writeBundle: {
      order: 'post',
      async handler(output) {
        const folder = resolve(output.dir);
        const built = await readdir(folder, { recursive: true, withFileTypes: false });
        const resources = [...shell, ...built.map(path => path.replaceAll('\\', '/')).filter(path => /^(assets|modes)\/.+\.[a-z\d]+$/i.test(path))].sort();
        const worker = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8');
        const hash = createHash('sha256').update(worker);
        for (const path of resources) hash.update(path).update(await readFile(resolve(folder, path)));
        const version = hash.digest('hex').slice(0, 16);
        await writeFile(resolve(folder, 'sw.js'), `const VERSION = ${JSON.stringify(version)};\nconst FILES = ${JSON.stringify(resources)};\n${worker}`);
      }
    }
  };
}
