import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../assets/js/app.js", import.meta.url), "utf8");
const studio = await readFile(new URL("../assets/js/code-studio.js", import.meta.url), "utf8");
const chat = await readFile(new URL("../assets/js/chat-experience.js", import.meta.url), "utf8");

test("Mis archivos excludes internal Code Studio objects at query and render time", () => {
  assert.ok(app.includes('.not("storage_path","like",owner+"/code-studio/%")'));
  assert.ok(app.includes('!String(row.storage_path||"").startsWith(owner+"/code-studio/")'));
});

test("Code Studio restores the remote project as the canonical copy", () => {
  assert.match(studio, /const cloudFiles = \{\};/);
  assert.match(studio, /if \(Object\.keys\(cloudFiles\)\.length\) files = cloudFiles;/);
  assert.match(studio, /\.eq\("user_id",owner\)/);
});

test("Code Studio preview remains sandboxed and blocks network access", () => {
  assert.match(studio, /frame\.setAttribute\("sandbox",previewScripts \? "allow-scripts" : ""\)/);
  assert.match(studio, /connect-src 'none'/);
  assert.doesNotMatch(studio, /allow-same-origin/);
});

test("Manual memory reads discard stale responses after an account switch", () => {
  const start = app.indexOf("async function loadMemories()");
  const end = app.indexOf('$("#memory-form")', start);
  assert.ok(start >= 0 && end > start, "memory loader must exist");
  const loader = app.slice(start, end);
  assert.ok(loader.includes("const owner = state.user.id;"));
  assert.ok(loader.includes('.eq("user_id", owner)'));
  assert.match(loader, /if \(state\.user\?\.id !== owner\) return;/);
});

test("Memory writes and status messages stay scoped to the initiating account", () => {
  const start = app.indexOf('$("#memory-form")?.addEventListener("submit"');
  const end = app.indexOf('$("#memory-cancel-edit")?.addEventListener', start);
  assert.ok(start >= 0 && end > start, "memory form handler must exist");
  const handler = app.slice(start, end);
  assert.ok(handler.includes("const owner = state.user.id;"));
  assert.ok(handler.includes("user_id: owner"));
  assert.match(handler, /if \(state\.user\?\.id === owner\) toast/);
});

test("Chat persistence attaches messages and files to the authenticated account", () => {
  assert.match(chat, /user_id:state\.user\.id/);
  assert.match(chat, /\.eq\("user_id",state\.user\.id\)/);
  assert.match(chat, /\.from\("user_files"\)\.update\(\{message_id:messageId\}\)/);
});
