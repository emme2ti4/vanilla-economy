// Builds the data pack into dist/Vanilla-Economy (folder) and dist/Vanilla-Economy-<version>.zip.
//   node build.mjs
// One zip covers every game version in TARGETS: the oldest one is the base pack, and each
// newer one is a pack-format overlay that holds only the files that differ (new items,
// prices, shop pages). Needs the reference data of every target, read from your Minecraft
// install with `MC_VERSION=<version> node tools/extract.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, MC_VERSION } from './tools/mc.mjs';
import { zipDir } from './tools/zip.mjs';
import { Pack, writeFiles } from './src/lib/pack.mjs';
import { buildCatalog, loadVanilla } from './src/catalog/catalog.mjs';
import base, { finalize } from './src/modules/base.mjs';
import db from './src/modules/db.mjs';
import shop from './src/modules/shop.mjs';
import income from './src/modules/income.mjs';

export const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
export const DIST = process.env.VE_DIST ? path.resolve(process.env.VE_DIST) : path.join(ROOT, 'dist');
export const PACK_DIR = path.join(DIST, 'Vanilla-Economy');
export const ZIP_NAME = `Vanilla-Economy-${VERSION}.zip`;

// Game versions the zip supports, oldest first, one per data pack format.
export const TARGETS = ['26.1', '26.2', '26.3', '26.4.1'];

// Realms only runs worlds whose data packs add no registry content: any dialog, worldgen,
// variant, etc. marks the world as "experimental settings". Allow only functions.
const ALLOWED = [/^data\/[a-z0-9_.-]+\/function\/.+\.mcfunction$/, /^data\/minecraft\/tags\/function\/[a-z0-9_]+\.json$/];

// Runs every module against one game version's data.
function compile(mc, stamp) {
  const van = loadVanilla(mc);
  const cat = buildCatalog(van);
  if (cat.errors.length) {
    for (const e of cat.errors) console.error(`catalog error (${mc}): ${e}`);
    throw new Error(`${cat.errors.length} catalog error(s) for ${mc}`);
  }
  const format = van.version.pack_version.data_major;
  const pack = new Pack({ version: VERSION, stamp, format });
  const consts = new Set();
  const ctx = {
    pack, cat, consts,
    F: (name, text) => pack.fn(name, text),
    K: (n) => { consts.add(n); return `#${n} ve.c`; },
    finalizers: [],
  };
  for (const m of [base, db, shop, income]) m(ctx);
  const { missing } = finalize(ctx);
  if (missing.length) {
    for (const m of missing) console.error(`missing function (${mc}): ${m}`);
    throw new Error(`${missing.length} unresolved function reference(s) for ${mc}`);
  }
  const files = pack.contents();
  for (const file of files.keys()) {
    if (!ALLOWED.some((re) => re.test(file))) throw new Error(`"${file}" would mark worlds as experimental and break Realms; only functions and function tags are allowed`);
  }
  return { mc, format, cat, pack, ctx, files };
}

export async function build({ quiet = false } = {}) {
  const log = quiet ? () => {} : console.log;
  const stamp = `${VERSION}-${Date.now().toString(36)}`;
  const builds = TARGETS.map((mc) => compile(mc, stamp));
  const [first, ...newer] = builds;
  const newest = builds.at(-1);

  // A base price for an item that only newer versions have is expected on the older ones.
  for (const b of builds) {
    for (const w of b.cat.warnings) {
      const m = w.match(/unknown item "([a-z0-9_]+)"/);
      if (b !== newest && m && newest.cat.van.ids.includes(m[1])) continue;
      log(`warning (${b.mc}): ${w}`);
    }
  }

  // Base = oldest target. Overlay i covers the formats after the previous target up to its own,
  // so a world loads the base plus at most one overlay. Overlays can't delete files: functions
  // that only the base has stay in the pack, unused, since nothing newer calls them.
  const files = new Map(first.files);
  const overlays = [];
  newer.forEach((b, i) => {
    const prev = builds[i];
    if (b.format <= prev.format) throw new Error(`${b.mc} has the same data pack format as ${prev.mc} (${b.format}); keep only one of them in TARGETS`);
    const dir = `mc${b.mc.split('.').slice(0, 2).join('_')}`;
    let changed = 0;
    for (const [rel, text] of b.files) {
      if (first.files.get(rel) === text) continue;
      files.set(`${dir}/${rel}`, text);
      changed++;
    }
    overlays.push({ directory: dir, min_format: prev.format + 1, max_format: b.format });
    b.overlay = { dir, changed };
  });
  files.set('pack.mcmeta', `${JSON.stringify({
    pack: {
      description: [{ text: 'Vanilla Economy ', color: 'gold' }, { text: `v${VERSION}`, color: 'yellow' }, { text: ' - chest shop & earnings', color: 'gray' }],
      min_format: first.format,
      max_format: newest.format,
    },
    ...(overlays.length ? { overlays: { entries: overlays } } : {}),
  }, null, 2)}\n`);

  writeFiles(PACK_DIR, files);
  for (const f of fs.readdirSync(DIST)) if (/^Vanilla-Economy-.*\.zip$/.test(f)) fs.rmSync(path.join(DIST, f));
  const zipFile = path.join(DIST, ZIP_NAME);
  const n = zipDir(PACK_DIR, zipFile);
  fs.writeFileSync(path.join(DIST, 'build.json'), JSON.stringify({
    stamp, version: VERSION, zip: ZIP_NAME,
    games: Object.fromEntries(builds.map((b) => [b.mc, { format: b.format, items: b.cat.items.length, overlay: b.overlay ? b.overlay.dir : null }])),
  }, null, 2));
  log(`Built Vanilla Economy ${VERSION} -> dist/${ZIP_NAME} (${n} files)`);
  for (const b of builds) {
    log(`  ${b.mc.padEnd(7)} format ${b.format}: ${b.cat.items.length} shop items, ${b.pack.functions.size} functions, ${b.pack.objectives.length} objectives${b.overlay ? `, overlay ${b.overlay.dir}/ with ${b.overlay.changed} changed files` : ' (base)'}`);
  }

  // What a server running MC_VERSION loads (used by the tests).
  let cur = builds.find((b) => b.mc === MC_VERSION);
  if (!cur) {
    const fmt = loadVanilla(MC_VERSION).version.pack_version.data_major;
    cur = builds.find((b, i) => fmt <= b.format && (i === 0 ? fmt === b.format : fmt > builds[i - 1].format));
    if (!cur) throw new Error(`Minecraft ${MC_VERSION} (format ${fmt}) is outside the supported formats ${first.format}-${newest.format}`);
  }
  return { pack: cur.pack, cat: cur.cat, ctx: cur.ctx, mc: cur.mc, stamp, zipFile, builds };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'build.mjs')) {
  build().catch((e) => { console.error(`BUILD FAILED: ${e.message}`); process.exit(1); });
}
