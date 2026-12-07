// Built-in OrcaSlicer/3D-printing knowledge base.
// Shipped as JSON so any agent can look up facts instead of guessing.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const KNOWLEDGE_FILE = path.join(here, "..", "knowledge", "orca-knowledge.json");

let cache = null;

function load() {
  if (!cache) {
    const raw = JSON.parse(fs.readFileSync(KNOWLEDGE_FILE, "utf8"));
    cache = Array.isArray(raw.entries) ? raw : { entries: [] };
  }
  return cache;
}

export function knowledgeFile() {
  return KNOWLEDGE_FILE;
}

export function knowledgeTopics() {
  return {
    file: KNOWLEDGE_FILE,
    updated: load().updated,
    count: load().entries.length,
    topics: load().entries.map((e) => ({ id: e.id, title: e.title, tags: e.tags || [] })),
  };
}

/**
 * Look up knowledge by exact topic id, or search title/tags/text.
 * Returns full entries so the agent gets the context, not just a snippet.
 */
export function knowledgeSearch({ topic = "", query = "", limit = 5 } = {}) {
  const entries = load().entries;
  const max = Math.max(1, Math.min(20, Math.floor(Number(limit)) || 5));
  const topicText = String(topic || "").toLowerCase();

  if (topicText) {
    const exact = entries.find((e) => e.id.toLowerCase() === topicText);
    if (exact) return { mode: "topic", count: 1, entries: [exact] };
  }

  const q = String(query || topic || "").trim().toLowerCase();
  if (!q) {
    return { mode: "list", count: entries.length, entries: entries.slice(0, max) };
  }

  const words = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const entry of entries) {
    const haystack = [entry.id, entry.title, ...(entry.tags || []), entry.text].join(" ").toLowerCase();
    let score = 0;
    for (const word of words) if (haystack.includes(word)) score += 1;
    if (entry.id.toLowerCase().includes(q)) score += 3;
    if (entry.title.toLowerCase().includes(q)) score += 2;
    if ((entry.tags || []).some((t) => t.toLowerCase() === q)) score += 2;
    if (score > 0) scored.push({ score, entry });
  }
  scored.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
  return { mode: "search", query: q, count: scored.length, entries: scored.slice(0, max).map((s) => s.entry) };
}
