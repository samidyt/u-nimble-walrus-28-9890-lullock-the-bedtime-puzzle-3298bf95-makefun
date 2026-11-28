// Lullock's hand-in program (Node 22, standard library only): it copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. The game itself is plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network
// request). Serve it locally with `node serve.ts`, then open
// http://localhost:8080. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { closeSync, openSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; game/ over 993 files or 48 MiB, or a path under
// game/ over 1000 bytes; game/ counts beside /output's own 1000-entry cap).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const written = statSync(join(out, 'dossier.json'));
  const gameCount = readdirSync(join(out, 'game'), { recursive: true }).length;
  const shotCount = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((f) => !f.startsWith('.')).length
    : 0;
  console.log(
    `main.ts: dossier.json written (${written.size.toLocaleString('en-US')} bytes on disk): ` +
      `${gameCount} entries under game/, ${shotCount} screenshot${shotCount === 1 ? '' : 's'}.`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. The grader keeps a run's output,
  // so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of `out` under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap with the path
 * over it and what was measured, or another rule a file breaks. It reads
 * only directory listings and each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotDir = join(dir, 'screenshots');

  const entries: { path: string; bytes: number; isDir: boolean }[] = [];
  const walk = (base: string, rel: string): void => {
    let listing;
    try {
      listing = readdirSync(rel === '' ? base : join(base, rel), { withFileTypes: true });
    } catch {
      found.push(`dossier: ${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
      return;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
        found.push(`dossier cap: game/${path} is a path of ${n(Buffer.byteLength(path))} bytes (max ${n(caps.game_path_max_bytes)})`);
      }
      let st;
      try {
        st = lstatSync(join(base, path));
      } catch {
        found.push(`dossier: game/${path} cannot be read`);
        continue;
      }
      if (st.isDirectory()) {
        entries.push({ path, bytes: 0, isDir: true });
        walk(base, path);
      } else if (st.isFile()) {
        entries.push({ path, bytes: st.size, isDir: false });
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    walk(gameDir, '');
    if (entries.length > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${n(entries.length)} files and directories (max ${n(caps.game_max_files)})`);
    }
    const total = entries.reduce((sum, e) => sum + e.bytes, 0);
    if (total > caps.game_max_bytes) {
      found.push(`dossier cap: game/ totals ${n(total)} bytes (max ${n(caps.game_max_bytes)})`);
    }
    const index = entries.find((e) => e.path === 'index.html');
    if (!index) found.push('dossier: game/index.html is missing');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  if (existsSync(shotDir)) {
    const shots = readdirSync(shotDir, { withFileTypes: true }).filter((e) => !e.name.startsWith('.'));
    if (shots.length > caps.screenshots.max) {
      found.push(`dossier cap: screenshots/ holds ${shots.length} images (max ${caps.screenshots.max})`);
    }
    if (shots.length < 3) {
      found.push(`dossier: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'} (at least 3)`);
    }
    for (const s of shots) {
      const st = lstatSync(join(shotDir, s.name));
      if (!st.isFile()) continue;
      if (st.size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${s.name} is ${n(st.size)} bytes (max ${n(caps.screenshots.max_bytes)})`);
      }
      // A screenshot is a whole PNG or JPEG: check its first bytes.
      const fd = openSync(join(shotDir, s.name), 'r');
      const head = Buffer.alloc(8);
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${s.name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      } else {
        // The gate also caps each image's shape: long side at most 1280,
        // short side at least 480. Read the size from the header alone.
        const dims = shotDimensions(join(shotDir, s.name), isPng);
        if (dims) {
          const [w, h] = dims;
          if (Math.max(w, h) > 1280 || Math.min(w, h) < 480) {
            found.push(`dossier cap: screenshots/${s.name} is ${w}x${h} (long side at most 1280, short side at least 480)`);
          }
        }
      }
    }
  } else {
    found.push('dossier: screenshots/ is missing (it holds 3 to 4 images of the app)');
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
    `(dossier cap: dossier.json itself is at most ${n(DOSSIER_MAX_BYTES)} bytes)`,
  ].join('\n');
}

/**
 * An image's pixel size from its header alone: a PNG's IHDR chunk, or a
 * JPEG's first start-of-frame marker. Returns null when the header cannot
 * be read, so an unreadable file fails on its magic bytes instead.
 */
function shotDimensions(path: string, isPng: boolean): [number, number] | null {
  try {
    const fd = openSync(path, 'r');
    const head = Buffer.alloc(64 * 1024);
    let bytes = 0;
    try {
      bytes = readSync(fd, head, 0, head.length, 0);
    } finally {
      closeSync(fd);
    }
    if (isPng) {
      if (bytes < 24) return null;
      return [head.readUInt32BE(16), head.readUInt32BE(20)];
    }
    // JPEG: walk the markers until a start-of-frame (0xc0-0xcf except 0xc4).
    let i = 2;
    while (i + 9 < bytes) {
      if (head[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = head[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return [head.readUInt16BE(i + 7), head.readUInt16BE(i + 5)];
      }
      const len = head.readUInt16BE(i + 2);
      if (len < 2) return null;
      i += 2 + len;
    }
    return null;
  } catch {
    return null;
  }
}
