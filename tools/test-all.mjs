// Runs tools/test-server.mjs on every supported game version, several at a time.
//   node tools/test-all.mjs [version...]
// Each version gets its own server folder, ports and build output under cache/test/<version>, so the
// runs can't touch each other or dist/. How many run at once depends on the free memory.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { TARGETS } from '../build.mjs';
import { CACHE, ROOT } from './mc.mjs';

const versions = process.argv.length > 2 ? process.argv.slice(2) : TARGETS;
const GB = 1024 ** 3;
// about 1.5 GB per server, with 2 GB left for everything else
const lanes = Math.max(1, Math.min(versions.length, 4, Math.floor((os.freemem() - 2 * GB) / (1.5 * GB))));

function test(mc) {
  const dir = path.join(CACHE, 'test', mc);
  fs.mkdirSync(dir, { recursive: true });
  const env = {
    ...process.env, MC_VERSION: mc, VE_HEAP: '1G',
    VE_SERVER: path.join(dir, 'server'), VE_DIST: path.join(dir, 'dist'),
    VE_PORT: String(25601 + 2 * versions.indexOf(mc)),
  };
  const start = Date.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'test-server.mjs')], { cwd: ROOT, env });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => {
      spawnSync(process.execPath, [path.join(ROOT, 'tools', 'server.mjs'), 'down'], { cwd: ROOT, env });
      const passed = code === 0 && /checks passed, 0 failed/.test(out);
      const summary = (out.match(/\d+ checks passed, \d+ failed/) || ['did not finish'])[0];
      console.log(`${mc.padEnd(7)} ${passed ? 'ok  ' : 'FAIL'} ${summary} (${Math.round((Date.now() - start) / 1000)} s)`);
      if (!passed) console.log(out.split(/\r?\n/).slice(-45).join('\n'));
      resolve(passed);
    });
  });
}

console.log(`Testing ${versions.join(', ')}, ${lanes} at a time...`);
const queue = [...versions];
const results = [];
await Promise.all(Array.from({ length: lanes }, async () => {
  while (queue.length) results.push(await test(queue.shift()));
}));
if (results.some((r) => !r)) process.exitCode = 1;
