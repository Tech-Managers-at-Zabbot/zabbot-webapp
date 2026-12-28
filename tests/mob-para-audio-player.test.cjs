const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "components/premium/pwp/SelectedPwpScreen.tsx"), "utf8");
const playback = source.match(/\{audioURL && \([\s\S]*?\n\s*\)\}\n\n\s*\{processedData &&/)[0];
test("MOB-PARA-01: native player has explicit height, full bounded width and no flex shrink", () => {
  assert.match(playback, /w-full min-w-0 max-w-sm flex-col items-center gap-2 overflow-visible/);
  assert.match(playback, /<audio\s+controls\s+src=\{audioURL\}/);
  assert.match(playback, /aria-label="Play your recorded pronunciation"/);
  assert.match(playback, /block h-16 min-h-16 w-full min-w-0 shrink-0/);
  assert.doesNotMatch(playback, /overflow-hidden|absolute/);
});
test("MOB-PARA-02: WAV link remains separate, conditional and downloadable", () => {
  assert.match(playback, /<audio[\s\S]*?\/>\s*\{wavDownloadUrl && \(/);
  assert.match(playback, /href=\{wavDownloadUrl\} download=\{.*\.wav\x60\}/);
  assert.match(playback, /inline-flex min-h-11 items-center justify-center text-white underline/);
  assert.match(playback, /Download WAV/);
  assert.match(source, /setWavDownloadUrl\(convertedToWav \? url : null\)/);
  assert.match(source, /formData\.append\("file", blob, fileName\)/);
  assert.match(source, /<ParaPitchGraph feedback=\{processedData.pitchFeedback\}/);
});
