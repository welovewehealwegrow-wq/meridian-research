/**
 * MERIDIAN Registry JSON Export
 * Dumps all brain domains as flat JSON files for portability and inspection.
 * Run: node brain/export-registry.js
 */

const fs = require('fs');
const path = require('path');
const r = require('../../electron/registry.js');

const DATA_DIR = path.resolve(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const timestamp = new Date().toISOString();

// ─── TOOLS ───
const tools = r.getAllTools().map(t => ({
  id: t.id, name: t.name, description: t.description,
  category: t.category, type: t.type, tags: t.tags,
  content: t.content ? t.content.substring(0, 500) : '',
  use_count: t.use_count, created_at: t.created_at, updated_at: t.updated_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'tools.json'), JSON.stringify({ schema_version: 2, timestamp, count: tools.length, tools }, null, 2));
console.log(`✓ tools.json — ${tools.length} tools`);

// ─── KNOWLEDGE ───
const knowledge = r.getKnowledgeNotes().map(n => ({
  id: n.id, title: n.title, content: n.content ? n.content.substring(0, 300) : '',
  source: n.source, tags: n.tags, created_at: n.created_at, updated_at: n.updated_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'knowledge.json'), JSON.stringify({ schema_version: 2, timestamp, count: knowledge.length, notes: knowledge }, null, 2));
console.log(`✓ knowledge.json — ${knowledge.length} notes`);

// ─── DECISIONS ───
const decisions = r.getDecisions().map(d => ({
  id: d.id, title: d.title, context: d.context, decision: d.decision,
  consequences: d.consequences, confidence: d.confidence, status: d.status,
  tags: d.tags, created_at: d.created_at, updated_at: d.updated_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'decisions.json'), JSON.stringify({ schema_version: 2, timestamp, count: decisions.length, decisions }, null, 2));
console.log(`✓ decisions.json — ${decisions.length} decisions`);

// ─── PROJECTS ───
const projects = r.getProjects().map(p => ({
  id: p.id, name: p.name, description: p.description,
  status: p.status, tags: p.tags, linked_tools: p.linked_tools,
  created_at: p.created_at, updated_at: p.updated_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'projects.json'), JSON.stringify({ schema_version: 2, timestamp, count: projects.length, projects }, null, 2));
console.log(`✓ projects.json — ${projects.length} projects`);

// ─── CAPTURES ───
const captures = r.getCaptures().map(c => ({
  id: c.id, content: c.content ? c.content.substring(0, 300) : '',
  source: c.source, status: c.status, tags: c.tags, created_at: c.created_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'captures.json'), JSON.stringify({ schema_version: 2, timestamp, count: captures.length, captures }, null, 2));
console.log(`✓ captures.json — ${captures.length} captures`);

// ─── DEVLOG ───
const devlog = r.getDevlogEntries(200).map(d => ({
  id: d.id, date: d.date, summary: d.summary,
  details: d.details ? d.details.substring(0, 300) : '',
  tags: d.tags, session_id: d.session_id, created_at: d.created_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'devlog.json'), JSON.stringify({ schema_version: 2, timestamp, count: devlog.length, entries: devlog }, null, 2));
console.log(`✓ devlog.json — ${devlog.length} entries`);

// ─── PROTOCOLS ───
const protocols = r.getProtocols().map(p => ({
  id: p.id, name: p.name, description: p.description,
  steps: p.steps, required_tools: p.required_tools,
  tags: p.tags, created_at: p.created_at, updated_at: p.updated_at,
}));
fs.writeFileSync(path.join(DATA_DIR, 'protocols.json'), JSON.stringify({ schema_version: 2, timestamp, count: protocols.length, protocols }, null, 2));
console.log(`✓ protocols.json — ${protocols.length} protocols`);

// ─── COMBINED BRAIN MANIFEST ───
const manifest = {
  schema_version: 2,
  name: 'MERIDIAN Brain Registry',
  exported_at: timestamp,
  domains: {
    tools: tools.length,
    knowledge: knowledge.length,
    decisions: decisions.length,
    projects: projects.length,
    captures: captures.length,
    devlog: devlog.length,
    protocols: protocols.length,
  },
  total: tools.length + knowledge.length + decisions.length + projects.length + captures.length + devlog.length + protocols.length,
};
fs.writeFileSync(path.join(DATA_DIR, 'brain.json'), JSON.stringify(manifest, null, 2));
console.log(`\n✓ brain.json — ${manifest.total} total records across 7 domains`);
console.log(`Data directory: ${DATA_DIR}`);
