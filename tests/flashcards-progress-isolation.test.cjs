const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "../app/flashcards/flash-cards/page.tsx"),
  "utf8",
);

test("flashcard resume uses authenticated learner-specific storage", () => {
  assert.match(source, /const learnerId: string = userDetails\?\.id \|\| ""/);
  assert.match(source, /const key = `\$\{FLASHCARD_STORAGE_KEY\}:\$\{learnerId\}`/);
  assert.match(source, /localStorage\.setItem\(\s*`\$\{FLASHCARD_STORAGE_KEY\}:\$\{learnerId\}`/);
  assert.doesNotMatch(source, /localStorage\.getItem\(FLASHCARD_STORAGE_KEY\)/);
  assert.doesNotMatch(source, /localStorage\.setItem\(\s*FLASHCARD_STORAGE_KEY,/);
});

test("restores only valid deck positions after identity and deck load", () => {
  assert.match(source, /if \(!learnerId \|\| flashcardsLoading \|\| flashcardsData\.length === 0\) return/);
  assert.match(source, /Number\.isInteger\(state\.currentIndex\)/);
  assert.match(source, /Number\(state\.currentIndex\) < flashcardsData\.length/);
  assert.match(source, /restoredForLearner !== learnerId/);
});

test("completed flashcard decks clear only that learner's saved position", () => {
  assert.match(source, /currentIndex \+ 1 === flashcardsData\.length[\s\S]*?localStorage\.removeItem\(`\$\{FLASHCARD_STORAGE_KEY\}:\$\{learnerId\}`\)/);
  assert.match(source, /const handleRestart = \(\) => \{[\s\S]*?localStorage\.removeItem\(`\$\{FLASHCARD_STORAGE_KEY\}:\$\{learnerId\}`\)/);
});

test("five-card server-authoritative scoring remains in place", () => {
  assert.match(source, /recordStudiedCard\(card\.id\)/);
  assert.match(source, /\/lessons\/flashcards\/points-sessions\/\$\{sessionId\}\/reveal/);
});
