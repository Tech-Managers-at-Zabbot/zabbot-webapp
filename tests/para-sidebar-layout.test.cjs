const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const page = fs.readFileSync(
  path.join(__dirname, "../app/premium/pronounce-with-para/page.tsx"),
  "utf8",
);

test("Pàrà desktop list has a visible, vertical scroll region", () => {
  assert.match(page, /max-h-\[calc\(100dvh-12rem\)\]/);
  assert.match(page, /overflow-y-auto overscroll-contain/);
  assert.doesNotMatch(page, /h-\[calc\(100vh-400px\)\]/);
  assert.doesNotMatch(page, /text-white no-scrollbar/);
});

test("Pàrà layout adapts desktop sidebar and mobile horizontal list", () => {
  assert.match(page, /flex-col lg:flex-row lg:items-start/);
  assert.match(page, /lg:sticky lg:top-4/);
  assert.match(page, /className="w-full min-w-0 pl-10/);
  assert.match(page, /min-w-0 flex-1 p-2 sm:p-4/);
  assert.match(page, /overflow-x-auto overflow-y-hidden scroll-smooth/);
});

test("Pàrà scoring and chart component remain unmodified by layout fix", () => {
  assert.match(page, /<SelectedPwpScreen key=\{selectedPwpItem.id\} data=\{selectedPwpItem\} \/>/);
});
