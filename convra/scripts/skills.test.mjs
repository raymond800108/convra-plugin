// Lint for the plugin's skills and a privacy sweep over everything that ships.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = ["create", "host", "host-reel", "film", "finish", "setup", "edit", "shoot", "carousel", "post"];
const NEW = ["create", "host", "host-reel", "film", "finish"];
const md = (name) => readFileSync(path.join(ROOT, "skills", name, "SKILL.md"), "utf8");

for (const name of SKILLS) {
  test(`${name}: frontmatter has name and a "Use when" description`, () => {
    const m = md(name).match(/^---\n([\s\S]*?)\n---/);
    assert.ok(m, "frontmatter");
    assert.match(m[1], new RegExp(`^name: ${name}$`, "m"));
    assert.match(m[1], /^description: Use (first, )?when/m);
  });

  test(`${name}: every script it mentions exists`, () => {
    const base = path.join(ROOT, "skills", name);
    for (const [, rel] of md(name).matchAll(/<skill base>\/([^"\s`]+\.mjs)/g)) {
      assert.ok(existsSync(path.join(base, rel)), `${name} mentions ${rel}`);
    }
    for (const [, rel] of md(name).matchAll(/<plugin>\/([^"\s`]+\.(?:mjs|md))/g)) {
      assert.ok(existsSync(path.join(ROOT, rel)), `${name} mentions <plugin>/${rel}`);
    }
  });
}

for (const name of SKILLS) {
  test(`${name}: defines <plugin> wherever it uses it (Claude only knows the skill's base directory)`, () => {
    const text = md(name);
    if (text.includes("<plugin>/")) assert.match(text, /`<plugin>` = `<skill base>\/\.\.\/\.\.`/);
  });
}

for (const name of NEW) {
  test(`${name}: says to quote before every charged call`, () => assert.match(md(name), /quote/i));
  test(`${name}: tells the user how to recover from a missing tool`, () => assert.match(md(name), /\/mcp|new conversation|重新連線/));
  test(`${name}: talks Traditional Chinese by default`, () => assert.match(md(name), /Traditional Chinese/));
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    // eval run output is git-ignored and never published (it records local paths)
    if (f === "node_modules" || f.startsWith(".") || p.endsWith(path.join("evals", "results"))) return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test("no private strings anywhere in plugin/", () => {
  const bad = [/annie/i, /\/Users\//, /KIE_API_KEY|api\.kie\.ai|kie_wan|with_kie_env/, /content-archive/, /\.env\.local/, /fourview/i, /@gmail\.com/];
  // /convra:shoot names the server's built-in studio model id `annie` (a public website option, not an identity asset).
  const allow = new Set([path.join(ROOT, "skills", "shoot", "SKILL.md")]);
  const plugin = path.dirname(ROOT);
  for (const f of walk(plugin)) {
    if (!/\.(md|mjs|js|json|html|txt)$/.test(f) || f.endsWith("skills.test.mjs")) continue;
    const text = readFileSync(f, "utf8");
    for (const re of bad) {
      if (allow.has(f) && re.source === "annie") continue;
      assert.doesNotMatch(text, re, `${path.relative(plugin, f)} ~ ${re}`);
    }
  }
});

test("setup: covers both recoveries — reconnect for a missing permission, a new conversation for a stale tool list", () => {
  const text = md("setup");
  assert.match(text, /\/mcp/);
  assert.match(text, /新對話|new conversation/);
});

test("post: a reel with an AI host always carries the disclosure line", () => {
  assert.match(md("post"), /AI 生成的主持人|disclosure/);
});

test("host and film: a proof film never uses the product as a generation reference", () => {
  for (const name of ["host", "film"]) assert.match(md(name), /proof film/i, name);
});

test("host: the voice line is asked and saved with the character", () => {
  assert.match(md("host"), /`voice`/);
});

// An old tool list survives a deploy: missingForPlugin only checks permissions, so it
// can be empty while a tool the skill needs is absent from this conversation.
for (const [name, tool] of [["setup", "convra.host.plan"], ["host-reel", "convra.host.plan"], ["film", "convra.voice.generate"]]) {
  test(`${name}: missingForPlugin empty but ${tool} absent → a new conversation`, () => {
    assert.match(md(name), new RegExp(`\`missingForPlugin\` is empty but \`${tool.replace(/\./g, "\\.")}\``));
  });
}
