const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const source = fs.readFileSync(path.join(__dirname, "../components/lessons/MediaRendererComponent.tsx"), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true }, reportDiagnostics: true });
assert.deepEqual(compiled.diagnostics, []);
function loadRenderer(react) {
  const module = { exports: {} };
  const stub = () => null;
  const imports = name => name === "react" ? react : { PiSpeakerHighBold: stub, ImSpinner9: stub, CustomSpinner: stub };
  new Function("require", "module", "exports", compiled.outputText)(imports, module, module.exports);
  return module.exports.default;
}
const Renderer = loadRenderer(React);
const photo = { id: "photo", contentId: "bite", contentType: "image", filePath: "https://example.com/photo.jpg", description: "Accessible photo description" };
const audio = { id: "audio", contentId: "bite", contentType: "audio", filePath: "https://example.com/audio.mp3" };
const dialogue = { id: "dialogue", contentId: "bite", contentType: "video", filePath: "https://example.com/ZABBOT-J01-S03-VID02-DIALOGUE-1ab4bfb74e84.mp4" };
const motion = { id: "motion", contentId: "bite", contentType: "video", filePath: "https://example.com/ZABBOT-J01-S01-B01-MOTION-123456abcdef.mp4" };
const html = (files, overlayAudioOnImage = true) => renderToStaticMarkup(React.createElement(Renderer, { files, overlayAudioOnImage }));
test("dialogue defaults to one photo and pronunciation control; no video request", () => {
  const page = html([dialogue, photo, audio]);
  assert.match(page, /Watch conversation/);
  assert.match(page, /Play pronunciation/);
  assert.match(page, /<img/);
  assert.doesNotMatch(page, /<video|DIALOGUE-/);
  assert.doesNotMatch(page, />Accessible photo description</);
});
test("photo-only cards keep photo and audio but no conversation button", () => {
  const page = html([photo, audio]);
  assert.match(page, /<img/);
  assert.match(page, /Play pronunciation/);
  assert.doesNotMatch(page, /Watch conversation|<video/);
});
test("silent motion remains muted and inline in one photo slot with manual fallback", () => {
  const page = html([motion, photo, audio]);
  assert.match(page, /<video[^>]*muted/);
  assert.match(page, /playsInline/i);
  assert.match(page, /Play scene/);
  assert.match(page, /Play pronunciation/);
  assert.doesNotMatch(page, /Watch conversation/);
});
test("future journey motion naming retains opt-in classification", () => {
  const page = html([{ ...motion, filePath: motion.filePath.replace("J01", "J02") }, photo]);
  assert.match(page, /Play scene/);
  assert.doesNotMatch(page, /Watch conversation/);
});
test("non-vocabulary renderer retains standalone video and image, with no conversation toggle", () => {
  const page = html([dialogue, photo, audio], false);
  assert.match(page, /<video/);
  assert.match(page, /<img/);
  assert.doesNotMatch(page, /Watch conversation|autoplay/i);
});
test("video-only cards retain manual video controls", () => {
  const page = html([dialogue, audio]);
  assert.match(page, /<video[^>]*controls/);
  assert.doesNotMatch(page, /Watch conversation|autoplay/i);
});
test("conversation toggle swaps gallery for video and back, with native controls and sound", () => {
  let toggle = false;
  const fakeReact = { ...React, useState: initial => [typeof initial === "boolean" ? toggle : initial, update => { toggle = update(toggle); }], useRef: () => ({ current: null }), useEffect: () => {} };
  const Component = loadRenderer(fakeReact);
  const entry = Component({ files: [dialogue, photo, audio], overlayAudioOnImage: true });
  const render = () => entry.type(entry.props);
  const [gallery, button] = render().props.children;
  assert.equal(gallery.type.name, "ImageGallery");
  assert.equal(button.props.children, "Watch conversation");
  button.props.onClick();
  const [player, back] = render().props.children;
  assert.equal(player.type.name, "VideoPlayer");
  assert.equal(player.props.conversation, true);
  assert.equal(back.props.children, "Back to photo");
  const playerTree = player.type(player.props);
  const media = playerTree.props.children[0].props.children[0];
  assert.equal(media.type, "video");
  assert.equal(media.props.controls, true);
  assert.equal(media.props.playsInline, true);
  assert.equal(media.props.autoPlay, true);
  assert.equal(media.props.muted, undefined);
  back.props.onClick();
  assert.equal(render().props.children[0].type.name, "ImageGallery");
});
test("players explicitly pause on unmount", () => {
  assert.match(source, /return \(\) => \{ video\?\.pause\(\); \}/);
  assert.match(source, /return \(\) => \{\s*audio\.pause\(\);/);
});
test("NormalContent keys the renderer by Bite and uses the cover only if no specific photo exists", () => {
  const normal = fs.readFileSync(path.join(__dirname, "../components/lessons/contents/NormalContent.tsx"), "utf8");
  assert.match(normal, /hasContentImage \? \(/);
  assert.match(normal, /lessonImg && hasContentVideo/);
  assert.match(normal, /key=\{content.id\} files=\{\[\.\.\.files,/);
});
