import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");

test("README has the real install line and no placeholder", () => {
  const md = read("../README.md");
  assert.match(md, /\/plugin marketplace add raymond800108\/convra-plugin/);
  assert.match(md, /\/plugin install convra@convra/);
  assert.doesNotMatch(md, /<Convra plugin 的網址>/);
});

test("marketplace name and plugin name are both convra", () => {
  const market = JSON.parse(read("../../.claude-plugin/marketplace.json"));
  const plugin = JSON.parse(read("../.claude-plugin/plugin.json"));
  assert.equal(market.name, "convra");
  assert.equal(plugin.name, "convra");
  assert.ok(market.plugins.some((p) => p.name === "convra" && p.source === "./convra"));
});

test("plugin.json version matches the newest CHANGELOG heading", () => {
  assert.ok(existsSync(here("../CHANGELOG.md")), "CHANGELOG.md");
  const version = JSON.parse(read("../.claude-plugin/plugin.json")).version;
  const first = read("../CHANGELOG.md").match(/^## \[?v?(\d+\.\d+\.\d+)/m)?.[1];
  assert.equal(first, version);
});

test("plugin.json is 1.1.1 and names the new commands", () => {
  const p = JSON.parse(read("../.claude-plugin/plugin.json"));
  assert.equal(p.version, "1.1.1");
  for (const c of ["/convra:host-reel", "/convra:create", "/convra:host", "/convra:film", "/convra:finish"]) assert.ok(p.description.includes(c), c);
});
