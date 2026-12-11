#!/usr/bin/env node
// Cursor (.cursor/) と Claude Code (.claude/) のルール・スキルを双方向に同期する。
//
//   .cursor/rules/<name>.mdc   <->  .claude/rules/<name>.md   （frontmatter を変換）
//   .cursor/skills/<dir>/**    <->  .claude/skills/<dir>/**   （そのままコピー）
//
// 前回同期時の内容ハッシュを scripts/sync-ai-rules.state.json に残し、
// 変わった側を正として反対側へ反映する。削除も反映する。
// 両側とも変わっていて内容が食い違うときは上書きせず、警告して終了コード 1 を返す。
//
// 使い方: node scripts/sync-ai-rules.mjs   （npm run sync:rules）
// Claude Code / Cursor のフックからファイル編集のたびに呼ばれる。

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STATE_FILE = path.join(ROOT, "scripts/sync-ai-rules.state.json");

const CURSOR_RULES = ".cursor/rules";
const CLAUDE_RULES = ".claude/rules";
const CURSOR_SKILLS = ".cursor/skills";
const CLAUDE_SKILLS = ".claude/skills";

const IGNORED = new Set([".DS_Store", "Thumbs.db"]);

// ---------- frontmatter ----------

// "---\n...\n---\n" を [key, 生の行配列] の並びと本文に分ける
function splitFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { entries: [], body: text };
  const entries = [];
  for (const line of m[1].split(/\r?\n/)) {
    const km = line.match(/^([A-Za-z0-9_-]+):(.*)$/);
    if (km) entries.push([km[1], [line]]);
    else if (entries.length) entries[entries.length - 1][1].push(line);
  }
  return { entries, body: text.slice(m[0].length) };
}

function joinFrontmatter(entries, body) {
  if (!entries.length) return body;
  const lines = entries.flatMap(([, raw]) => raw);
  return `---\n${lines.join("\n")}\n---\n${body}`;
}

function scalar(raw) {
  const v = raw[0].replace(/^[^:]+:/, "").trim();
  return unquote(v);
}

function unquote(v) {
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

// Cursor の globs はカンマ区切り。{a,b} の中のカンマでは分けない
function splitGlobs(value) {
  const out = [];
  let depth = 0;
  let cur = "";
  for (const ch of value) {
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => unquote(s.trim())).filter(Boolean);
}

// Claude の paths は YAML のリスト、インライン配列、または文字列
function parsePaths(raw) {
  const first = raw[0].replace(/^[^:]+:/, "").trim();
  if (first.startsWith("[")) {
    return splitGlobs(first.replace(/^\[|\]$/g, ""));
  }
  if (first) return splitGlobs(first);
  return raw
    .slice(1)
    .map((l) => l.match(/^\s*-\s*(.+)$/))
    .filter(Boolean)
    .map((m) => unquote(m[1].trim()));
}

function cursorRuleToClaude(text) {
  const { entries, body } = splitFrontmatter(text);
  const get = (k) => entries.find(([key]) => key === k)?.[1];
  const alwaysApply = get("alwaysApply") && scalar(get("alwaysApply")) === "true";
  const globs = get("globs") ? splitGlobs(scalar(get("globs"))) : [];

  const out = [];
  for (const [key, raw] of entries) {
    if (key === "alwaysApply") continue;
    if (key === "globs") {
      if (!alwaysApply && globs.length) {
        out.push(["paths", ["paths:", ...globs.map((g) => `  - "${g}"`)]]);
      }
      continue;
    }
    out.push([key, raw]);
  }
  return joinFrontmatter(out, body);
}

function claudeRuleToCursor(text) {
  const { entries, body } = splitFrontmatter(text);
  const pathsRaw = entries.find(([key]) => key === "paths")?.[1];
  const paths = pathsRaw ? parsePaths(pathsRaw) : [];

  const out = [];
  for (const [key, raw] of entries) {
    if (key === "paths") continue;
    out.push([key, raw]);
  }
  if (paths.length) out.push(["globs", [`globs: ${paths.join(",")}`]]);
  out.push(["alwaysApply", [`alwaysApply: ${paths.length ? "false" : "true"}`]]);
  return joinFrontmatter(out, body);
}

// ---------- pairs ----------

function walk(dir) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  const out = [];
  for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
    if (IGNORED.has(ent.name)) continue;
    const rel = path.posix.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(rel));
    else if (ent.isFile()) out.push(rel);
  }
  return out;
}

const identity = (t) => t;

