const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const hooks = {
  useState: initial => [initial, () => {}],
  useRef: initial => ({ current: initial }),
  useEffect: () => {},
};
const jsx = (type, props) => ({ type, props: props || {} });
const runtime = { jsx, jsxs: jsx, Fragment: "fragment" };

function load(file, mocks) {
  const filename = path.join(root, file);
  const result = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX,
    },
  });
  assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
  const m = new Module(filename, module);
  m.filename = filename;
  m.paths = Module._nodeModulePaths(path.dirname(filename));
  const requireOriginal = m.require.bind(m);
  m.require = name => Object.hasOwn(mocks, name) ? mocks[name] : requireOriginal(name);
  m._compile(result.outputText, filename);
  return m.exports;
}
const media = load("components/lessons/MediaRendererComponent.tsx", {
  react: hooks, "react/jsx-runtime": runtime, "react-icons/pi": { PiSpeakerHighBold: "speaker" },
  "react-icons/im": { ImSpinner9: "spinner" }, "../CustomSpinner": { CustomSpinner: "spinner" },
});
const Normal = load("components/lessons/contents/NormalContent.tsx", {
  react: hooks, "react/jsx-runtime": runtime, "../MediaRendererComponent": media,
  "next/image": "img", "./TonalModal": "tone-modal", "@/components/InAppButton": "app-button",
  "react-icons/fa6": { FaArrowRight: "arrow" }, "./InLessonRecordWithPara": "para-modal",
  "./InLessonChatWIthOre": "ore-modal",
  "./BitePronunciation": { AlignedBiteTones: "aligned-tones", OptionalBiteGuide: "phonetic-guide" },
  "@/lib/lessons/yorubaPronunciation": {getBitePronunciation:()=>null},
  "../UnderstandWords": "understand-words",
  "@/lib/lessons/foundationVocabulary": {coordinateBiteBreakdownPlayback:()=>{}},
}).default;
function expand(n) {
  if (Array.isArray(n)) return n.flatMap(expand);
  if (n == null || typeof n !== "object") return [];
  if (typeof n.type === "function") return expand(n.type(n.props));
  return [{ type: n.type, props: n.props, children: expand(n.props.children) }];
}
function find(tree, predicate) {
  return tree.flatMap(n => [...(predicate(n) ? [n] : []), ...find(n.children, predicate)]);
}
const hasClass = (node, cls) => (node.props.className || "").split(/\s+/).includes(cls);
const overlays = tree => find(tree, n => hasClass(n, "bottom-0") && hasClass(n, "translate-y-1/4"));
const audio = { id: "a", contentId:"bite", contentType:"audio", filePath:"word.wav" };
const image = { id:"i", contentId:"bite", contentType:"image", filePath:"bite.png", description:"" };
const video = { id:"v", contentId:"bite", contentType:"video", filePath:"bite.mp4" };
const card = (files, lessonImg = "cover.png") => expand(jsx(Normal, {
  content: { id:"bite", customText:"Welcome – Ẹ káàbọ̀", files }, lessonImg,
}));
function assertAnchor(tree, expectedImage) {
  const buttonLayers = overlays(tree);
  assert.equal(buttonLayers.length, 1);
  const layer = buttonLayers[0];
  const parent = find(tree, n => n.children.includes(layer))[0];
  assert.ok(hasClass(parent,"relative"), "overlay must be relative to actual image");
  assert.equal(parent.children.filter(n => n.type === "img" && n.props.src === expectedImage).length, 1);
  assert.equal(find([layer], n => n.type === "audio").length, 1);
  assert.equal(find([layer], n => n.type === "speaker").length, 1);
  assert.equal(find([layer], n => n.type === "img" || n.type === "video").length, 0);
  assert.equal(find(tree, n => n.type === "audio").length, 1);
}
test("Step-cover Bite keeps speaker centered at the cover's bottom edge", () => {
  assertAnchor(card([audio]), "cover.png");
});
test("Bite-specific image is the anchor regardless of attachment order or cover presence", () => {
  for (const files of [[audio,image],[image,audio]]) {
    for (const cover of ["cover.png",""]) {
      const tree = card(files,cover);
      assertAnchor(tree,"bite.png");
      assert.equal(find(tree,n=>n.type==="img"&&n.props.src==="cover.png").length,0);
    }
  }
});
test("conversation video stays opt-in while the speaker remains anchored to the photo", () => {
  const tree=card([video,{...image,description:"Caption"},audio]);
  assertAnchor(tree,"bite.png");
  assert.equal(find(tree,n=>n.type==="video").length,0);
  assert.equal(find(tree,n=>n.type==="button"&&n.props.children==="Watch conversation").length,1);
  const cover=card([audio,video]);
  assertAnchor(cover,"cover.png");
  assert.equal(find(cover,n=>n.type==="video").length,0);
  assert.equal(find(cover,n=>n.type==="button"&&n.props.children==="Watch conversation").length,1);
});
test("multiple images retain gallery navigation and player stays on active image", () => {
  const tree=card([audio,image,{...image,id:"i2",filePath:"second.png"}]);
  assertAnchor(tree,"bite.png");
  assert.equal(find(tree,n=>n.type==="button" && hasClass(n,"right-2")).length,1);
});
test("no image or no audio fallback never creates a floating control", () => {
  const audioOnly=card([audio],"");
  assert.equal(overlays(audioOnly).length,0);
  assert.equal(find(audioOnly,n=>n.type==="audio").length,1);
  for (const tree of [card([image]),card([]),card([], "")]) {
    assert.equal(overlays(tree).length,0);
    assert.equal(find(tree,n=>n.type==="audio").length,0);
  }
});
test("other MediaRenderer consumers keep original inline audio and gallery placement", () => {
  const tree=expand(jsx(media.default,{files:[audio,image]}));
  assert.equal(overlays(tree).length,0);
  assert.equal(find(tree,n=>n.type==="audio").length,1);
  assert.equal(find(tree,n=>n.type==="img").length,1);
});


test("normal Bite supplies its own Step and Bite identifiers to optional breakdown without moving audio",()=>{
 const content={id:"bite",lessonId:"step",contentType:"normal",customText:"Welcome – Ẹ káàbọ̀",files:[audio,image]};
 const tree=expand(jsx(Normal,{content,lessonImg:"cover.png"}));
 assertAnchor(tree,"bite.png");
 const controls=find(tree,n=>n.type==="understand-words");
 assert.equal(controls.length,1);assert.equal(controls[0].props.lessonId,"step");assert.equal(controls[0].props.contentId,"bite");
 assert.equal(find(expand(jsx(Normal,{content:{...content,isGrammarRule:true},lessonImg:"cover.png"})),n=>n.type==="understand-words").length,0);
});
