/**
 * LOVEBOUND Sprite & Tileset Chroma-Key Stitcher
 * Uses headless Chromium HTML5 Canvas (zero native C++ deps) to:
 *   1. Read a 2x2 (or NxM) raw image grid (JPG/PNG/WebP),
 *   2. Auto-sample the corner chroma key and exterior-flood-fill transparent alpha,
 *   3. Strip JPEG chroma fringe (despill) along edges,
 *   4. Compute tight bounding boxes per cell and preserve a UNIFORM scale across character poses,
 *   5. Pack bottom-center / center / full-tile frames into a horizontal PNG spritesheet or single tile PNG.
 *
 * Usage:
 *   node scripts/stitch_sprites.mjs [--config path/to/jobs.json]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const playwrightPath =
  'C:\\Users\\silve\\AppData\\Roaming\\npm\\node_modules\\rea-agents\\node_modules\\playwright-core';

const { chromium } = require(playwrightPath);

function guessChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates[0];
}

/**
 * Process an array of stitching jobs inside headless Chromium Canvas.
 * Each job:
 * {
 *   input: string,         // source image path
 *   cols: number,          // columns in source grid (e.g. 2)
 *   rows: number,          // rows in source grid (e.g. 2)
 *   cells: Array<{
 *     col: number,
 *     row: number,
 *   }>,
 *   output: string,        // output PNG path (relative or absolute)
 *   frameWidth: number,
 *   frameHeight: number,
 *   align?: 'bottom-center' | 'center' | 'tile',
 *   padding?: number,
 *   chromaMode?: 'auto' | 'green' | 'magenta',
 *   pixelated?: boolean,
 * }
 */
