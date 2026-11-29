const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
function file(name) { return fs.readFileSync(path.join(root, name), "utf8"); }

test("both Pàrà surfaces share one graph and preserve waveform fallback", () => {
  const standalone = file("components/premium/pwp/SelectedPwpScreen.tsx");
  const lesson = file("components/lessons/contents/InLessonRecordWithPara.tsx");
  for (const source of [standalone, lesson]) {
    assert.match(source, /ParaPitchGraph/);
    assert.ok(source.includes("pitchFeedback: feedbackRes.data"), "API pitch feedback must be mapped");
    assert.match(source, /!processedData\.pitchFeedback && processedData\.plot/);
  }
});
test("graph renders reference and learner contours and guarded syllable guidance", () => {
  const graph = file("components/general/ParaPitchGraph.tsx");
  assert.match(graph, /feedback\.referencePitch/);
  assert.match(graph, /feedback\.learnerPitch/);
  assert.match(graph, /feedback\.syllables/);
  assert.match(graph, /feedback\.guidance/);
});

test("learner graph shows clean predefined tone targets without technical disclaimers", () => {
  const graph = file("components/general/ParaPitchGraph.tsx");
  assert.ok(graph.includes("Relative pitch, independently centered for each voice. Higher lines mean higher pitch."));
  assert.match(graph, /aria-label="Expected syllable tones"/);
  assert.doesNotMatch(graph, /¢|not certain|not a fixed DO|does not support a confident/);
  assert.doesNotMatch(graph, /\{s\.status === "practice" \? "practice"/);
});

test("four exact Pàrà graph presentation requirements are preserved", () => {
  const graph = file("components/general/ParaPitchGraph.tsx");
  assert.ok(graph.includes("Relative pitch, independently centered for each voice. Higher lines mean higher pitch."));
  assert.match(graph, /const zeroY = PAD_TOP/);
  assert.match(graph, /stroke="#cbd5e1" strokeDasharray="4 4"/);
  assert.match(graph, /formatSyllableTone\(s\.label, s\.solfege\)/);
  assert.match(graph, /\{s.index\}\. \{formatSyllableTone\(s\.label, s\.solfege\)\}/);
  assert.ok(graph.includes("Syllable boundaries are estimates, not verified phonetic alignment."));
  assert.doesNotMatch(graph, /0¢|200¢|not certain|not a fixed DO–RE–MI frequency scale/);
});

test("Listen and Record are locked during acoustic and graph processing on both surfaces", () => {
  const standalone = file("components/premium/pwp/SelectedPwpScreen.tsx");
  const lesson = file("components/lessons/contents/InLessonRecordWithPara.tsx");
  assert.match(standalone, /disabled=\{speaking \|\| isRecording \|\| isProcessingRecord \|\| getFeedbackLoading\}/);
  assert.match(standalone, /disabled=\{speaking \|\| isProcessingRecord \|\| getFeedbackLoading\}/);
  assert.match(standalone, /await audio\.play\(\)/);
  assert.match(lesson, /disabled=\{speaking \|\| isProcessing \|\| isRecording \|\| getFeedbackLoading\}/);
  assert.match(lesson, /disabled=\{speaking \|\| isProcessing \|\| getFeedbackLoading\}/);
});

test("Pàrà randomly selects one voice per word and uses it for both Listen and scoring", () => {
  const standalone = file("components/premium/pwp/SelectedPwpScreen.tsx");
  const page = file("app/premium/pronounce-with-para/page.tsx");
  assert.match(standalone, /type ReferenceVoice = 'maleVoice' \| 'femaleVoice'/);
  assert.match(standalone, /React\.useState<ReferenceVoice>\(/);
  assert.match(standalone, /Math\.random\(\) < 0\.5 \? 'maleVoice' : 'femaleVoice'/);
  assert.match(standalone, /handleListen\(data\[referenceVoice\]\)/);
  assert.match(standalone, /formData\.append\("voice", referenceVoice\)/);
  assert.match(page, /<SelectedPwpScreen key=\{selectedPwpItem\.id\}/);
  assert.doesNotMatch(standalone, /const REFERENCE_VOICE = 'maleVoice'/);
});

test("STAGING scoring diagnostics appear only when the gated backend includes payload", () => {
  const standalone = file("components/premium/pwp/SelectedPwpScreen.tsx");
  const lesson = file("components/lessons/contents/InLessonRecordWithPara.tsx");
  const panel = file("components/general/ParaScoringDiagnosticsPanel.tsx");
  for (const source of [standalone, lesson]) {
    assert.match(source, /scoringDiagnostics: feedbackRes\.data/);
    assert.match(source, /processedData\.scoringDiagnostics && <ParaScoringDiagnosticsPanel/);
  }
  assert.match(panel, /STAGING scoring diagnostics \(experimental\)/);
  assert.match(panel, /shadowCalibration\.score/);
  assert.match(panel, /is a research comparison/);
  assert.match(panel, /isLearnerScore: false/);
});

test("corrected pitch and unreliable baseline ASR remain diagnostic-only", () => {
  const panel = file("components/general/ParaScoringDiagnosticsPanel.tsx");
  assert.match(panel, /evidenceQualityCalibration\.correctedAcousticScore/);
  assert.match(panel, /evidenceQualityCalibration\.correctedRelativeScore/);
  assert.match(panel, /evidenceQualityCalibration\.asrDecision/);
  assert.match(panel, /does not affect your grade/);
  assert.match(panel, /changesLiveScore: false/);
  assert.doesNotMatch(panel, /setProcessedData\(/);
});

test("conditional ASR evidence decision and effective weights appear distinctly from research shadows", () => {
  const panel = file("components/general/ParaScoringDiagnosticsPanel.tsx");
  assert.match(panel, /scoring\.effectiveAsrDecision/);
  assert.match(panel, /scoring\.effectiveWeights/);
  assert.match(panel, /scoring\.effectiveScore/);
  assert.match(panel, /Previous formula \(for comparison\)/);
  assert.match(panel, /Reference ASR withheld/);
});

test("approved casing is the only post-344 visual change; old ungraded path is gone", () => {
  const screen = file("components/premium/pwp/SelectedPwpScreen.tsx");
  const graph = file("components/general/ParaPitchGraph.tsx");
  const panel = file("components/general/ParaScoringDiagnosticsPanel.tsx");
  assert.match(screen, /formatYorubaDisplayWord\(data\.yorubaWord\)/);
  assert.match(screen, /formatTonePattern\(data\.tone\)/);
  assert.match(graph, /formatSyllableTone\(s\.label, s\.solfege\)/);
  assert.doesNotMatch(screen, /Practice recorded — no score assigned|assessmentStatus|graded === false/);
  assert.doesNotMatch(graph, /buildLearnerToneFeedback|Your tone feedback/);
  assert.doesNotMatch(panel, /retainFallback/);
});

test("all English sidebar words use same gold as main Pàrà tone names", () => {
  const sidebar = file("components/premium/pwp/PronunciationList.tsx");
  const detail = file("components/premium/pwp/SelectedPwpScreen.tsx");
  assert.match(sidebar, /text-\[#F9C10F\] pt-\[4px\] pl-\[30px\]/);
  assert.match(sidebar, /\{item\.englishWord\}/);
  assert.match(detail, /text-\[#F9C10F\]/);
});

test("female-only approval IDs cannot randomly select rejected male reference", () => {
  const ts = require("typescript");
  const Module = require("node:module");
  const m = new Module(path.join(root, "lib/para/referenceEligibility.ts"), module);
  m.filename = path.join(root, "lib/para/referenceEligibility.ts");
  m.paths = module.paths;
  m._compile(ts.transpileModule(file("lib/para/referenceEligibility.ts"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText, m.filename);
  const { selectParaReferenceVoice, FEMALE_ONLY_REFERENCE_IDS } = m.exports;
  assert.equal(FEMALE_ONLY_REFERENCE_IDS.size, 6);
  for (const id of FEMALE_ONLY_REFERENCE_IDS) {
    assert.equal(selectParaReferenceVoice(id, 0), "femaleVoice");
    assert.equal(selectParaReferenceVoice(id, 0.99), "femaleVoice");
  }
  assert.equal(selectParaReferenceVoice("f2c5eaa6-1e60-4d5a-b72d-0fb7f5bbcc55", 0), "maleVoice");
  assert.equal(selectParaReferenceVoice("f2c5eaa6-1e60-4d5a-b72d-0fb7f5bbcc55", 0.99), "femaleVoice");
  const screen = file("components/premium/pwp/SelectedPwpScreen.tsx");
  assert.match(screen, /selectParaReferenceVoice\(data\.id\)/);
  assert.match(screen, /handleListen\(data\[referenceVoice\]\)/);
  assert.match(screen, /formData\.append\("voice", referenceVoice\)/);
});
