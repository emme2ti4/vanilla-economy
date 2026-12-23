// In-memory data pack: modules register functions, objectives, config values,
// settings and JSON files; contents() lists every file it would write.
import fs from 'node:fs';
import path from 'node:path';

export const NS = 'vanilla_economy';

function clean(text) {
  return String(text).split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length).join('\n');
}

export class Pack {
  constructor({ version, stamp, format }) {
    this.version = version;
    this.stamp = stamp;
    this.format = format;
    this.functions = new Map();
    this.files = new Map();
    this.objectives = [];
    this.config = [];
    this.hooks = { load: [], tick: [], t10_first: [], t10: [], second: [], second_global: [], join: [], first_join: [], session_start: [], session_end: [], uninstall: [], selftest: [] };
  }

  // --- functions -----------------------------------------------------------
  fn(name, text) {
    if (this.functions.has(name)) throw new Error(`duplicate function ${name}`);
    this.functions.set(name, clean(text));
  }
  hook(name, text) {
    if (!this.hooks[name]) throw new Error(`unknown hook ${name}`);
    this.hooks[name].push(clean(text));
  }
  json(file, data) {
    if (this.files.has(file)) throw new Error(`duplicate file ${file}`);
    this.files.set(file, `${JSON.stringify(data, null, 2)}\n`);
  }

  // --- scoreboard ----------------------------------------------------------
  objective(name, criteria = 'dummy', display = null) {
    if (name.length > 0 && this.objectives.find((o) => o.name === name)) throw new Error(`duplicate objective ${name}`);
    this.objectives.push({ name, criteria, display });
    return name;
  }
  // world setting stored as a score on a fake player in ve.cfg
  setting(key, def, meta = null) {
    if (this.config.find((c) => c.key === key)) throw new Error(`duplicate setting ${key}`);
    this.config.push({ key, def, meta });
    return `#${key} ve.cfg`;
  }

  // --- output --------------------------------------------------------------
  // relative path -> file text (without pack.mcmeta, which the build writes)
  contents() {
    const out = new Map();
    const nl = (t) => (t.endsWith('\n') ? t : `${t}\n`);
    for (const [name, text] of this.functions) out.set(`data/${NS}/function/${name}.mcfunction`, nl(text));
    for (const [file, text] of this.files) out.set(file, nl(text));
    return out;
  }
}

// Writes a pack folder from a path -> text map.
export function writeFiles(dir, files) {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [rel, text] of files) {
    const f = path.join(dir, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  }
}
