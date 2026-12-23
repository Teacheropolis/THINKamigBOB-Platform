import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mountDashboard } from "../../platform/scripts/teacher-dashboard.mjs";

function fixture(sparkEnabled = true) {
  class Element {
    constructor() { this.children = []; this.dataset = {}; this.attrs = {}; this.hidden = true; }
    append(el) { this.children.push(el); }
    replaceChildren() { this.children = []; }
    setAttribute(name, val) { this.attrs[name] = val; }
    addEventListener() {}
    focus() { this.focused = true; }
    scrollIntoView() { this.scrolled = true; }
    after() {}
    click() { this.clicked = true; this.onclick?.(); }
    get textContent() { return this._label ?? this.children.map(el => el.textContent).join(""); }
    set textContent(value) { this._label = value; }
  }
  const nodes = new Map();
  const node = sel => {
    if (!nodes.has(sel)) nodes.set(sel, new Element());
    return nodes.get(sel);
  };
  const root = { querySelector: sel => !sparkEnabled && sel === '#quick-assign [data-tb-go="spark"]' ? null : node(sel) };
  node("[data-my-tools]").querySelector = node;
  node("[data-my-tools]").closest = node;
  return { root, node, Element };
}

test("recovered metallic navigation uses live panels, hides optional Spark, preserves routes", t => {
  const f = fixture();
  const selectWork = t.mock.fn();
  const setGlobals = ({Element}) => {
    globalThis.document = { createElement: () => new Element() };
    globalThis.HTMLDetailsElement = class extends Element {};
  };
  t.after(() => { delete globalThis.document; delete globalThis.HTMLDetailsElement; });
  setGlobals(f);
  mountDashboard(f.root, "teacher", "class-a", selectWork);
  const nav = f.node("[data-areas]");
  const jumps = f.node("[data-dashboard-jumps]");
  assert.deepEqual(nav.children.map(e => e.textContent), ["Student Platform", "Class Display", "Teacher Data"]);
  assert.deepEqual(jumps.children.map(e => e.textContent), ["Today’s Spark", "The Thinkery", "Evidence Vault", "Looksee"]);
  assert.equal(nav.children[0].attrs["aria-pressed"], "true");
  assert.equal(jumps.hidden, false);
  jumps.children[0].click();
  assert.equal(f.node('#teacher-mission-briefing [data-action="open-class-readiness"]').clicked, true);
  jumps.children[1].click();
  assert.equal(f.node('#quick-assign .tb-tabs [data-tb-go="core"]').clicked, true);
  jumps.children[3].click();
  assert.equal(f.node("#teacher-mission-captains-log").hidden, false);
  jumps.children[2].click();
  assert.equal(jumps.hidden, true);
  assert.equal(nav.children[2].attrs["aria-pressed"], "true");
  assert.equal(f.node("#teacher-mission-data").hidden, false);
  assert.equal(f.node("#teacher-mission-data").scrolled, true);
  assert.deepEqual(selectWork.mock.calls.at(-1).arguments, ["evidence"]);
  nav.children[1].click();
  assert.equal(f.node("#teacher-display-choices").hidden, false);
  assert.equal(f.node("#teacher-mission-data").hidden, true);
  assert.equal(f.node("[data-shortcuts]").children.find(e => e.textContent === "Whiteboard").dataset.action, "open-whiteboard");
  nav.children[0].click();
  assert.equal(jumps.hidden, false);
  assert.equal(f.node("#teacher-mission-workshop").hidden, false);
  const second = fixture(false);
  setGlobals(second);
  mountDashboard(second.root, "teacher", "class-b", () => {});
  assert.deepEqual(second.node("[data-dashboard-jumps]").children.map(e => e.dataset.jump), ["think", "vault", "look"]);
});

test("deployed styles and source include the recovered metallic controls", () => {
  const css = readFileSync(new URL("../../platform/styles/platform.css", import.meta.url), "utf8");
  assert.match(css, /--base:#18595b;--edge:#09373a;--rim:#78aba1/);
  assert.match(css, /--face:#d6bb80;--rim:#ffedbb/);
  assert.match(css, /radial-gradient\(circle at 36% 28%/);
  assert.match(css, /\[data-dashboard-nav\].*prefers-reduced-motion|@media\(prefers-reduced-motion:reduce\)\{\[data-my-tools\] \[data-dashboard-nav\]/);
  assert.equal(css, readFileSync(new URL("../../public-site/platform/styles/platform.css", import.meta.url), "utf8"));
});
