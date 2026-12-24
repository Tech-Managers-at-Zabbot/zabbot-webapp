// NAV-02: check the actual dashboard markup and existing opaque flyout panel.
// The mobile trigger precedes the greeting in DOM order; equal z-index values
// let the later greeting paint above the flyout, even with a high inner z-index.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
function parse(file) {
  return ts.createSourceFile(file, readFileSync(path.join(root, file), "utf8"),
    ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
const dashboard = parse("app/user-dashboard/page.tsx");
const menu = parse("components/dashboard/SettingsBreadcrumb.tsx");
function findAll(root, predicate) {
  const matches = [];
  function visit(node) {
    if (predicate(node)) matches.push(node);
    ts.forEachChild(node, visit);
  }
  visit(root);
  return matches;
}
function classes(node) {
  if (!ts.isJsxElement(node)) return [];
  const attribute = node.openingElement.attributes.properties.find(
    p => ts.isJsxAttribute(p) && p.name.getText() === "className"
  );
  return attribute && ts.isStringLiteral(attribute.initializer)
    ? attribute.initializer.text.trim().split(/\s+/) : [];
}
function zIndex(node) {
  const values = classes(node).filter(c => /^z-\d+$/.test(c));
  assert.ok(values.length <= 1, "stacking level must not be ambiguous");
  return values.length ? Number(values[0].slice(2)) : 0;
}
function wrapperWithToken(token) {
  const matches = findAll(dashboard, n => ts.isJsxElement(n) &&
    classes(n).includes(token) &&
    n.children.some(c => ts.isJsxSelfClosingElement(c) &&
      c.tagName.getText() === "SettingsBreadcrumb"));
  assert.equal(matches.length, 1);
  return matches[0];
}

test("mobile settings wrapper stacks strictly above the greeting row within the shared header", () => {
  const mobile = wrapperWithToken("lg:hidden");
  const row = mobile.parent;
  const header = row.parent;
  assert.ok(ts.isJsxElement(row) && ts.isJsxElement(header));
  assert.ok(classes(mobile).includes("relative"), "wrapper must establish positioning");
  const greetings = header.children.filter(n => ts.isJsxElement(n) &&
    n.getText().includes('getPageText("learn_speak_belong")'));
  assert.equal(greetings.length, 1);
  assert.ok(zIndex(mobile) > zIndex(greetings[0]), "later greeting must paint below menu");
  assert.equal(zIndex(header), 40, "existing header stacking boundary is preserved");
});

test("desktop trigger remains in its original responsive wrapper; flyout keeps a solid background", () => {
  const desktop = wrapperWithToken("lg:flex");
  assert.deepEqual(classes(desktop), ["hidden", "lg:flex", "mt-1"]);
  const panels = findAll(menu, n => ts.isJsxElement(n) &&
    classes(n).includes("absolute") && classes(n).includes("right-0"));
  assert.equal(panels.length, 1);
  assert.ok(classes(panels[0]).includes("bg-white"));
  assert.ok(!classes(panels[0]).some(c => /(^|:)(opacity-|bg-opacity-|bg-white\/)/.test(c)));
});
