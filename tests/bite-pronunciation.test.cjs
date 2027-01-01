const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');

const root = path.join(__dirname, '..');
function loadTS(relativePath) {
  const filename = path.join(root, relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  });
  assert.deepEqual(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error), []);
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const jsx = (type, props, key) => ({type, props, key});
  const originalRequire = mod.require.bind(mod);
  mod.require = name => name === 'react/jsx-runtime' ? {jsx,jsxs:jsx} : name === 'react' ? {} : originalRequire(name);
  mod._compile(result.outputText, filename);
  return mod.exports;
}
const { getBitePronunciation } = loadTS('lib/lessons/yorubaPronunciation.ts');
const cases = [
  ['Ẹ káàárọ̀','Re Mi Do Mi Do','Re Mi Do Mi Do'],
  ['Ẹ káàsán','Re Mi Do Mi','Re Mi Do Mi'],
  ['Ẹ káalẹ́','Re Mi Re Mi','Re Mi Re Mi'],
  ['Ẹ kú ìrọ̀lẹ́','Re Mi Do Do Mi','Re Mi Do Do Mi'],
  ['Ẹ káàbọ̀','Re Mi Do Do','Re Mi Do Do'],
  ['Ẹ kú iṣẹ́','Re Mi Re Me','Re Mi Re Mi'],
  ['Ẹ kú ilé','Re Mi Re Mi','Re Mi Re Mi'],
  ['Ẹ ṣé','Re Mi','Re Mi'],
  ['Kò tọ́pẹ́','Do Mi Re','Do Mi Mi'],
  ['Báwo ni?','Mi Re Re','Mi Re Re'],
  ['Mo wà dáadáa','Re Do Mi Re Re','Re Do Mi Re Mi Re'],
  ['Má bínú','Mi Mi Re Mi','Mi Mi Mi'],
  ['Ẹ káàbọ̀','Re Mi Do Do','Re Mi Do Do'],
  ['Ṣé àlàáfíà ni?','Mi Do Do Mi Mi Do Re','Mi Do Do Mi Mi Do Re'],
  ['Ẹ pẹ̀lẹ́','Re Do Mi','Re Do Mi'],
  ['Ẹ kú ìjókòó','Re Mi Do Mi Do Mi','Re Mi Do Mi Do Mi'],
];
for (const [phrase, stored, expected] of cases) {
  test('staging Bite: ' + phrase, () => {
    const result = getBitePronunciation(phrase, stored);
    assert.ok(result);
    assert.equal(result.words.map(w => w.map(l => l.text).join('')).join(' '), phrase.normalize('NFC'));
    assert.equal(result.words.flat().filter(l => l.tone).map(l => l.tone).join(' '), expected);
    assert.ok(result.guide);
  });
}
test('tone stays attached to the underdotted and accented grapheme, including decomposed Unicode', () => {
  const result = getBitePronunciation('Ẹ kú ìjókòó'.normalize('NFD'), 'Re Mi Do Mi Do Mi');
  assert.deepEqual(result.words.flat().filter(l => l.tone).map(l => [l.text,l.tone]),
    [['Ẹ','Re'],['ú','Mi'],['ì','Do'],['ó','Mi'],['ò','Do'],['ó','Mi']]);
});
test('nasal marker does not gain a separate tone; explicit syllabic nasal does', () => {
  const nasal = getBitePronunciation('sán','Mi');
  assert.equal(nasal.words[0][2].tone, null);
  assert.equal(nasal.guide,'sah(n)');
  assert.equal(getBitePronunciation('ń lọ','Mi Re').words[0][0].tone,'Mi');
});
test('unsupported input and non-tone translations retain the fallback', () => {
  for (const [phrase, tones] of [[undefined,'Re'],['hello','English translation'],['Ẹ káàbọ̀',''],['abc 123','Re'],['á\u0300','Mi']]) {
    assert.equal(getBitePronunciation(phrase,tones),null);
  }
});
test('guide is an approximation with familiar English vowel cues', () => {
  assert.equal(getBitePronunciation('Ẹ kú ìjókòó','Re Mi Do Mi Do Mi').guide,'eh koo ee-joh-koh-oh');
  assert.equal(getBitePronunciation('Ẹ ṣé','Re Mi').guide,'eh shay');
  assert.equal(getBitePronunciation('Kò tọ́pẹ́','Do Mi Mi').guide,'koh taw-kpeh');
});
test('component renders each tone immediately beneath its own letter, preserves click and starts guide closed', () => {
  const { AlignedBiteTones, OptionalBiteGuide } = loadTS('components/lessons/contents/BitePronunciation.tsx');
  const phrase = 'Ẹ kú ìjókòó';
  let clicked;
  const tree = AlignedBiteTones({phrase, pronunciation:getBitePronunciation(phrase,'Re Mi Do Mi Do Mi'),onTone:t=>{clicked=t}});
  const words = tree.props.children[1].props.children;
  const letterColumns = words.flatMap(w=>w.props.children);
  assert.equal(letterColumns.length,9);
  const paired = letterColumns.filter(c=>c.props.children[1]);
  assert.deepEqual(paired.map(c=>[c.props.children[0].props.children,c.props.children[1].props.children]),
    [['Ẹ','Re'],['ú','Mi'],['ì','Do'],['ó','Mi'],['ò','Do'],['ó','Mi']]);
  paired[2].props.children[1].props.onClick();
  assert.equal(clicked,'Do');
  const guide = OptionalBiteGuide({guide:'eh koo'});
  assert.equal(guide.type,'details');
  assert.notEqual(guide.props.open,true);
  assert.equal(guide.props.children[0].type,'summary');
});
test('normal Bite integrates the guide, fallback, and corrected tone modal descriptions', () => {
  const source = fs.readFileSync(path.join(root,'components/lessons/contents/NormalContent.tsx'),'utf8');
  assert.match(source,/getBitePronunciation\(contentData\[1\], content\?\.translation\)/);
  assert.match(source,/<AlignedBiteTones/);
  assert.match(source,/!pronunciation &&/);
  assert.match(source,/pronunciation\?\.guide && <OptionalBiteGuide key=\{content.id\}/);
  assert.match(source,/Re: \{\s+title: "RE",\s+description: "Represents a mid-level/);
  assert.match(source,/Mi: \{\s+title: "MI",\s+description: "Represents a high/);
});

test('hyphenated Yoruba compounds keep spelling and tone alignment while exposing a guide', () => {
  const phrase = 'Orílẹ̀-èdè wo ni o ti wá?';
  const expected = 'Re Mi Do Do Do Re Re Re Re Mi';
  const result = getBitePronunciation(phrase, expected);
  assert.ok(result.guide);
  assert.equal(result.guide, 'oh-ree-leh ay-day woh nee oh tee wah?');
  assert.equal(result.words.map(w => w.map(l => l.text).join('')).join(' '), phrase);
  assert.equal(result.words.flat().filter(l => l.tone).map(l => l.tone).join(' '), expected);
  assert.equal(getBitePronunciation('Orílẹ̀--èdè', 'Re Mi Do Do Do').guide, null);
  assert.equal(getBitePronunciation('Orílẹ̀-abc', 'Re Mi Do Re')?.guide ?? null, null);
  assert.equal(getBitePronunciation("Orílẹ̀'èdè", 'Re Mi Do Do Do').guide, null);
});

test('all 17 Step 5 vocabulary cards expose a guide and retain approved tone alignment', () => {
  const step5 = [
  [
    "B01",
    "Níbo ni o ti wá?",
    "Mi Re Re Re Re Mi"
  ],
  [
    "B02",
    "Níbo ni ẹ ti wá?",
    "Mi Re Re Re Re Mi"
  ],
  [
    "B03",
    "Mo wá láti Èkó.",
    "Re Mi Mi Re Do Mi"
  ],
  [
    "B04",
    "Mo wá láti Ìbàdàn.",
    "Re Mi Mi Re Do Do Do"
  ],
  [
    "B05",
    "Ìlú wo ni o ti wá?",
    "Do Mi Re Re Re Re Mi"
  ],
  [
    "B06",
    "Orílẹ̀-èdè wo ni o ti wá?",
    "Re Mi Do Do Do Re Re Re Re Mi"
  ],
  [
    "B07",
    "Mo wá láti Canada.",
    "Re Mi Mi Re"
  ],
  [
    "B08",
    "Níbo ni òun ń gbé?",
    "Mi Re Re Do Re Mi Mi"
  ],
  [
    "B09",
    "Níbo ni ẹ̀yin ń gbé?",
    "Mi Re Re Do Re Mi Mi"
  ],
  [
    "B10",
    "Mo ń gbé ní Atlanta.",
    "Re Mi Mi Mi"
  ],
  [
    "B11",
    "Mo ń gbé ní London.",
    "Re Mi Mi Mi"
  ],
  [
    "B12",
    "Níbo ni wọ́n bí ẹ sí?",
    "Mi Re Re Mi Mi Re Mi"
  ],
  [
    "B13",
    "London ni wọ́n ti bí mi.",
    "Re Mi Re Mi Re"
  ],
  [
    "B14",
    "Mo dàgbà sí Èkó.",
    "Re Do Do Mi Do Mi"
  ],
  [
    "B15",
    "Bàbá mi wá láti Ọ̀yọ́.",
    "Do Mi Re Mi Mi Re Do Mi"
  ],
  [
    "B16",
    "Ìyá mi wá láti Abẹ́òkúta.",
    "Do Mi Re Mi Mi Re Re Mi Do Mi Re"
  ],
  [
    "B17",
    "Ìbàdàn ni ìlú ìbílẹ̀ mi.",
    "Do Do Do Re Do Mi Do Mi Do Re"
  ]
];
  for (const [key, phrase, stored] of step5) {
    const result = getBitePronunciation(phrase, stored);
    assert.ok(result?.guide, key + ': missing guide');
    assert.equal(result.words.map(w => w.map(l => l.text).join('')).join(' '), phrase.normalize('NFC'), key);
    assert.equal(result.words.flat().filter(l => l.tone).map(l => l.tone).join(' '), stored, key);
  }
});
test('approved English place names have English stress cues and no invented Yoruba tones', () => {
  const examples = [
    ['Mo wá láti Canada.', 'Re Mi Mi Re', 'KAN-uh-duh.', 'Canada.'],
    ['Mo ń gbé ní Atlanta.', 'Re Mi Mi Mi', 'at-LAN-tuh.', 'Atlanta.'],
    ['Mo ń gbé ní London.', 'Re Mi Mi Mi', 'LUN-duhn.', 'London.'],
    ['London ni wọ́n ti bí mi.', 'Re Mi Re Mi Re', 'LUN-duhn', 'London'],
  ];
  for (const [phrase, stored, cue, name] of examples) {
    const result = getBitePronunciation(phrase, stored);
    assert.ok(result?.guide?.includes(cue));
    const nameLetters = result.words.find(w => w.map(l => l.text).join('') === name);
    assert.ok(nameLetters?.every(l => l.tone === null));
  }
  assert.equal(getBitePronunciation('Canada', 'Re'), null);
  assert.equal(getBitePronunciation('Mo wá láti XYZ.', 'Re Mi Mi Re'), null);
});
