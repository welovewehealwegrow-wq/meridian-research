/**
 * MCP-HUB CODEBASE AUDIT SCRIPT
 * Run from project root: node audit.js
 * Paste the full output back to Claude for analysis.
 */

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const OUT  = [];
const log  = (...a) => OUT.push(a.join(' '));
const sep  = (t='') => log('\n' + '═'.repeat(60) + (t ? ` ${t} ` : ''));
const sub  = (t='') => log('─'.repeat(40) + (t ? ` ${t}` : ''));

// ── CONFIG ────────────────────────────────────────────────────────
const ROOT = process.cwd();
const MAX_FILE_BYTES = 18000; // truncate large files
const SKIP_DIRS  = new Set(['node_modules','.git','dist','build','.next','coverage','.cache','__pycache__']);
const SKIP_EXTS  = new Set(['.png','.jpg','.jpeg','.gif','.ico','.woff','.woff2','.ttf','.eot','.mp3','.mp4','.wav','.bin','.exe','.dll','.node']);
const KEY_FILES  = ['package.json','package-lock.json','.mcp.json','mcp.json','.windsurfrules','AGENTS.md','MCP_SERVER_BIBLE.md','README.md','.env.example'];
const KEY_DIRS   = ['electron','src','systems','core','shaders','ui'];

// ── HELPERS ───────────────────────────────────────────────────────
function fmtSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
  return (bytes/1024/1024).toFixed(2) + ' MB';
}

function readSafe(fp, maxBytes = MAX_FILE_BYTES) {
  try {
    const stat = fs.statSync(fp);
    if (stat.size > maxBytes) {
      const buf = Buffer.alloc(maxBytes);
      const fd  = fs.openSync(fp, 'r');
      fs.readSync(fd, buf, 0, maxBytes, 0);
      fs.closeSync(fd);
      return buf.toString('utf8') + `\n\n... [TRUNCATED — ${fmtSize(stat.size)} total] ...`;
    }
    return fs.readFileSync(fp, 'utf8');
  } catch(e) { return `[READ ERROR: ${e.message}]`; }
}

function walkDir(dir, depth=0, maxDepth=6) {
  if (depth > maxDepth) return [];
  let entries = [];
  try {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      if (item.name.startsWith('.') && item.name !== '.mcp.json' && item.name !== '.windsurfrules' && item.name !== '.env.example') continue;
      if (SKIP_DIRS.has(item.name)) continue;
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        entries.push({ type:'dir', name:item.name, path:full, depth });
        entries = entries.concat(walkDir(full, depth+1, maxDepth));
      } else {
        const ext  = path.extname(item.name).toLowerCase();
        if (SKIP_EXTS.has(ext)) continue;
        try {
          const stat = fs.statSync(full);
          entries.push({ type:'file', name:item.name, path:full, depth, size:stat.size, ext });
        } catch{}
      }
    }
  } catch{}
  return entries;
}

// ── SECTION 1: HEADER ────────────────────────────────────────────
sep('MCP-HUB CODEBASE AUDIT');
log(`Generated : ${new Date().toISOString()}`);
log(`Machine   : ${os.hostname()} (${os.platform()} ${os.arch()})`);
log(`Node      : ${process.version}`);
log(`Root      : ${ROOT}`);

// ── SECTION 2: FILE TREE ─────────────────────────────────────────
sep('FILE TREE');
const allEntries = walkDir(ROOT);
let totalFiles = 0, totalBytes = 0;
allEntries.forEach(e => {
  const indent = '  '.repeat(e.depth);
  if (e.type === 'dir') {
    log(`${indent}📁 ${e.name}/`);
  } else {
    const star = KEY_FILES.includes(e.name) ? ' ◄ KEY' : '';
    log(`${indent}  ${e.name}  [${fmtSize(e.size)}]${star}`);
    totalFiles++; totalBytes += e.size;
  }
});
log(`\nTOTAL: ${totalFiles} files · ${fmtSize(totalBytes)}`);

// ── SECTION 3: PACKAGE.JSON ───────────────────────────────────────
sep('PACKAGE.JSON');
const pkgPath = path.join(ROOT, 'package.json');
if (fs.existsSync(pkgPath)) {
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    log(`Name      : ${pkg.name}`);
    log(`Version   : ${pkg.version}`);
    log(`Main      : ${pkg.main}`);
    log(`Scripts   :\n${Object.entries(pkg.scripts||{}).map(([k,v])=>`  ${k}: ${v}`).join('\n')}`);
    log(`\nDependencies:`);
    Object.entries({...(pkg.dependencies||{}), ...(pkg.devDependencies||{})})
      .forEach(([k,v]) => log(`  ${k}: ${v}`));
  } catch(e) { log('[parse error: '+e.message+']'); }
} else { log('[not found]'); }

