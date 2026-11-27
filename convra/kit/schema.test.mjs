import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { COMPONENTS, validateComposition } from "./schema.mjs";

const comp = (blocks, extra = {}) => ({
  version: 1, size: [1080, 1920], accent: "#FF6A00", background: "#111111",
  footage: { cam: "assets/video/cam.mp4" }, timing: "timing.json", blocks, ...extra,
});

test("a valid composition passes", () => {
  const r = validateComposition(comp([{ component: "glassCard", at: "S:a", until: "E:a", props: { title: "標題", lines: ["一行"] } }]));
  assert.deepEqual(r.errors, []);
  assert.equal(r.ok, true);
});

test("an unknown component is an error", () => {
  const r = validateComposition(comp([{ component: "spinner", at: "S:a", props: {} }]));
  assert.equal(r.ok, false);
  assert.match(r.errors[0], /spinner/);
});

test("a card whose box overlaps the face zone is an error", () => {
  const r = validateComposition(comp([{ component: "glassCard", at: "S:a", props: { title: "x", top: 600 } }]));
  assert.equal(r.ok, false);
  assert.match(r.errors.join(" "), /face/);
});

test("accent must be #RRGGBB", () => {
  assert.equal(validateComposition(comp([], { accent: "red" })).ok, false);
});

test("a malformed anchor is an error", () => {
  const r = validateComposition(comp([{ component: "glassCard", at: "SOON", props: { title: "x" } }]));
  assert.equal(r.ok, false);
  assert.match(r.errors[0], /anchor/);
});

test("anchors accept S/E/C/SEG/numbers with offsets", () => {
  const r = validateComposition(comp([
    { component: "glassCard", at: "C:a:1+0.2", until: "E:b-0.1", props: { title: "x" } },
    { component: "lowerThird", at: "SEG:1", until: 7.5, props: { name: "Mia" } },
  ]));
  assert.deepEqual(r.errors, []);
});

test("every component file is listed in COMPONENTS and vice versa", () => {
  const files = readdirSync(new URL("./components/", import.meta.url)).filter((f) => f.endsWith(".mjs")).map((f) => f.replace(/\.mjs$/, "")).sort();
  assert.deepEqual(files, [...COMPONENTS].sort());
});