export async function runStitchJobs(jobs) {
  const browser = await chromium.launch({
    executablePath: guessChromePath(),
    headless: true,
  });

  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><body></body></html>');

    const results = [];

    for (const job of jobs) {
      const absInput = path.resolve(job.input);
      const ext = path.extname(absInput).toLowerCase().replace('.', '') || 'png';
      const mime = ext === 'jpg' ? 'jpeg' : ext;
      const b64 = (await fs.readFile(absInput)).toString('base64');
      const dataUrl = `data:image/${mime};base64,${b64}`;

      const outDataUrl = await page.evaluate(
        async ({ dataUrl, job }) => {
          const img = await new Promise((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = reject;
            i.src = dataUrl;
          });

          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = img.naturalWidth;
          srcCanvas.height = img.naturalHeight;
          const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
          sctx.drawImage(img, 0, 0);

          const W = srcCanvas.width;
          const H = srcCanvas.height;
          const cellSrcW = Math.floor(W / job.cols);
          const cellSrcH = Math.floor(H / job.rows);
          const chromaMode = job.chromaMode || 'auto';
          const align = job.align || 'bottom-center';
          const pad = job.padding ?? (align === 'tile' ? 0 : 3);

          const extracted = [];

          for (const cell of job.cells) {
            // Trim 1.5% inner safety inset from grid cell edges to avoid accidental border bleed
            const insetX = Math.floor(cellSrcW * 0.015);
            const insetY = Math.floor(cellSrcH * 0.015);
            const sx = cell.col * cellSrcW + insetX;
            const sy = cell.row * cellSrcH + insetY;
            const cw = cellSrcW - insetX * 2;
            const ch = cellSrcH - insetY * 2;

            const imgData = sctx.getImageData(sx, sy, cw, ch);
            const d = imgData.data;

            // Sample corners of cell for key RGB
            const cornerOffsets = [
              0,
              (cw - 1) * 4,
              (ch - 1) * cw * 4,
              ((ch - 1) * cw + (cw - 1)) * 4,
            ];
            let kr = 0;
            let kg = 0;
            let kb = 0;
            for (const off of cornerOffsets) {
              kr += d[off];
              kg += d[off + 1];
              kb += d[off + 2];
            }
            kr = Math.round(kr / 4);
            kg = Math.round(kg / 4);
            kb = Math.round(kb / 4);

            const resolvedKey =
              chromaMode !== 'auto'
                ? chromaMode
                : kg > kr + 40 && kg > kb + 40
                  ? 'green'
                  : kr > kg + 40 && kb > kg + 40
                    ? 'magenta'
                    : 'rgb';

            const isBgPixel = (idx) => {
              const r = d[idx];
              const g = d[idx + 1];
              const b = d[idx + 2];
              const dr = r - kr;
              const dg = g - kg;
              const db = b - kb;
              const dist = Math.sqrt(dr * dr + dg * dg + db * db);
              if (resolvedKey === 'green') {
                return (g > r + 28 && g > b + 28 && g > 70) || dist < 68;
              }
              if (resolvedKey === 'magenta') {
                return (r > g + 28 && b > g + 28 && r > 70 && b > 70) || dist < 68;
              }
              return dist < 52;
            };

            if (align !== 'tile') {
              // BFS flood fill from all 4 borders of the cell
              const visited = new Uint8Array(cw * ch);
              const queue = new Int32Array(cw * ch);
              let head = 0;
              let tail = 0;

              const tryPush = (x, y) => {
                if (x < 0 || y < 0 || x >= cw || y >= ch) return;
                const p = y * cw + x;
                if (visited[p]) return;
                if (!isBgPixel(p * 4)) return;
                visited[p] = 1;
                queue[tail++] = p;
              };

              for (let x = 0; x < cw; x++) {
                tryPush(x, 0);
                tryPush(x, ch - 1);
              }
              for (let y = 0; y < ch; y++) {
                tryPush(0, y);
                tryPush(cw - 1, y);
              }

              while (head < tail) {
                const p = queue[head++];
                d[p * 4 + 3] = 0;
                const x = p % cw;
                const y = Math.floor(p / cw);
                tryPush(x + 1, y);
                tryPush(x - 1, y);
                tryPush(x, y + 1);
                tryPush(x, y - 1);
              }

              // Also strip isolated interior pockets of obvious key color (e.g. between arm & staff)
              for (let p = 0; p < cw * ch; p++) {
                const idx = p * 4;
                if (d[idx + 3] === 0) continue;
                const r = d[idx];
                const g = d[idx + 1];
                const b = d[idx + 2];
                if (resolvedKey === 'green' && g > r + 48 && g > b + 48 && g > 110) {
                  d[idx + 3] = 0;
                } else if (resolvedKey === 'magenta' && r > g + 48 && b > g + 48 && r > 110) {
                  d[idx + 3] = 0;
                }
              }

              // Chroma despill along 1px-2px transparent borders -> darken spill into clean midnight ink
              const alphaCopy = new Uint8Array(cw * ch);
              for (let p = 0; p < cw * ch; p++) alphaCopy[p] = d[p * 4 + 3];

              for (let y = 1; y < ch - 1; y++) {
                for (let x = 1; x < cw - 1; x++) {
                  const p = y * cw + x;
                  if (alphaCopy[p] === 0) continue;
                  const touchesEmpty =
                    alphaCopy[p - 1] === 0 ||
                    alphaCopy[p + 1] === 0 ||
                    alphaCopy[p - cw] === 0 ||
                    alphaCopy[p + cw] === 0;
                  if (!touchesEmpty) continue;
                  const idx = p * 4;
                  const r = d[idx];
                  const g = d[idx + 1];
                  const b = d[idx + 2];
                  if (resolvedKey === 'green' && g > Math.max(r, b) + 12) {
                    if (g > 155 && Math.max(r, b) < 95) {
                      d[idx + 3] = 0;
                    } else {
                      d[idx] = 16;
                      d[idx + 1] = 19;
                      d[idx + 2] = 35;
                    }
                  } else if (resolvedKey === 'magenta' && Math.min(r, b) > g + 12) {
                    if (Math.min(r, b) > 155 && g < 95) {
                      d[idx + 3] = 0;
                    } else {
                      d[idx] = 16;
                      d[idx + 1] = 19;
                      d[idx + 2] = 35;
                    }
                  }
                }
              }
            }

            const cellCanvas = document.createElement('canvas');
            cellCanvas.width = cw;
            cellCanvas.height = ch;
            const cctx = cellCanvas.getContext('2d');
            cctx.putImageData(imgData, 0, 0);

            // Compute tight opaque bounding box ignoring sparse border dust via row/col pixel count >= 2
            let minX = cw;
            let minY = ch;
            let maxX = -1;
            let maxY = -1;
            for (let y = 0; y < ch; y++) {
              let rowCount = 0;
              for (let x = 0; x < cw; x++) {
                if (d[(y * cw + x) * 4 + 3] > 20) {
                  rowCount++;
                  if (x < minX) minX = x;
                  if (x > maxX) maxX = x;
                }
              }
              if (rowCount >= 2) {
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }

            if (align === 'tile' || maxX < minX || maxY < minY) {
              minX = 0;
              minY = 0;
              maxX = cw - 1;
              maxY = ch - 1;
            }

            extracted.push({
              canvas: cellCanvas,
              minX,
              minY,
              bw: maxX - minX + 1,
              bh: maxY - minY + 1,
            });
          }

          // Compute uniform scale across all frames so character never grows/shrinks mid-animation
          const availW = job.frameWidth - pad * 2;
          const availH = job.frameHeight - pad * 2;
          let uniformScale = Infinity;
          for (const item of extracted) {
            const sc = Math.min(availW / item.bw, availH / item.bh);
            if (sc < uniformScale) uniformScale = sc;
          }
          if (!Number.isFinite(uniformScale) || uniformScale <= 0) uniformScale = 1;

          const outCanvas = document.createElement('canvas');
          outCanvas.width = job.frameWidth * extracted.length;
          outCanvas.height = job.frameHeight;
          const octx = outCanvas.getContext('2d');
          octx.imageSmoothingEnabled = job.pixelated === false;
          octx.imageSmoothingQuality = 'high';

          extracted.forEach((item, index) => {
            const frameOffsetX = index * job.frameWidth;
            if (align === 'tile') {
              octx.drawImage(
                item.canvas,
                item.minX,
                item.minY,
                item.bw,
                item.bh,
                frameOffsetX,
                0,
                job.frameWidth,
                job.frameHeight
              );
            } else {
              const drawW = Math.max(1, Math.round(item.bw * uniformScale));
              const drawH = Math.max(1, Math.round(item.bh * uniformScale));
              const dx = frameOffsetX + Math.round((job.frameWidth - drawW) / 2);
              const dy =
                align === 'bottom-center'
                  ? job.frameHeight - pad - drawH
                  : Math.round((job.frameHeight - drawH) / 2);

              octx.drawImage(
                item.canvas,
                item.minX,
                item.minY,
                item.bw,
                item.bh,
                dx,
                dy,
                drawW,
                drawH
              );
            }
          });

          return outCanvas.toDataURL('image/png');
        },
        { dataUrl, job }
      );

      const absOut = path.resolve(job.output);
      await fs.mkdir(path.dirname(absOut), { recursive: true });
      const base64Png = outDataUrl.replace(/^data:image\/png;base64,/, '');
      await fs.writeFile(absOut, Buffer.from(base64Png, 'base64'));
      results.push({ output: absOut, frames: job.cells.length, size: `${job.frameWidth}x${job.frameHeight}` });
    }

    return results;
  } finally {
    await browser.close();
  }
}