// ── SECTION 4: KEY CONFIG FILES ───────────────────────────────────
sep('KEY CONFIG FILES');
['.mcp.json','mcp.json','.windsurfrules','AGENTS.md','MCP_SERVER_BIBLE.md'].forEach(name => {
  const fp = path.join(ROOT, name);
  if (fs.existsSync(fp)) {
    sub(name);
    log(readSafe(fp, 4000));
  }
});

// ── SECTION 5: CORE SOURCE FILES ──────────────────────────────────
sep('CORE SOURCE FILES');

// Priority file list — read these fully
const PRIORITY = [
  'electron/registry.js','electron/registry.ts',
  'electron/mcp-server.js','electron/mcp-server.ts',
  'electron/main.js','electron/main.ts',
  'electron/preload.js','electron/preload.ts',
  'main.js',
  'src/main.js','src/App.jsx','src/App.tsx',
  'systems/agents.js','systems/agents.ts',
  'systems/mesh-districts.js',
  'systems/neuralCore.js',
  'systems/traffic.js',
  'systems/particles.js',
  'systems/timecycle.js',
  'core/scene.js','core/lighting.js','core/environment.js',
  'core/weather.js','core/audio.js',
  'server.js','api.js','backend.js',
];

PRIORITY.forEach(rel => {
  const fp = path.join(ROOT, rel);
  if (fs.existsSync(fp)) {
    sub(rel);
    const content = readSafe(fp);
    log(content);
    log('');
  }
});

// Also scan for any .js/.ts files we might have missed
const codeExts = new Set(['.js','.ts','.jsx','.tsx','.mjs','.cjs']);
const seen = new Set(PRIORITY.map(p => path.join(ROOT, p)));

allEntries.filter(e => e.type === 'file' && codeExts.has(e.ext) && !seen.has(e.path)).forEach(e => {
  const rel = path.relative(ROOT, e.path);
  // Skip deeply nested or tiny files
  if (e.depth > 3) return;
  if (e.size < 100) return;
  sub(rel + `  [${fmtSize(e.size)}]`);
  log(readSafe(e.path));
  log('');
});

// ── SECTION 6: HTML FILES ─────────────────────────────────────────
sep('HTML FILES');
allEntries.filter(e => e.type === 'file' && e.ext === '.html').forEach(e => {
  const rel = path.relative(ROOT, e.path);
  sub(rel + `  [${fmtSize(e.size)}]`);
  // For large HTML, just show structure (first 8000 chars)
  log(readSafe(e.path, 8000));
  log('');
});

// ── SECTION 7: DATABASE STATUS ────────────────────────────────────
sep('DATABASE STATUS');

const DB_PATHS = [
  path.join(os.homedir(), '.mcp-hub', 'registry.db'),
  path.join(ROOT, 'data', 'brain', '.mcp-hub', 'registry.db'),
  path.join(ROOT, 'data', 'registry.db'),
  path.join(ROOT, 'mcp-hub', 'data', 'brain', '.mcp-hub', 'registry.db'),
];

// Also search for any .db files in project
allEntries.filter(e => e.type === 'file' && e.ext === '.db').forEach(e => {
  DB_PATHS.push(e.path);
});

const foundDBs = [...new Set(DB_PATHS)].filter(p => {
  try { fs.statSync(p); return true; } catch{ return false; }
});

if (foundDBs.length === 0) {
  log('No .db files found in expected locations');
} else {
  foundDBs.forEach(dbPath => {
    try {
      const stat = fs.statSync(dbPath);
      log(`\nDB: ${dbPath}`);
      log(`Size: ${fmtSize(stat.size)}  Modified: ${stat.mtime.toISOString()}`);
      // Try to query it
      try {
        const Database = require('better-sqlite3');
        const db = new Database(dbPath, { readonly: true });
        // Tables
        const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
        log(`Tables: ${tables.map(t=>t.name).join(', ')}`);
        // Row counts per table
        tables.forEach(t => {
          try {
            const cnt = db.prepare(`SELECT COUNT(*) as c FROM "${t.name}"`).get();
            log(`  ${t.name}: ${cnt.c} rows`);
          } catch{}
        });
        // Tool samples
        try {
          const tools = db.prepare("SELECT id, name, category, type, use_count, created_at FROM tools ORDER BY id DESC LIMIT 20").all();
          log(`\nLatest 20 tools:`);
          tools.forEach(t => log(`  [${t.id}] ${t.name} (${t.category}/${t.type}) used:${t.use_count||0}`));
        } catch{}
        // FTS check
        try {
          const fts = db.prepare("SELECT COUNT(*) as c FROM tools_fts").get();
          const main = db.prepare("SELECT COUNT(*) as c FROM tools").get();
          log(`\nFTS sync: tools=${main.c} fts=${fts.c} ${main.c===fts.c?'✓ IN SYNC':'⚠ OUT OF SYNC'}`);
        } catch(e) { log(`FTS: ${e.message}`); }
        db.close();
      } catch(e) { log(`[SQLite query failed: ${e.message}]`); }
    } catch(e) { log(`[stat failed: ${e.message}]`); }
  });
}

