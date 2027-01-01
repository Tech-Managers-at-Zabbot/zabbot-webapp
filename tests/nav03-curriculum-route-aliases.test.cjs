/** NAV-03 routing regression coverage: no real API calls and no DB writes. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
function loadTS(file, mocks = {}) {
  const filename = path.join(root, file);
  let ts;
  try { ts = require("typescript"); }
  catch (error) {
    // Node 24+ can load the pure TS route registry directly during local checks.
    if (file === "lib/lessons/routeAliases.ts") return require(filename);
    if (file === "next.config.ts") return require(filename); // CI uses transpilation below.
    throw error;
  }
  const result = ts.transpileModule(read(file), {
    fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
  const m = {exports: {}};
  new Function("require", "module", "exports", result.outputText)(name => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    throw new Error("Unexpected dependency: " + name);
  }, m, m.exports);
  return m.exports;
}
const routes = loadTS("lib/lessons/routeAliases.ts");
const { journeyAliases, buildLessonRewrites, stepHref, journeyHref } = routes;
const j1 = "1a64676a-f16e-4054-9d61-bef443f32339";
const s1 = "2dfcd37e-364e-4490-a8ef-7e3b18caa6c6";
const s4 = "ae0c2832-3052-4b1a-9735-24d384dbf52f";
const s5 = "47b36ea5-a032-4002-bd89-cf0779943bb7";
test("known UUIDs generate language-specific URLs without changing identifiers", () => {
  assert.equal(journeyHref(j1), "/yoruba/j1");
  assert.equal(stepHref(j1,s1), "/yoruba/j1/step1");
  assert.equal(stepHref(j1,s4,"bites"), "/yoruba/j1/step4/bites");
  assert.equal(stepHref(j1,s5,"completed"), "/yoruba/j1/step5/completed");
  const rewrites = buildLessonRewrites();
  assert.deepEqual(rewrites.find(r=>r.source==="/yoruba/j1/step1"), {source:"/yoruba/j1/step1",destination:"/lesson/"+j1+"/"+s1+"/learn-intro"});
  assert.equal(rewrites.find(r=>r.source==="/yoruba/j1/step4/bites").destination,"/lesson/"+j1+"/"+s4);
  assert.equal(rewrites.find(r=>r.source==="/yoruba/j1/step5/completed").destination,"/lesson/"+j1+"/"+s5+"/completed");
});
test("all 16 Staging Journeys and 27 Steps have distinct exact aliases", () => {
  assert.equal(journeyAliases.length,16);
  assert.equal(journeyAliases.reduce((n,j)=>n+j.steps.length,0),27);
  const pairs = buildLessonRewrites();
  assert.equal(pairs.length,16+27*3);
  assert.equal(new Set(pairs.map(p=>p.source)).size,pairs.length);
  assert.equal(new Set(pairs.map(p=>p.destination)).size,pairs.length);
  for (const j of journeyAliases) {
    assert.equal(pairs.find(r=>r.source===journeyHref(j.courseId)).destination,"/lesson/"+j.courseId);
    for (const s of j.steps) for(const [view,suffix] of [["intro","/learn-intro"],["bites",""],["completed","/completed"]]) {
      const r=pairs.find(r=>r.source===stepHref(j.courseId,s.lessonId,view));
      assert.equal(r.destination,"/lesson/"+j.courseId+"/"+s.lessonId+suffix);
    }
  }
});
test("unknown course/Step pairs retain UUID routes; no foreign course aliasing", () => {
  assert.equal(journeyHref("id"),"/lesson/id");
  assert.equal(stepHref("c","id"),"/lesson/c/id/learn-intro");
  assert.equal(stepHref(j1,"new","bites"),"/lesson/"+j1+"/new");
  const j2 = journeyAliases[1].courseId;
  assert.equal(stepHref(j2,s1),"/lesson/"+j2+"/"+s1+"/learn-intro");
  assert.equal(stepHref("c","https://evil.example"),"/lesson/c/https%3A%2F%2Fevil.example/learn-intro");
});
test("other learning languages can use their own Journey and Step numbers", () => {
  const additional={language:"igbo",journey:1,courseId:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",steps:[{step:1,lessonId:"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"}]};
  const pairs=buildLessonRewrites([...journeyAliases,additional]);
  assert.ok(pairs.some(r=>r.source==="/igbo/j1/step1"&&r.destination.includes(additional.courseId)));
  assert.ok(pairs.some(r=>r.source==="/yoruba/j1/step1"));
});
test("alias or UUID collisions and malformed aliases fail closed", () => {
  const first=journeyAliases[0];
  for (const registry of [
    [...journeyAliases,first],
    [{...first,language:"../admin"}],
    [{...first,journey:0}],
    [{...first,steps:[first.steps[0],{...first.steps[1],step:1}]}],
    [{...first,steps:[first.steps[0],{...first.steps[0],step:2}]}],
    [{...first,courseId:"not-a-uuid"}],
  ]) assert.throws(()=>buildLessonRewrites(registry));
});
test("no alias routes override auth, admin, API, or other app features", () => {
  for(const r of buildLessonRewrites()) {
    assert.match(r.source,/^\/[a-z][a-z0-9-]*\/j[1-9][0-9]*(?:\/step[1-9][0-9]*(?:\/(?:bites|completed))?)?$/);
    assert.match(r.destination,/^\/lesson\//);
    assert.ok(!r.source.startsWith("/lesson/"));
  }
  assert.match(read("app/lesson/layout.tsx"),/<AuthGuard isAdmin=\{false\}>/);
});
test("only current protected routes are rewritten; redirects are temporary and reversible", async () => {
  const src=read("next.config.ts");
  assert.match(src,/async redirects\(\)/);
  assert.match(src,/source: destination, destination: source, permanent: false/);
  assert.match(src,/async rewrites\(\) \{\s*return buildLessonRewrites\(\)/);
  assert.match(src,/\["\/forgot-password", "\/change-password"\]/);
  assert.match(src,/Cache-Control/);
  const pairs=buildLessonRewrites(), sources=new Set(pairs.map(p=>p.source));
  assert.ok(pairs.every(p=>!sources.has(p.destination)));
});
test("learner entry, start, completion and return navigation use alias helpers", () => {
  const cards=read("components/dashboard/UserLessonDataComponent.tsx");
  assert.match(cards,/if \(isClickable\) \{\s*router.push\(stepHref\(courseId, lessonId\)\)/);
  assert.match(cards,/router.push\(journeyHref\(data\?\.id\)\)/);
  assert.match(cards,/router.push\(stepHref\(data\?\.courseId, data\?\.id\)\)/);
  const intro=read("app/lesson/[courseId]/[lessonId]/learn-intro/page.tsx");
  assert.equal((intro.match(/stepHref\(lesson\?\.courseId, lesson\?\.id, "bites"\)/g)||[]).length,2);
  assert.match(intro,/useGetLessonWithContents\(lessonId\)/);
  assert.match(intro,/if \(isError \|\| \(!isLoading && !lesson\)\)/);
  const context=read("contexts/LessonContext.tsx");
  assert.match(context,/getLessonWithContents\(lessonId\)/);
  assert.match(context,/learnerLessonKey\("lesson_progress", learnerId, lessonId\)/);
  assert.match(context,/learnerLessonKey\("quiz_results", learnerId, lessonId\)/);
  assert.match(context,/router.push\(stepHref\(courseId, lessonId, "completed"\)\)/);
  assert.match(read("app/lesson/[courseId]/[lessonId]/completed/page.tsx"),/router.push\(journeyHref\(courseId\)\)/);
});
