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
test("all 21 Production Journeys and 39 Steps have distinct exact aliases", () => {
  assert.equal(journeyAliases.length,21);
  assert.equal(journeyAliases.reduce((n,j)=>n+j.steps.length,0),39);
  const pairs = buildLessonRewrites();
  assert.equal(pairs.length,21+39*3);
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


test("reconciliation preserves every shared Staging alias and pins all additional Production Steps", () => {
  const expected = [
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "2dfcd37e-364e-4490-a8ef-7e3b18caa6c6",
    "alias": "/yoruba/j1/step1"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "8846952a-c81c-48d0-8ed9-3e73dc0f8268",
    "alias": "/yoruba/j1/step2"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "21c7831c-49b6-460e-a36a-f9b38005ac5d",
    "alias": "/yoruba/j1/step3"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "ae0c2832-3052-4b1a-9735-24d384dbf52f",
    "alias": "/yoruba/j1/step4"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "47b36ea5-a032-4002-bd89-cf0779943bb7",
    "alias": "/yoruba/j1/step5"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "45214cab-bfaa-4d5d-9d96-dbd5ed1511ab",
    "alias": "/yoruba/j1/step6"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "39ac08b7-9311-422c-8077-315b0440b708",
    "alias": "/yoruba/j1/step7"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "c6d590be-13e2-4b21-b1a9-797d9f3967d3",
    "alias": "/yoruba/j1/step8"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "be5d57e3-2583-471d-ba24-28afd9546d29",
    "alias": "/yoruba/j1/step9"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "51b5324a-f386-4c82-a517-c9138cf309c8",
    "alias": "/yoruba/j1/step10"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "9186fc6d-5608-40f9-beae-e5466aa4c366",
    "alias": "/yoruba/j1/step11"
  },
  {
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "lessonId": "c1d22ea2-f83a-4736-ab31-c0ee8339e667",
    "alias": "/yoruba/j1/step12"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "6b970848-204d-4c6a-a982-c288757395c5",
    "alias": "/yoruba/j2/step1"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "bd630fa0-886a-4a3a-881c-da904d3cf21c",
    "alias": "/yoruba/j2/step2"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "33ee4b42-89e9-47a7-b72c-2c34cd7666c0",
    "alias": "/yoruba/j2/step3"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "35aab924-50ab-45b6-8def-1b6cf2bc86dc",
    "alias": "/yoruba/j2/step4"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "c99592d3-2682-41ef-82f0-81e06ebed18d",
    "alias": "/yoruba/j2/step5"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "1aeec9a2-8741-4de9-95bf-9bf8dafa0fcc",
    "alias": "/yoruba/j2/step6"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "fffcbea2-b6f6-4756-b37e-77d3988ec440",
    "alias": "/yoruba/j2/step7"
  },
  {
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "lessonId": "69994bcf-984d-4445-b0d0-620d06a42e0d",
    "alias": "/yoruba/j2/step8"
  },
  {
    "courseId": "37cdc861-10e8-4a63-ac71-005e211c2ca5",
    "lessonId": "182e84be-7719-4308-b070-1c3e5da9ed2a",
    "alias": "/yoruba/j3/step1"
  },
  {
    "courseId": "8dc05e8f-a728-4bff-ad7b-4d0c4d87521d",
    "lessonId": "35016fa2-3750-4aeb-b880-cfa69bada4cb",
    "alias": "/yoruba/j4/step1"
  },
  {
    "courseId": "00ffc360-c606-4a7a-a1e2-2b70041e8b36",
    "lessonId": "7eeb8340-a5cd-46df-8a20-d575ab2439ae",
    "alias": "/yoruba/j5/step1"
  },
  {
    "courseId": "a6b6552f-777a-4c47-8cf6-9108107c4bcb",
    "lessonId": "eb324693-6022-45e6-a4b8-9ce262e86fd5",
    "alias": "/yoruba/j6/step1"
  },
  {
    "courseId": "4900cd31-4c89-4894-abc3-806b4013be19",
    "lessonId": "ef7ef66b-b9d2-4050-b2ac-d95dd3488f9c",
    "alias": "/yoruba/j7/step1"
  },
  {
    "courseId": "569bccd3-3448-48fb-8dc8-55484646628d",
    "lessonId": "b94c8321-1511-4b26-8312-2df7a64fc8e9",
    "alias": "/yoruba/j8/step1"
  },
  {
    "courseId": "d9fd0a23-390a-4545-aa0e-1fd2e21f2933",
    "lessonId": "fb72fe8b-49c4-4dda-9b71-8aa4bd0c67fa",
    "alias": "/yoruba/j9/step1"
  },
  {
    "courseId": "d000abee-d35b-472c-9eec-3ffd91f731ba",
    "lessonId": "bf168d25-8014-4e77-8211-46416ca02227",
    "alias": "/yoruba/j10/step1"
  },
  {
    "courseId": "e1e7aaf9-7d5f-4d96-b0ec-fa8ebbb47ff2",
    "lessonId": "efa1139c-d9dc-48ed-abf2-08c4c2e053fc",
    "alias": "/yoruba/j11/step1"
  },
  {
    "courseId": "ab65e9e5-878d-44b2-98a9-4d83e8002a5a",
    "lessonId": "3996f003-1ae3-4d28-8daf-4ef8a9b71908",
    "alias": "/yoruba/j12/step1"
  },
  {
    "courseId": "b49506bc-cfff-4fb7-b549-02088e76465b",
    "lessonId": "a32b7148-a0bf-4f45-89a4-144dcb77f458",
    "alias": "/yoruba/j13/step1"
  },
  {
    "courseId": "d6e73f14-b02d-4ea6-9949-49c0277b84ba",
    "lessonId": "8c2c3841-9b49-46c6-9804-d7193b9a760e",
    "alias": "/yoruba/j14/step1"
  },
  {
    "courseId": "2f22b855-b5cc-49da-b7fb-bfdf0eecba0b",
    "lessonId": "3b21dd96-2d39-48e4-99f8-9f450037e882",
    "alias": "/yoruba/j15/step1"
  },
  {
    "courseId": "6c704091-4111-480e-be4e-038c2a12540c",
    "lessonId": "ac112c42-0924-4970-8290-780246aec54e",
    "alias": "/yoruba/j16/step1"
  },
  {
    "courseId": "097bfeaa-9570-408e-b12c-c1518698eaa1",
    "lessonId": "8d7bb08b-68b5-4315-9301-b9441e59d48e",
    "alias": "/yoruba/j17/step1"
  },
  {
    "courseId": "e301d991-0d6c-4811-8e92-55d47ac996ee",
    "lessonId": "d9848b12-50ef-4a83-b96a-3466e774fa9b",
    "alias": "/yoruba/j18/step1"
  },
  {
    "courseId": "192930b6-1a9f-4b57-b652-744dd9fc01a9",
    "lessonId": "e196cdec-af71-4a87-95db-68a50967d603",
    "alias": "/yoruba/j19/step1"
  },
  {
    "courseId": "4592b7b2-2991-4aed-ab07-798c77b6ffd9",
    "lessonId": "db95dcc8-e4b9-4285-919d-4396934ebe81",
    "alias": "/yoruba/j20/step1"
  },
  {
    "courseId": "f6d345f4-f1c6-4e39-b8b5-8ed84727c913",
    "lessonId": "adec8446-640d-4792-9019-f5a8b00a421b",
    "alias": "/yoruba/j21/step1"
  }
];
  for (const r of expected) assert.equal(stepHref(r.courseId,r.lessonId),r.alias);
  assert.equal(expected.length,39);
  assert.equal(expected.filter(r=>r.alias.startsWith("/yoruba/j2/")).length,8);
});