const KNOWN_SPRITESHEETS = {
  'heroine-normal-sheet': 'public/assets/characters/heroine/normal/heroine-spritesheet.png',
  'heroine-enraged-sheet': 'public/assets/characters/heroine/enraged/heroine-enraged-spritesheet.png',
  'princess-sheet': 'public/assets/characters/princess/follow/princess-spritesheet.png',
  'gremlin-imp-sheet': 'public/assets/enemies/gremlin-imp-sheet.png',
  'hata-boss-sheet': 'public/assets/bosses/hata/hata-sheet.png',
  'bunny-boss-sheet': 'public/assets/bosses/bunny/bunny-sheet.png',
  'rishi-boss-sheet': 'public/assets/bosses/rishi/rishi-sheet.png',
};

async function readPngSize(filePath) {
  const buf = await fs.readFile(filePath);
  if (buf.length < 24 || buf.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`Invalid PNG file: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

export async function syncAvailableSheets(projectRoot = process.cwd()) {
  const manifest = {};
  for (const [key, relPath] of Object.entries(KNOWN_SPRITESHEETS)) {
    const absPath = path.join(projectRoot, relPath);
    try {
      const { width, height } = await readPngSize(absPath);
      const frameSize = height;
      const frames = Math.max(1, Math.floor(width / frameSize));
      manifest[key] = {
        path: '/' + relPath.replace(/^public\//, ''),
        frameWidth: frameSize,
        frameHeight: frameSize,
        endFrame: frames - 1,
      };
    } catch {
      // Sheet not yet present on disk; procedural hi-bit fallback will render instead
    }
  }
  const outManifest = path.join(projectRoot, 'src/assets/availableSheets.json');
  await fs.writeFile(outManifest, JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const syncMode = process.argv.includes('--sync');
  const cfgIdx = process.argv.indexOf('--config');

  if (cfgIdx !== -1 && process.argv[cfgIdx + 1]) {
    const jobs = JSON.parse(await fs.readFile(path.resolve(process.argv[cfgIdx + 1]), 'utf8'));
    const res = await runStitchJobs(jobs);
    const manifest = await syncAvailableSheets();
    console.log(JSON.stringify({ stitched: res, syncedManifest: manifest }, null, 2));
  } else if (syncMode) {
    const manifest = await syncAvailableSheets();
    console.log(JSON.stringify({ syncedManifest: manifest }, null, 2));
  } else {
    console.error('Usage: node scripts/stitch_sprites.mjs [--config <jobs.json>] [--sync]');
    process.exit(1);
  }
}