// key -> { cursor, claude, toClaude, toCursor }
function collectPairs(state) {
  const pairs = new Map();
  const addRule = (name) =>
    pairs.set(`rules/${name}`, {
      cursor: `${CURSOR_RULES}/${name}.mdc`,
      claude: `${CLAUDE_RULES}/${name}.md`,
      toClaude: cursorRuleToClaude,
      toCursor: claudeRuleToCursor,
    });
  const addSkill = (rel) =>
    pairs.set(`skills/${rel}`, {
      cursor: `${CURSOR_SKILLS}/${rel}`,
      claude: `${CLAUDE_SKILLS}/${rel}`,
      toClaude: identity,
      toCursor: identity,
    });

  for (const f of walk(CURSOR_RULES)) {
    if (path.posix.dirname(f) === CURSOR_RULES && f.endsWith(".mdc")) addRule(path.posix.basename(f, ".mdc"));
  }
  for (const f of walk(CLAUDE_RULES)) {
    if (path.posix.dirname(f) === CLAUDE_RULES && f.endsWith(".md")) addRule(path.posix.basename(f, ".md"));
  }
  for (const f of walk(CURSOR_SKILLS)) addSkill(path.posix.relative(CURSOR_SKILLS, f));
  for (const f of walk(CLAUDE_SKILLS)) addSkill(path.posix.relative(CLAUDE_SKILLS, f));

  for (const key of Object.keys(state)) {
    if (pairs.has(key)) continue;
    if (key.startsWith("rules/")) addRule(key.slice("rules/".length));
    else if (key.startsWith("skills/")) addSkill(key.slice("skills/".length));
  }
  return pairs;
}

// ---------- io ----------

const hash = (t) => (t == null ? null : createHash("sha256").update(t).digest("hex"));

function read(rel) {
  const abs = path.join(ROOT, rel);
  return fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : null;
}

function write(rel, text) {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

function remove(rel) {
  const abs = path.join(ROOT, rel);
  if (fs.existsSync(abs)) fs.rmSync(abs);
  // 空になったディレクトリを .cursor/skills や .claude/rules の手前まで片付ける
  let dir = path.dirname(abs);
  const stops = [CURSOR_RULES, CLAUDE_RULES, CURSOR_SKILLS, CLAUDE_SKILLS].map((d) => path.join(ROOT, d));
  while (!stops.includes(dir) && dir.startsWith(ROOT) && fs.existsSync(dir)) {
    const rest = fs.readdirSync(dir).filter((n) => !IGNORED.has(n));
    if (rest.length) break;
    fs.rmSync(dir, { recursive: true });
    dir = path.dirname(dir);
  }
}

const mtime = (rel) => fs.statSync(path.join(ROOT, rel)).mtimeMs;

// ---------- main ----------

const state = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) : {};
const nextState = {};
const log = [];
const conflicts = [];

for (const [key, p] of [...collectPairs(state)].sort(([a], [b]) => a.localeCompare(b))) {
  let c = read(p.cursor);
  let k = read(p.claude);
  const prev = state[key];

  const cChanged = prev ? hash(c) !== prev.cursor : c != null;
  const kChanged = prev ? hash(k) !== prev.claude : k != null;

  const fromCursor = () => {
    if (c == null) {
      remove(p.claude);
      k = null;
      log.push(`削除 ${p.claude}`);
    } else {
      k = p.toClaude(c);
      write(p.claude, k);
      log.push(`${p.cursor} -> ${p.claude}`);
    }
  };
  const fromClaude = () => {
    if (k == null) {
      remove(p.cursor);
      c = null;
      log.push(`削除 ${p.cursor}`);
    } else {
      c = p.toCursor(k);
      write(p.cursor, c);
      log.push(`${p.claude} -> ${p.cursor}`);
    }
  };

  if (cChanged && kChanged) {
    const same = c != null && k != null && p.toClaude(c) === k;
    if (same || (c == null && k == null)) {
      // 両側が同じ内容になっているので記録だけ更新する
    } else if (!prev) {
      // 初回で両方ある: 新しい方を正とする
      mtime(p.cursor) >= mtime(p.claude) ? fromCursor() : fromClaude();
    } else {
      conflicts.push(`${p.cursor} と ${p.claude} の両方が変更されています。片方に揃えてから再実行してください。`);
      if (prev) nextState[key] = prev;
      continue;
    }
  } else if (cChanged) {
    fromCursor();
  } else if (kChanged) {
    fromClaude();
  }

  if (c != null || k != null) nextState[key] = { cursor: hash(c), claude: hash(k) };
}

const serialized = JSON.stringify(nextState, null, 2) + "\n";
if (!fs.existsSync(STATE_FILE) || fs.readFileSync(STATE_FILE, "utf8") !== serialized) {
  fs.writeFileSync(STATE_FILE, serialized);
}

if (log.length) console.log(`[sync-ai-rules]\n${log.map((l) => `  ${l}`).join("\n")}`);
if (conflicts.length) {
  console.error(`[sync-ai-rules] 衝突\n${conflicts.map((l) => `  ${l}`).join("\n")}`);
  process.exit(1);
}