// ── SECTION 8: JSON BRAIN FILES ───────────────────────────────────
sep('BRAIN FOLDER STATE');
const brainRoots = [
  path.join(ROOT, 'data', 'brain'),
  path.join(ROOT, 'mcp-hub', 'data', 'brain'),
];
brainRoots.forEach(br => {
  if (!fs.existsSync(br)) return;
  log(`\nBrain root: ${br}`);
  const brainEntries = walkDir(br, 0, 3);
  brainEntries.forEach(e => {
    const indent = '  '.repeat(e.depth);
    if (e.type === 'dir') { log(`${indent}📁 ${e.name}/`); }
    else {
      log(`${indent}  ${e.name}  [${fmtSize(e.size)}]`);
      if (e.ext === '.json' && e.size < 3000) {
        try { log(indent + '  ' + readSafe(e.path, 2000).replace(/\n/g,'\n'+indent+'  ')); } catch{}
      }
    }
  });
});

// ── SECTION 9: ENV + PORTS ────────────────────────────────────────
sep('ENVIRONMENT + CONFIG');
['.env','.env.local','.env.example'].forEach(name => {
  const fp = path.join(ROOT, name);
  if (fs.existsSync(fp)) {
    sub(name);
    // Redact values, show keys only
    const lines = fs.readFileSync(fp,'utf8').split('\n');
    lines.forEach(line => {
      if (line.includes('=')) {
        const [k] = line.split('=');
        log(`${k}=[REDACTED]`);
      } else { log(line); }
    });
  }
});

// ── SECTION 10: ISSUES DETECTOR ───────────────────────────────────
sep('AUTOMATED ISSUE DETECTION');
const issues = [];

// Check for duplicate files
const nameCounts = {};
allEntries.filter(e=>e.type==='file').forEach(e => {
  nameCounts[e.name] = (nameCounts[e.name]||[]);
  nameCounts[e.name].push(path.relative(ROOT, e.path));
});
Object.entries(nameCounts).forEach(([name, paths]) => {
  if (paths.length > 1 && ['.js','.ts'].includes(path.extname(name))) {
    issues.push(`DUPLICATE: ${name} found in: ${paths.join(', ')}`);
  }
});

// Check for both .js and .ts versions of same file
allEntries.filter(e=>e.type==='file'&&e.ext==='.ts').forEach(e => {
  const jsVersion = e.path.replace(/\.ts$/,'.js');
  if (fs.existsSync(jsVersion)) {
    issues.push(`TS+JS COLLISION: ${path.relative(ROOT,e.path)} AND ${path.relative(ROOT,jsVersion)}`);
  }
});

// Check for known orphan patterns
const orphanPatterns = ['devlog.js','devlog.ts','living-library','sqlite-bridge','manifest_compliant'];
allEntries.filter(e=>e.type==='file').forEach(e => {
  if (orphanPatterns.some(p => e.name.includes(p))) {
    issues.push(`LIKELY ORPHAN: ${path.relative(ROOT, e.path)} [${fmtSize(e.size)}]`);
  }
});

// Check DB path consistency
const regFiles = allEntries.filter(e=>e.type==='file'&&(e.name==='registry.js'||e.name==='registry.ts'));
regFiles.forEach(e => {
  const content = readSafe(e.path, 5000);
  if (content.includes('LIKE')) issues.push(`SEARCH BUG: ${path.relative(ROOT,e.path)} uses LIKE — should use FTS5 MATCH`);
  if (content.includes('Date.now()')) issues.push(`DATETIME BUG: ${path.relative(ROOT,e.path)} uses Date.now() for timestamps`);
});

if (issues.length === 0) {
  log('No automated issues detected ✓');
} else {
  issues.forEach((issue, i) => log(`${i+1}. ${issue}`));
}

// ── OUTPUT ────────────────────────────────────────────────────────
sep('END OF AUDIT');
log(`Total output: ${OUT.join('\n').length} characters`);
log('Paste this entire output to Claude for analysis.');

console.log(OUT.join('\n'));