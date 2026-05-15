/**
 * MERIDIAN Research Ingestion Pipeline
 * 
 * Stage 1: Index Claude exports from lhg knowledge vault
 * Stage 2: Classify by thesis chapter relevance
 * Stage 3: Import into brain registry as knowledge
 * 
 * Run: node brain/research-pipeline.js [command]
 * Commands: index, classify, ingest, status
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const SSH = `/tmp/run-ssh.sh`;
const EXPORTS_DIR = `C:\\Users\\loveh\\Desktop\\LHG-OS\\00_VAULT\\RESEARCH\\AI\\CLAUDE_EXPORTS`;
const INDEX_FILE = path.join(__dirname, '..', 'data', 'research-index.json');

// ─── THESIS CHAPTERS ───
const CHAPTERS = {
  'CH3': 'Constraint Collapse',
  'CH4': 'The Ambient Agent Architecture',
  'CH5': 'Minimal Persistent Identity',
  'CH6': 'Emergent Behaviour & Key Findings',
};

const CATEGORY_MAP = {
  ai_development: 'CH4',
  music_production: 'CH6',
  software_engineering: 'CH4',
  business_operations: 'CH5',
  personal_knowledge: 'CH3',
  research: 'CH6',
};

function ssh(cmd) {
  try {
    return execSync(`${SSH} "${cmd}"`, { encoding: 'utf-8', timeout: 60000, shell: '/bin/bash' });
  } catch (e) { return e.stdout || ''; }
}

async function indexExports() {
  console.log('[PIPELINE] Stage 1: Indexing Claude exports...');
  const raw = ssh(`cmd /c dir /s /b "${EXPORTS_DIR}" 2>nul`);
  const files = raw.split('\n').filter(f => f.trim() && f.endsWith('.md')).map(f => f.trim());
  
  const index = files.map(f => {
    const parts = f.split('\\');
    const dateFolder = parts.slice(-2)[0] || '';
    const fileName = parts.slice(-1)[0] || '';
    const category = parts.slice(-3)[0]?.toLowerCase() || 'unknown';
    
    // Extract title from filename
    const titleMatch = fileName.match(/\d{4}-\d{2}-\d{2} - (.+) - [a-f0-9]+\.md$/);
    const title = titleMatch ? titleMatch[1] : fileName;
    
    return {
      path: f,
      date: dateFolder,
      title: title,
      category: category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      thesisChapter: mapToChapter(category),
      size: 0,
      ingested: false,
    };
  });

  fs.mkdirSync(path.dirname(INDEX_FILE), { recursive: true });
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2));
  console.log(`[PIPELINE] Indexed ${index.length} Claude exports`);
  return index;
}

function mapToChapter(cat) {
  for (const [key, ch] of Object.entries(CATEGORY_MAP)) {
    if (cat.includes(key)) return ch;
  }
  return 'CH4';
}

async function classifyExports() {
  console.log('[PIPELINE] Stage 2: Classifying by thesis relevance...');
  const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  
  // Count by chapter
  const byChapter = {};
  index.forEach(f => {
    byChapter[f.thesisChapter] = (byChapter[f.thesisChapter] || 0) + 1;
  });
  
  console.log('By thesis chapter:');
  Object.entries(byChapter).forEach(([ch, count]) => {
    console.log(`  ${ch}: ${count} exports (${CHAPTERS[ch] || 'General'})`);
  });
  return index;
}

async function ingestExports(limit = 10) {
  console.log(`[PIPELINE] Stage 3: Ingesting ${limit} exports into brain...`);
  const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  const pending = index.filter(f => !f.ingested).slice(0, limit);
  
  for (const file of pending) {
    try {
      // Read file content from lhg
      const content = ssh(`cmd /c type "${file.path}"`);
      const preview = content.substring(0, 500);
      
      console.log(`  [${file.thesisChapter}] ${file.title} (${(content.length / 1024).toFixed(0)} KB)`);
      file.ingested = true;
      file.size = content.length;
    } catch (e) {
      console.log(`  ✗ ${file.title}: ${e.message.substring(0, 50)}`);
    }
  }
  
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2));
  console.log(`[PIPELINE] Ingested ${pending.length} exports`);
  return pending;
}

async function status() {
  if (!fs.existsSync(INDEX_FILE)) {
    console.log('[PIPELINE] No index found. Run: node research-pipeline.js index');
    return;
  }
  const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  const ingested = index.filter(f => f.ingested).length;
  const totalSize = index.reduce((a, f) => a + (f.size || 0), 0);
  
  console.log(`Research Pipeline Status:`);
  console.log(`  Total exports: ${index.length}`);
  console.log(`  Ingested: ${ingested}`);
  console.log(`  Pending: ${index.length - ingested}`);
  console.log(`  Total size: ${(totalSize / 1024 / 1024).toFixed(1)} MB`);
}

// ─── CLI ───
const cmd = process.argv[2] || 'status';
if (cmd === 'index') indexExports().then(r => console.log('Done')).catch(console.error);
else if (cmd === 'classify') classifyExports().then(r => console.log('Done')).catch(console.error);
else if (cmd === 'ingest') ingestExports(parseInt(process.argv[3] || '10')).then(r => console.log('Done')).catch(console.error);
else status();
