// In-game playtest helper. `npm test` checks the pack's logic; this is for the few things only the
// real game can show (how Minecraft itself counts statistics, items, menus). It does every server
// side step, so the person (or agent) at the game only has to join and click.
//   node tools/playtest.mjs up                     build, start the server with the pack, make a test spot
//   node tools/playtest.mjs kit [player]           survival tools and blocks to place, then aim
//   node tools/playtest.mjs aim [block] [player]   clear drops, mend the floor, put [block] (placed by the
//                                                  server, so it counts as natural) in the target cell, aim
//   node tools/playtest.mjs score [player]         wallet, fraction and placement debt
//   node tools/playtest.mjs run <command>          any console command
//   node tools/playtest.mjs down                   stop the server
// Join from the game: Multiplayer → Direct Connection → 127.0.0.1:25591. [player] defaults to the
// only player online. MC_VERSION picks the game version (default 26.3), as for the other tools.
// The player stands on a stone floor looking down at the target cell two blocks ahead: a left click
// breaks the block there, a right click with a block in hand places one there.
import { execFileSync } from 'node:child_process';
import { ROOT, MC_VERSION } from './mc.mjs';
import { full, down, connect } from './server.mjs';

const SPOT = 'tp {p} 22.5 100 22.5 0 39';
const TARGET = '22 100 24';
const FLOOR = 'fill 16 99 16 28 99 28 minecraft:stone';
const TOOL = (id) => `minecraft:${id}[enchantments={efficiency:5}]`;
const KIT = [
  ['hotbar.0', TOOL('netherite_axe')],
  ['hotbar.1', 'minecraft:oak_log 16'],
  ['hotbar.2', TOOL('netherite_shovel')],
  ['hotbar.3', 'minecraft:dirt 16'],
  ['hotbar.4', TOOL('netherite_pickaxe')],
  ['hotbar.5', 'minecraft:ancient_debris 4'],
  ['hotbar.6', 'minecraft:netherite_pickaxe[enchantments={silk_touch:1}]'],
  ['hotbar.7', 'minecraft:diamond_ore 4'],
];
const FAILED = /Unknown|Incorrect|Invalid|Expected|No player was found|Can't|cannot/i;

async function rcon(commands, { quiet = false } = {}) {
  const r = await connect();
  try {
    const out = [];
    for (const c of commands) {
      const res = (await r.cmd(c)).trim();
      out.push(res);
      if (!quiet || FAILED.test(res)) console.log(`> ${c}${res ? `\n  ${res}` : ''}`);
    }
    return out;
  } finally { r.close(); }
}

async function player(name) {
  const [list] = await rcon(['list'], { quiet: true });
  const online = (list.split(':')[1] || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (name) {
    if (!online.includes(name)) throw new Error(`${name} is not on the server. Online: ${online.join(', ') || 'nobody'}`);
    return name;
  }
  if (online.length !== 1) throw new Error(`Name the player: ${online.length} online (${online.join(', ') || 'nobody yet, join first'})`);
  return online[0];
}

async function score(p) {
  const [bal, frac, all] = await rcon([
    `scoreboard players get ${p} ve.bal`, `scoreboard players get ${p} ve.frac`, `scoreboard players list ${p}`,
  ], { quiet: true });
  const num = (s) => (s.match(/has (-?\d+)/) || [])[1] ?? '?';
  const pending = [...all.matchAll(/\[(ve\.used\.[a-z_]+)\]: (-?\d+)/g)].filter((m) => m[2] !== '0').map((m) => `${m[1]}=${m[2]}`);
  // the placement debt is shared by the world: #<id> in ve.debt
  const ids = [...all.matchAll(/\[ve\.used\.([a-z_]+)\]/g)].map((m) => m[1]);
  const debts = await rcon(ids.map((id) => `scoreboard players get #${id} ve.debt`), { quiet: true });
  const owed = ids.map((id, i) => [id, num(debts[i])]).filter(([, v]) => v !== '0' && v !== '?').map(([id, v]) => `debt ${id}=${v}`);
  const extra = [...pending, ...owed];
  console.log(`${p}: wallet ${num(bal)}, fraction ${num(frac)}/10${extra.length ? `, ${extra.join(', ')}` : ''}`);
}

async function aim(p, block) {
  await rcon([
    'kill @e[type=item]', `${FLOOR} replace minecraft:air`,
    ...(block ? [`setblock ${TARGET} minecraft:${block.replace(/^minecraft:/, '')}`] : []),
    SPOT.replace('{p}', p),
  ], { quiet: true });
}

async function main() {
  const [sub, ...args] = process.argv.slice(2);
  if (sub === 'up') {
    execFileSync(process.execPath, ['build.mjs'], { cwd: ROOT, stdio: 'inherit' });
    const res = await full();
    if (!res.ok) { console.log('The server failed to start (see cache/server/console.log).'); process.exitCode = 1; return; }
    if (res.errors.length) console.log(`${res.errors.length} load error line(s):\n${res.errors.slice(0, 30).join('\n')}`);
    await rcon([
      'whitelist off', 'forceload add 16 16 31 31', FLOOR, 'fill 16 100 16 28 106 28 minecraft:air',
      'setworldspawn 22 100 22', 'time set noon', 'gamerule advance_time false', 'weather clear',
    ], { quiet: true });
    console.log(`Server ${MC_VERSION} is up with the pack. Join with Direct Connection → 127.0.0.1:25591, then run "kit".`);
  } else if (sub === 'kit') {
    const p = await player(args[0]);
    await rcon([
      `op ${p}`, `clear ${p}`, `gamemode survival ${p}`, `effect give ${p} minecraft:saturation infinite 0 true`,
      ...KIT.map(([slot, item]) => `item replace entity ${p} ${slot} with ${item}`),
    ], { quiet: true });
    await aim(p);
    await score(p);
  } else if (sub === 'aim') {
    const p = await player(args[1]);
    await aim(p, args[0]);
    await score(p);
  } else if (sub === 'score') {
    await score(await player(args[0]));
  } else if (sub === 'run') {
    await rcon([args.join(' ')]);
  } else if (sub === 'down') {
    await down();
    console.log('Server stopped.');
  } else {
    console.log('Usage: node tools/playtest.mjs up | kit [player] | aim [block] [player] | score [player] | run <command> | down');
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
