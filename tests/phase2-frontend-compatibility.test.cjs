/**
 * Phase 2 UI policy / flag compatibility.
 * Compile the real TypeScript modules with the repository's TypeScript dependency.
 * Mock only external React/query hooks; never contact the staging API.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
function loadTS(file, mocks = {}) {
  const filename = path.join(root, file);
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const m = new Module(filename, module);
  m.filename = filename;
  m.paths = Module._nodeModulePaths(path.dirname(filename));
  const originalRequire = m.require.bind(m);
  m.require = (name) => Object.prototype.hasOwnProperty.call(mocks, name)
    ? mocks[name] : originalRequire(name);
  m._compile(compiled, filename);
  return m.exports;
}

test("existing tile decision cases are actually executed by CI", () => {
  const policy = loadTS("lib/subscription-gating/tileAccess.ts");
  const policyCases = loadTS("lib/subscription-gating/tileAccess.policy.test.ts", {
    "./tileAccess": policy,
  });
  policyCases.verifyTileAccessPolicy();
  assert.equal(policyCases.tilePolicyCases.length, 8);
  assert.equal(policy.resolveTileAccess({
    isActive: false, isFreePreview: true, entitlement: "granted",
  }), "admin_inactive");
  assert.equal(policy.resolveTileAccess({
    isActive: true, isFreePreview: false, entitlement: "unavailable",
  }), "unavailable");
});

test("free-preview lesson ID is narrow and does not unlock a whole Journey", () => {
  const free = loadTS("lib/subscription-gating/freePreview.ts");
  assert.equal(free.isFreePreviewLesson(free.FREE_PREVIEW_LESSON_ID), true);
  assert.equal(free.isFreePreviewLesson(free.FREE_PREVIEW_JOURNEY_ID), false);
  assert.equal(free.isFreePreviewJourney(free.FREE_PREVIEW_JOURNEY_ID), true);
  assert.equal(free.isFreePreviewLesson("not-an-authorized-lesson"), false);
});

test("frontend OFF does not query entitlement and preserves legacy accessible state", () => {
  const previous = process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE;
  let lastOptions;
  try {
    delete process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE;
    const hook = loadTS("lib/subscription-gating/useSubscriptionEntitlement.ts", {
      "@tanstack/react-query": { useQuery: options => {
        lastOptions = options;
        return { isPending: true, isError: false, data: null };
      }},
      "@/services/axiosInstance": { __esModule: true, default: { get: () => {
        throw Error("network requests prohibited in this test");
      } }},
      "@/contexts/UserContext": { useUser: () => ({ userDetails: { id: "free-user" } }) },
    });
    let result = hook.useSubscriptionEntitlement();
    assert.equal(result.state, "granted");
    assert.equal(lastOptions.enabled, false);
    process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE = "false";
    result = hook.useSubscriptionEntitlement();
    assert.equal(result.state, "granted");
    assert.equal(lastOptions.enabled, false);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE;
    else process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE = previous;
  }
});

test("frontend ON handles free, paid, unavailable and unauthenticated states", () => {
  const previous = process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE;
  let user = "free-user";
  let queryResult = { isPending: true, isError: false, data: null };
  let lastOptions;
  try {
    process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE = "true";
    const hook = loadTS("lib/subscription-gating/useSubscriptionEntitlement.ts", {
      "@tanstack/react-query": { useQuery: options => {
        lastOptions = options;
        return queryResult;
      }},
      "@/services/axiosInstance": { __esModule: true, default: { get: () => {
        throw Error("network requests prohibited in this test");
      } }},
      "@/contexts/UserContext": { useUser: () => ({ userDetails: user ? { id: user } : null }) },
    });
    assert.equal(hook.useSubscriptionEntitlement().state, "loading");
    assert.equal(lastOptions.enabled, true);
    queryResult = { isPending: false, isError: false, data: { hasAccess: false } };
    assert.equal(hook.useSubscriptionEntitlement().state, "denied");
    queryResult = { isPending: false, isError: false, data: { hasAccess: true } };
    assert.equal(hook.useSubscriptionEntitlement().state, "granted");
    queryResult = { isPending: false, isError: true, data: null };
    const error = hook.useSubscriptionEntitlement();
    assert.equal(error.state, "unavailable");
    assert.equal(error.isUnavailable, true);
    user = "";
    assert.equal(hook.useSubscriptionEntitlement().state, "loading");
    assert.equal(lastOptions.enabled, false);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE;
    else process.env.NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE = previous;
  }
});


test("home dashboard Journey and Step cards apply the same access policy as listing pages", () => {
  const journey = fs.readFileSync(path.join(root, "components/dashboard/PopularCourses.tsx"), "utf8");
  const step = fs.readFileSync(path.join(root, "components/dashboard/ProgressSection.tsx"), "utf8");
  for (const [name, content] of [["Journey", journey], ["Step", step]]) {
    assert.match(content, /useSubscriptionEntitlement\(\)/, `${name} must request entitlement`);
    assert.match(content, /resolveTileAccess\(\{/, `${name} must resolve the shared tile policy`);
    assert.match(content, /<SubscriptionTileOverlay state=\{tileState\}/, `${name} must display the shared overlay`);
    assert.match(content, /isClickable=\{gatingEnabled \? tileState === "accessible" :/, `${name} must block navigation when access is denied`);
    assert.match(content, /NEXT_PUBLIC_ZABBOT_SUBSCRIPTION_GATING_ENFORCE/, `${name} must retain the feature flag`);
  }
  assert.match(journey, /isFreePreviewJourney\(lessonProgressData\?\.id\)/);
  assert.match(step, /isFreePreviewLesson\(lessonData\?\.id\)/);
  assert.match(step, /lessonData\?\.course\?\.isActive !== false/);
});


test("Steps page keeps each Journey's Admin-defined order ahead of inactive Journeys", () => {
  const { orderStepsByJourney } = loadTS("lib/steps/orderStepsByJourney.ts");
  const active = { isActive: true, orderNumber: 1 };
  const inactive = { isActive: false, orderNumber: 2 };
  // Recreates staging: 16 inactive first Steps with orderNumber=1 must NOT
  // displace Show You Care (#2) or Introductions (#3) from top row.
  const records = [
    ...Array.from({ length: 16 }, (_, i) => ({
      id: `inactive-${i}`, courseId: `journey-${i}`,
      orderNumber: 1, course: inactive,
    })),
    { id: "intro", courseId: "first", orderNumber: 3, course: active },
    { id: "hello", courseId: "first", orderNumber: 1, course: active },
    { id: "care", courseId: "first", orderNumber: 2, course: active },
  ];
  const ordered = orderStepsByJourney(records);
  assert.deepEqual(ordered.slice(0, 3).map(x => x.id), ["hello", "care", "intro"]);
  assert.equal(ordered.length, records.length);
  assert.deepEqual(records.slice(-3).map(x => x.id), ["intro", "hello", "care"]);
});

test("multiple active Journeys follow Admin Journey order and preserve their Step order", () => {
  const { orderStepsByJourney } = loadTS("lib/steps/orderStepsByJourney.ts");
  const steps = [
    { id: "b2", courseId: "b", orderNumber: 2, course: { isActive: true, orderNumber: 2 } },
    { id: "a2", courseId: "a", orderNumber: 2, course: { isActive: true, orderNumber: 1 } },
    { id: "b1", courseId: "b", orderNumber: 1, course: { isActive: true, orderNumber: 2 } },
    { id: "a1", courseId: "a", orderNumber: 1, course: { isActive: true, orderNumber: 1 } },
  ];
  assert.deepEqual(orderStepsByJourney(steps).map(x => x.id), ["a1", "a2", "b1", "b2"]);
});


test("Steps page hamburger and dropdown stack above the lesson grid", () => {
  const page = fs.readFileSync(path.join(root, "app/user-dashboard/steps/page.tsx"), "utf8");
  assert.match(page, /<header className="relative z-\[200\]/, "settings header must stack above the Steps grid");
  assert.match(page, /z-\[201\] hidden lg:flex shrink-0 pointer-events-auto/, "settings trigger must remain interactive");
  assert.match(page, /<section className="relative z-0 mt-30">/, "Steps grid must remain in lower stacking context");
  assert.match(page, /pointer-events-none absolute bg-cover/, "decorative clouds must not intercept clicks");
});


test("Home Steps carousel reuses the Steps page Journey-first ordering and language-scoped data", () => {
  const home = fs.readFileSync(path.join(root, "components/dashboard/ProgressSection.tsx"), "utf8");
  assert.match(home, /useGetLanguageLessons\(userDetails\?\.languageId\)/);
  assert.match(home, /orderStepsByJourney\(allLessonsData\.data\)/);
  assert.doesNotMatch(home, /useGetAllLessons\(/);
  assert.doesNotMatch(home, /Number\(Boolean\(b\?\.isActive\)\)/);
  const { orderStepsByJourney } = loadTS("lib/steps/orderStepsByJourney.ts");
  const first = { isActive: true, orderNumber: 1 };
  const twelfth = { isActive: false, orderNumber: 12 };
  const shuffled = [
    { id: "directions", courseId: "journey12", orderNumber: 1, course: twelfth },
    { id: "origins", courseId: "journey1", orderNumber: 5, course: first },
    { id: "intro", courseId: "journey1", orderNumber: 3, course: first },
    { id: "hello", courseId: "journey1", orderNumber: 1, course: first },
    { id: "care", courseId: "journey1", orderNumber: 2, course: first },
    { id: "know", courseId: "journey1", orderNumber: 4, course: first },
  ];
  assert.deepEqual(orderStepsByJourney(shuffled).map(x => x.id),
    ["hello", "care", "intro", "know", "origins", "directions"]);
});


test("Release B #5: Daily Word congratulations remains outside the conditional card state", () => {
  const src = fs.readFileSync(path.join(root, "components/dashboard/UserGoals.tsx"), "utf8");
  const modalIndex = src.lastIndexOf("<CongratulationsModal");
  const cardsEnd = src.lastIndexOf("      )}");
  assert.ok(modalIndex > cardsEnd, "congratulations modal must survive transition to completed-goal card");
  assert.equal((src.match(/<CongratulationsModal/g) || []).length, 1);
  assert.match(src, /completeGoal\(\s*\(\) => \{\s*setShowCongrats\(true\)/);
  assert.doesNotMatch(src, /if \(!isGoalComplete\) \{\s*setShowCongrats\(true\)/);
  assert.match(src, /onClose=\{\(\) => \{\s*setShowCongrats\(false\)/);
});

test("Release B #2: Pàrà word changes remount feedback and new recordings clear old results", () => {
  const page = fs.readFileSync(path.join(root, "app/premium/pronounce-with-para/page.tsx"), "utf8");
  const selected = fs.readFileSync(path.join(root, "components/premium/pwp/SelectedPwpScreen.tsx"), "utf8");
  assert.match(page, /<SelectedPwpScreen key=\{selectedPwpItem\.id\} data=\{selectedPwpItem\}/);
  assert.match(page, /selectedPwpItem\?\.id === selectedItem/);
  assert.match(selected, /setProcessedData\(null\);\s*setFeedbackError\(null\);\s*if \(audioURL\)/);
  assert.match(selected, /setAudioURL\(null\);\s*setWavDownloadUrl\(null\);\s*chunks\.current = \[\]/);
  assert.match(selected, /mediaRecorderRef\.current\?\.stream\.getTracks\(\)\.forEach/);
});

test("Release B #3: learner labels use Journey > Step > Bite", () => {
  const cards = fs.readFileSync(path.join(root, "components/dashboard/UserLessonDataComponent.tsx"), "utf8");
  const english = JSON.parse(fs.readFileSync(path.join(root, "public/data/languageData/englishDataSet/userDashboard.json"), "utf8"));
  const steps = fs.readFileSync(path.join(root, "components/dashboard/Lessons/AllSteps.tsx"), "utf8");
  const journeys = fs.readFileSync(path.join(root, "components/dashboard/Lessons/AllCourses.tsx"), "utf8");
  const ready = fs.readFileSync(path.join(root, "components/lessons/LessonOneReady.tsx"), "utf8");
  assert.equal(english.immersion_tagline, "Immerse yourself in Yorùbá, one Step at a time");
  assert.equal(english.journey_grows, "Your Journey grows with every Step you finish.");
  assert.match(cards, /biteCount === 1 \? copy\.bite : copy\.bites/);
  assert.match(cards, /data\?\.isActive === false && Number\.isInteger\(planned\) && planned > 0/);
  const copy = fs.readFileSync(path.join(root, "lib/dashboard/tileCopy.ts"), "utf8");
  assert.match(copy, /bite: "Bite",\s*bites: "Bites"/);
  assert.doesNotMatch(cards, /data\?\.totalContents === 1 \? "spark" : "sparks"/);
  assert.match(steps, /subtitle="No Steps yet"/);
  assert.match(journeys, /subtitle="No Journeys yet"/);
  assert.match(ready, /Finish this Step and see what awaits you/);
  const intro = fs.readFileSync(path.join(root, "components/lessons/LessonIntro.tsx"), "utf8");
  const introPage = fs.readFileSync(path.join(root, "app/lesson/[courseId]/[lessonId]/learn-intro/page.tsx"), "utf8");
  assert.match(intro, /STEP \{numberToWords\(lessonNumber\)\.toUpperCase\(\)\}/);
  assert.match(introPage, /STEP \{lesson\?\.orderNumber\}/);
  assert.match(introPage, /lesson\?\.totalContents === 1 \? "Bite" : "Bites"/);
});


test("Release B: Bite screen labels the parent lesson as STEP, not LESSON", () => {
  const tracker = fs.readFileSync(path.join(root, "components/lessons/LessonProgressTracker.tsx"), "utf8");
  assert.match(tracker, /STEP \{lessonNumber\}/);
  assert.doesNotMatch(tracker, /LESSON \{lessonNumber\}/);
});


test("Release B: Bite Home icon only opens confirmation; navigation requires Exit", () => {
  const source = fs.readFileSync(path.join(root, "components/lessons/LessonContent.tsx"), "utf8");
  const homeIcon = source.match(/<img\s+src="\/lessons\/lessons-home\.svg"[\s\S]*?\/>/);
  assert.ok(homeIcon, "Bite Home icon must exist");
  assert.doesNotMatch(homeIcon[0], /onClick=/, "nested icon click must not bypass exit confirmation");
  assert.match(source, /onClick=\{\(\) => \{\s*setHomeModal\(true\);\s*\}\}/);
  assert.match(source, /title="Leave this Step\?"/);
  assert.match(source, /onClick=\{\(\) => setHomeModal\(false\)\}/);
  assert.match(source, /onClick=\{handleRedirectHome\}/);
  const redirect = source.match(/const handleRedirectHome = \(\) => \{[\s\S]*?\n  \};/);
  assert.ok(redirect);
  assert.match(redirect[0], /router\.push\("\/user-dashboard"\)/);
});


test("Flashcards Dashboard return never renders uninitialized localized dashboard", () => {
  const flashcards = fs.readFileSync(path.join(root, "app/flashcards/flash-cards/page.tsx"), "utf8");
  const dashboard = fs.readFileSync(path.join(root, "app/user-dashboard/page.tsx"), "utf8");
  assert.match(flashcards, /const handleGoToDashboard = \(\) => \{[\s\S]*?router\.push\("\/user-dashboard"\)/);
  assert.match(dashboard, /if \(isLanguageLoading\) \{\s*return <Loader \/>;\s*\}/);
  assert.match(dashboard, /usePageLanguage\("userDashboard"\)/);
});

test("Dashboard layout never paints a broken image source during first render", () => {
  const layout = fs.readFileSync(path.join(root, "app/user-dashboard/layout.tsx"), "utf8");
  assert.match(layout, /useState<string \| null>\(null\)/);
  assert.match(layout, /\{timeSunMoonLink && \(/);
  assert.match(layout, /src=\{timeSunMoonLink\}/);
  assert.doesNotMatch(layout, /src=\{"#"\}/);
});


test("Word of Day success callback opens congratulations only after goal mutation succeeds", () => {
  const context = fs.readFileSync(path.join(root, "contexts/UserContext.tsx"), "utf8");
  const widget = fs.readFileSync(path.join(root, "components/dashboard/UserGoals.tsx"), "utf8");
  assert.match(context, /const completeGoal = \(\s*onSuccess\?: \(\) => void,\s*onError\?: \(error: unknown\) => void/);
  assert.match(context, /completeUserDailyGoal\([\s\S]*?onSuccess: \(\) => \{\s*onSuccess\?\.\(\);/);
  assert.match(context, /onError: \(error: unknown\) => \{\s*onError\?\.\(error\);/);
  assert.match(widget, /completeGoal\(\s*\(\) => \{\s*setShowCongrats\(true\);/);
  assert.match(widget, /<CongratulationsModal[\s\S]*?isOpen=\{showCongrats\}/);
  assert.match(widget, /onClose=\{\(\) => \{\s*setShowCongrats\(false\);/);
});

test("Word of Day goal completion refuses to report success if user or goal is unavailable", () => {
  const context = fs.readFileSync(path.join(root, "contexts/UserContext.tsx"), "utf8");
  assert.match(context, /if \(!userDetails\?\.id \|\| !goalId\) \{\s*onError\?\.\(new Error\("Daily goal is not ready to complete"\)\);\s*return;/);
  assert.match(context, /void refetchGoals\(\);/);
});


test("Pàrà preserves approved score, graph, and feedback wording", () => {
  const scorebar = fs.readFileSync(path.join(root, "components/general/Scorebar.tsx"), "utf8");
  const practice = fs.readFileSync(path.join(root, "components/premium/pwp/SelectedPwpScreen.tsx"), "utf8");
  const inLesson = fs.readFileSync(path.join(root, "components/lessons/contents/InLessonRecordWithPara.tsx"), "utf8");
  assert.match(scorebar, /Pronunciation Accuracy:/);
  assert.doesNotMatch(scorebar, /Transcript comparison estimate/);
  assert.match(practice, /Number\.isFinite\(processedData\.finalScore\)/);
  assert.doesNotMatch(practice, /Waveform comparison \(not a pitch or tone graph\)/);
  assert.match(inLesson, /Quality of Intonation \(Comparison\)/);
  assert.doesNotMatch(inLesson, /Waveform comparison \(not tonal accuracy\)/);
});


test("Pàrà recording sends the real MediaRecorder format and reports scoring failures", () => {
  const screen = fs.readFileSync(path.join(root, "components/premium/pwp/SelectedPwpScreen.tsx"), "utf8");
  assert.match(screen, /mediaRecorder\.mimeType \|\| chunks\.current\[0\]\?\.type/);
  assert.match(screen, /new Blob\(chunks\.current, \{ type: recordedType \}\)/);
  assert.match(screen, /recording-\$\{randomSuffix\}\.\$\{extension\}/);
  assert.doesNotMatch(screen, /new Blob\(chunks\.current, \{ type: "audio\/wav" \}\)/);
  assert.match(screen, /role="alert"/);
  assert.match(screen, /isSubscriptionRequiredError\(error\)/);
  assert.match(screen, /subscriptionRequiredMessage\("para"\)/);
  assert.match(screen, /Number\.isFinite\(Number\(feedbackRes\.data\.finalScore\)\)/);
});


test("Pàrà in-Bite feedback explicitly explains a premium subscription 403", () => {
  const source = fs.readFileSync(path.join(root, "components/lessons/contents/InLessonRecordWithPara.tsx"), "utf8");
  assert.match(source, /isSubscriptionRequiredError\(error\)/);
  assert.match(source, /subscriptionRequiredMessage\("para"\)/);
});


test("Pàrà audio download uses decoded, true RIFF PCM WAV; API keeps browser recording", () => {
  const converter = fs.readFileSync(path.join(root, "lib/audio/convertRecordingToWav.ts"), "utf8");
  const practice = fs.readFileSync(path.join(root, "components/premium/pwp/SelectedPwpScreen.tsx"), "utf8");
  const bite = fs.readFileSync(path.join(root, "components/lessons/contents/InLessonRecordWithPara.tsx"), "utf8");
  assert.match(converter, /decodeAudioData\(source\.slice\(0\)\)/);
  for (const header of ['"RIFF"', '"WAVE"', '"fmt "', '"data"']) {
    assert.ok(converter.includes(header), "Missing WAV header " + header);
  }
  assert.match(converter, /setInt16\(offset, pcm, true\)/);
  assert.match(converter, /new Blob\(\[wav\], \{ type: "audio\/wav" \}\)/);
  for (const screen of [practice, bite]) {
    assert.match(screen, /convertRecordingToWav\(blob\)/);
    assert.match(screen, /setWavDownloadUrl\(convertedToWav \? url : null\)/);
    assert.match(screen, /download=\{.*\.wav/);
    assert.match(screen, /Download WAV/);
    assert.match(screen, /formData\.append\("file", blob, fileName\)/);
  }
});

test("quiz learning rounds remain independent of historical points and completion", async () => {
  // Exercise the actual component with a small hook/JSX harness; no API calls.
  const source = fs.readFileSync(path.join(root, "components/lessons/QuizRenderer.tsx"), "utf8");
  const parent = fs.readFileSync(path.join(root, "components/lessons/LessonContent.tsx"), "utf8");
  assert.match(parent, /<QuizRenderer\s+key=\{currentQuiz\?\.id\}/);
  assert.doesNotMatch(source, /Practice this question again|\(no points\)|attempt-status/);
  const previousFlag = process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED;
  process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED = "true";
  try {
    for (const quizType of ["MULTIPLE_CHOICE", "FILL_IN_BLANK"]) {
      for (const scenario of [
        { answers: [false, false, false], historical: true, expected: 0 },
        { answers: [false, true], historical: true, expected: 0 },
        { answers: [true], historical: false, expected: 1 },
        { answers: [false, false, true], historical: false, expected: 0 },
        { answers: [true], historical: true, expected: 0 },
      ]) {
        let cursor = 0;
        const state = [];
        const submitted = [];
        const calls = [];
        const nodes = [];
        const jsx = (type, props) => {
          const node = { type, props: props || {} };
          nodes.push(node);
          return node;
        };
        const mockReact = {
          useState(initial) {
            const index = cursor++;
            if (!(index in state)) state[index] = initial;
            return [state[index], value => {
              state[index] = typeof value === "function" ? value(state[index]) : value;
            }];
          },
        };
        const filename = path.join(root, "components/lessons/QuizRenderer.tsx");
        const compiled = ts.transpileModule(source, {
          fileName: filename,
          compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
            esModuleInterop: true,
          },
        }).outputText;
        const m = new Module(filename, module);
        m.filename = filename;
        m.paths = Module._nodeModulePaths(path.dirname(filename));
        const mocks = {
          react: mockReact,
          "react/jsx-runtime": { jsx, jsxs: jsx },
          "../InAppButton": { __esModule: true, default: "InAppButton" },
          "../CustomSpinner": { CustomSpinner: "Spinner" },
          "./QuizSuccessModal": { __esModule: true, default: "SuccessModal" },
          "./QuizFailureModal": { __esModule: true, default: "FailureModal" },
          "react-icons/fa6": { FaKeyboard: "Keyboard" },
          "react-icons/io": { IoIosSend: "SendIcon" },
          "@/utilities/utilities": { removeYorubaDiacritics: x => x },
          "next-alert": { useAlert: () => ({ addAlert: () => { throw Error("Unexpected grading failure"); } }) },
          "@/services/axiosInstance": { __esModule: true, default: {
            async post(url, body) {
              assert.equal(url, "/lessons/quizzes/q1/submit-answer");
              assert.equal(typeof body.answer, "string");
              const index = calls.length;
              calls.push(body.answer);
              const correct = scenario.answers[index];
              return { data: { data: {
                isCorrect: correct, attemptNumber: scenario.historical ? 3 : index + 1,
                completed: scenario.historical || correct || index === 2,
                practiceMode: scenario.historical,
                pointsAwarded: !scenario.historical && correct && index === 0 ? 1 : 0,
                revealedAnswer: correct ? null : "right",
              } } };
            },
          } },
        };
        const originalRequire = m.require.bind(m);
        m.require = name => Object.hasOwn(mocks, name) ? mocks[name] : originalRequire(name);
        m._compile(compiled, filename);
        const render = () => {
          cursor = 0;
          nodes.length = 0;
          m.exports.default({
            quiz: { id: "q1", quizType, options: ["wrong", "right"], correctAnswer: "right", correctOption: "right" },
            onNext() {}, onPrevious() {}, canGoBack: true, isLastQuiz: false,
            onComplete() {}, onQuizSubmit: (...args) => submitted.push(args),
          });
        };
        const next = () => nodes.filter(n => n.type === "InAppButton").at(-1);
        render();
        assert.equal(next().props.disabled, true, "fresh round starts open, even for historical answers");
        for (let index = 0; index < scenario.answers.length; index++) {
          const answer = scenario.answers[index] ? "right" : "wrong";
          if (quizType === "MULTIPLE_CHOICE") {
            const options = nodes.filter(n => n.type === "button" && n.props.children?.type === "span");
            const option = options.find(n => n.props.children.props.children === answer);
            assert.equal(option.props.disabled, false);
            await option.props.onClick();
          } else {
            const input = nodes.find(n => n.type === "input");
            assert.equal(input.props.disabled, false);
            input.props.onChange({ target: { value: answer } });
            render();
            const send = nodes.find(n => n.type === "button" && n.props.children?.type === "SendIcon");
            assert.equal(send.props.disabled, false);
            await send.props.onClick();
          }
          render();
          const complete = scenario.answers[index] || index === 2;
          assert.equal(next().props.disabled, !complete);
          if (!scenario.answers[index]) {
            const modal = nodes.find(n => n.type === "FailureModal");
            assert.equal(modal.props.isAttemptExhausted, index === 2);
            assert.equal(nodes.some(n => n.type === "p" && JSON.stringify(n.props.children).includes("No attempts remaining")), index === 2);
            modal.props.onClose();
            render();
          }
          if (!complete) assert.equal(submitted.length, 0);
        }
        assert.equal(calls.length, scenario.answers.length);
        assert.equal(submitted.length, 1);
        assert.equal(submitted[0][3], scenario.answers.length);
        assert.equal(submitted[0][4], scenario.expected);
      }
    }
  } finally {
    if (previousFlag === undefined) delete process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED;
    else process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED = previousFlag;
  }
});

test("QZ-001: lesson, course and quiz records belong only to their learner", () => {
  const { learnerLessonKey, restoreLessonPosition, restoreQuizResults, ownsStoredCourse } =
    loadTS("lib/lessons/learnerProgressStorage.ts");
  const storage = new Map();
  const key = (kind, user, id) => learnerLessonKey(kind, user, id);
  const restore = user => restoreLessonPosition(storage.get(key("lesson_progress", user, "step-1")) || null, 4, 3);
  const start = { contentIndex: -1, quizIndex: -1, step: "intro" };
  for (const kind of ["lesson_progress", "user_course", "quiz_results"]) {
    assert.equal(key(kind, "", "step-1"), "");
    assert.notEqual(key(kind, "learner-a", "step-1"), key(kind, "learner-b", "step-1"));
  }
  storage.set("lesson_progress_step-1", JSON.stringify({ contentIndex: 4, quizIndex: -1, step: "lesson-completed" }));
  storage.set(key("lesson_progress", "learner-a", "step-1"), JSON.stringify({ contentIndex: 4, quizIndex: -1, step: "lesson-completed" }));
  assert.deepEqual(restore("learner-b"), start);
  storage.set(key("lesson_progress", "learner-b", "step-1"), JSON.stringify({ contentIndex: 1, quizIndex: -1, step: "content" }));
  assert.deepEqual(restore("learner-a"), { contentIndex: 3, quizIndex: -1, step: "lesson-completed" });
  assert.deepEqual(restore("learner-b"), { contentIndex: 1, quizIndex: -1, step: "content" });
  const quiz = { quizId: "q1", userAnswer: "right", isCorrect: true, attemptNumber: 1, scoreEarned: 1, timestamp: "2026-12-08T00:00:00Z" };
  storage.set(key("quiz_results", "learner-a", "step-1"), JSON.stringify([quiz]));
  assert.deepEqual(restoreQuizResults(storage.get(key("quiz_results", "learner-b", "step-1")) || null), []);
  assert.deepEqual(restoreQuizResults(storage.get(key("quiz_results", "learner-a", "step-1")), ["q1"]), [quiz]);
  assert.deepEqual(restoreQuizResults(JSON.stringify([quiz]), ["q2"]), []);
  assert.deepEqual(restoreQuizResults("{broken"), []);
  assert.deepEqual(restoreQuizResults(JSON.stringify([null, {}, { ...quiz, attemptNumber: 99 }])), []);
  for (const raw of ["{broken", "null", "[]", JSON.stringify({ contentIndex: -3, quizIndex: -1, step: "content" }), JSON.stringify({ contentIndex: 99, quizIndex: -1, step: "content" }), JSON.stringify({ contentIndex: 1, quizIndex: 99, step: "quiz" }), JSON.stringify({ contentIndex: 1, quizIndex: -1, step: "unknown" })]) {
    assert.deepEqual(restoreLessonPosition(raw, 4, 3), start);
  }
  assert.deepEqual(restoreLessonPosition(JSON.stringify({ contentIndex: 1, quizIndex: -1, step: "content", contentId: "removed" }), 4, 3, ["c1", "c2", "c3", "c4"]), start);
  const course = { id: "record-a", userId: "learner-a", courseId: "journey-1", progress: 50 };
  assert.equal(ownsStoredCourse(course, "learner-a", "journey-1"), true);
  assert.equal(ownsStoredCourse(course, "learner-b", "journey-1"), false);
  assert.equal(ownsStoredCourse(course, "learner-a", "journey-2"), false);
});

test("QZ-001: provider and completion page share learner scoping and reject stale callbacks", () => {
  const context = fs.readFileSync(path.join(root, "contexts/LessonContext.tsx"), "utf8");
  const completion = fs.readFileSync(path.join(root, "app/lesson/[courseId]/[lessonId]/completed/page.tsx"), "utf8");
  for (const source of [context, completion]) {
    assert.match(source, /learnerLessonKey\("quiz_results", learnerId, lessonId\)/);
    assert.doesNotMatch(source, /\x60quiz_results_\$\{lessonId\}\x60/);
  }
  assert.match(context, /learnerLessonKey\("lesson_progress", learnerId, lessonId\)/);
  assert.match(context, /learnerLessonKey\("user_course", learnerId, courseId\)/);
  assert.match(context, /if \(!scope \|\| !USER_COURSE_KEY \|\| !QUIZ_RESULTS_KEY\) return/);
  assert.match(context, /if \(!current\(\)\) return/);
  assert.match(context, /!current\(\) \|\| !ownsStoredCourse\(record, learnerId, courseId\)/);
  assert.match(context, /activeToken\.current !== scopeToken/);
  assert.match(context, /if \(!ready \|\| !hasProgressInteraction/);
  assert.match(completion, /if \(activeKey\.current === QUIZ_RESULTS_KEY\) createUserLesson/);
});

test("billing cancellation display preserves payment history and prevents repeat cancellation", () => {
  const page = fs.readFileSync(path.join(root, "app/user-settings/page.tsx"), "utf8");
  assert.match(page, /subscriptionListing\?\.data\?\.status === "cancelling"/);
  assert.match(page, /CANCELLING — Access until/);
  assert.match(page, /Number\.isFinite\(accessEnd\.getTime\(\)\)/);
  assert.match(page, /confirmSubCancellation &&\s*!isCancelling/);
  assert.match(page, /const showCancellationButton = .*&& !isCancelling;/);
  assert.match(page, /status: item\.status/);
  for (const [card, original] of [["Annual", "Renews once a year."], ["Monthly", "Pause, Stop or Change plan anytime."]]) {
    const source = fs.readFileSync(path.join(root, "components/userProfile/paymentHistory", card + "SubscriptionCard.tsx"), "utf8");
    assert.ok(source.includes('cancellationMessage ?? "' + original + '"'));
    assert.ok(page.includes("<Subscription" + card + " cancellationMessage={cancellationMessage} recurringPrice={actualPrice} />"));
  }
});

test("confirmed cancellation updates only matching cached subscription and refreshes both billing queries", async () => {
  let options;
  let cache = { status: "success", data: { id: "sub-a", status: "active", endDate: "2027-12-07T21:13:36Z" } };
  const invalidated = [];
  const hook = loadTS("services/payment/transactions/tanstack.ts", {
    "./api": {},
    "@tanstack/react-query": {
      useMutation: o => { options = o; return o; },
      useQueryClient: () => ({
        setQueryData: (key, updater) => {
          assert.deepEqual(key, ["getUserSubscriptionListing"]);
          cache = updater(cache);
        },
        invalidateQueries: async ({ queryKey }) => { invalidated.push(queryKey[0]); },
      }),
    },
  });
  hook.useUserSubscriptionCancellation();
  await options.onSuccess({ data: { subscriptionId: "sub-b", cancelledImmediately: false } }, "sub-b");
  assert.equal(cache.data.status, "active");
  await options.onSuccess({ data: { subscriptionId: "sub-a", cancelledImmediately: true } }, "sub-a");
  assert.equal(cache.data.status, "active");
  await options.onSuccess({ data: { subscriptionId: "sub-a", cancelledImmediately: false } }, "sub-a");
  assert.equal(cache.data.status, "cancelling");
  assert.equal(cache.data.endDate, "2027-12-07T21:13:36Z");
  assert.deepEqual(invalidated.slice(-2), ["getUserSubscriptionListing", "getUserPaymentHistory"]);
});

test("restore Change Plan only for eligible recurring subscriptions", () => {
  const page = fs.readFileSync(path.join(root, "app/user-settings/page.tsx"), "utf8");
  assert.match(page, /const showSubscribeButton = currentPlan === "no-subscription";/);
  assert.match(page, /\{showSubscribeButton && \([\s\S]*?onClick=\{openSubscriptionModal\}[\s\S]*?>Subscribe<\/div>/);
  assert.match(page, /const recurringActive = .*status === "active"/);
  assert.match(page, /matchingOptions\?\.eligible === true/);
  assert.match(page, /matchingOptions\.offer\.currentPlan === currentPlan/);
  assert.match(page, /\{showChangePlan && \(/);
  assert.match(page, /schedulePlanChange\(id, offer\.targetPlan\)/);
  assert.match(page, /matchingOptions\?\.scheduled/);
  assert.match(page, /Due today:/);
  assert.match(page, /No additional free trial/);
  assert.match(page, /const showCancellationButton = currentPlan !== "no-subscription" && currentPlan !== "lifetime" && !isCancelling;/);
  assert.match(page, /\{showCancellationButton && \(/);
});

test("plan change dates use full month names and preserve UTC billing dates", () => {
  const page = fs.readFileSync(path.join(root, "app/user-settings/page.tsx"), "utf8");
  for (const field of ["changeOffer.effectiveAt", "changeOffer.firstPaymentAt"]) {
    const expression = 'new Date(' + field + ').toLocaleDateString("en-US", {month: "long", day: "numeric", year: "numeric", timeZone: "UTC"})';
    assert.ok(page.includes(expression), field + " must display an unambiguous date");
  }
  const options = {month: "long", day: "numeric", year: "numeric", timeZone: "UTC"};
  assert.equal(new Date("2026-12-17T00:25:20Z").toLocaleDateString("en-US", options), "December 17, 2026");
  assert.equal(new Date("2027-02-03T00:00:00Z").toLocaleDateString("en-US", options), "February 3, 2027");
});

test("scheduled plan change notices use identical approved wording and full UTC dates", () => {
  const { formatPlanChangeNotice } = loadTS("lib/payment/planChangeNotice.ts");
  const page = fs.readFileSync(path.join(root, "app/user-settings/page.tsx"), "utf8");
  assert.ok(page.includes("formatPlanChangeNotice(result.currentPlan, result.targetPlan, result.effectiveAt)"));
  assert.ok(page.includes("formatPlanChangeNotice(currentPlan, matchingOptions.scheduled.targetPlan, matchingOptions.scheduled.effectiveAt)"));
  for (const [from, to, label] of [["monthly", "annual", "Monthly to Annual"], ["annual", "monthly", "Annual to Monthly"]]) {
    assert.equal(formatPlanChangeNotice(from, to, "2026-12-17T00:25:20Z"), "Your subscription is scheduled to change from " + label + " on December 17, 2026. You will continue to enjoy all your subscription benefits until then, with no additional charge today.");
  }
});

test("flashcard award refresh invalidates every points view only on confirmed award", async () => {
  const { refreshFlashcardAwardQueries } = loadTS("lib/points/refreshFlashcardAwardQueries.ts");
  const calls = [];
  const client = {
    cancelQueries: async ({queryKey}) => { calls.push(["cancel", ...queryKey]); },
    invalidateQueries: async ({queryKey}) => { calls.push(["invalidate", ...queryKey]); },
  };
  for (const result of [undefined, {}, {accepted: false, awarded: true}, {accepted: true, awarded: false}, {accepted: true}]) {
    await refreshFlashcardAwardQueries(client, result);
  }
  assert.deepEqual(calls, []);
  await refreshFlashcardAwardQueries(client, {accepted: true, awarded: true});
  assert.deepEqual(calls, [
    ["cancel", "leaderboard"], ["cancel", "getUserLeaderboard"], ["cancel", "my-points"],
    ["invalidate", "leaderboard"], ["invalidate", "getUserLeaderboard"], ["invalidate", "my-points"],
  ]);
  const page = fs.readFileSync(path.join(root, "app/flashcards/flash-cards/page.tsx"), "utf8");
  assert.match(page, /if \(result\.data\?\.data\?\.accepted\) \{\s*revealedPointsCards\.current\.add\(flashcardId\);\s*void refreshFlashcardAwardQueries\(queryClient, result\.data\.data\)/);
});

test("trial plan change explains first payment in both directions without changing paid copy", () => {
  const { formatTrialPlanChangeNotice } = loadTS("lib/payment/planChangeNotice.ts");
  const end = "2026-12-17T00:25:20Z";
  const now = Date.parse("2026-12-10T00:25:20Z");
  const offer = { currentPlan: "annual", targetPlan: "monthly", effectiveAt: end, firstPaymentAt: end, currency: "USD", nextPaymentAmount: 12.5 };
  assert.equal(formatTrialPlanChangeNotice(offer, end, now), "Your Annual subscription is currently within its free trial period, which ends on December 17, 2026. Your Monthly subscription will begin on that date, and your first payment will be US$12.50.");
  assert.equal(formatTrialPlanChangeNotice({...offer, currentPlan: "monthly", targetPlan: "annual", nextPaymentAmount: 112.5}, end, now), "Your Monthly subscription is currently within its free trial period, which ends on December 17, 2026. Your Annual subscription will begin on that date, and your first payment will be US$112.50.");
  for (const trial of [null, undefined, "", "invalid", "2026-12-09T00:00:00Z", "2026-12-18T00:00:00Z"]) assert.equal(formatTrialPlanChangeNotice(offer, trial, now), null);
  assert.equal(formatTrialPlanChangeNotice(offer, end, Date.parse(end)), null);
  assert.equal(formatTrialPlanChangeNotice({...offer, effectiveAt: "2027-12-17T00:25:20Z", firstPaymentAt: "2027-12-17T00:25:20Z"}, end, now), null);
  assert.equal(formatTrialPlanChangeNotice({...offer, firstPaymentAt: "2027-12-17T00:25:20Z"}, end, now), null);
  const page = fs.readFileSync(path.join(root, "app/user-settings/page.tsx"), "utf8");
  assert.ok(page.includes("formatTrialPlanChangeNotice(changeOffer, subscriptionListing?.data?.trialEndsAt)"));
  assert.ok(page.includes("{trialChangeNotice ? <p>{trialChangeNotice}</p> : ("));
  assert.ok(page.includes("Your current plan continues until the effective date. No additional free trial."));
});

test("PROFILE-001: display names follow the current learner's API profile, never the login snapshot", () => {
  let userDetails = { id: "learner-a", firstName: "Bola" };
  let profile;
  const { useCurrentLearnerFirstName } = loadTS("hooks/useCurrentLearnerFirstName.ts", {
    "@/contexts/UserContext": { useUser: () => ({ userDetails }) },
    "@/services/generalApi/users/mutation": { useGetSingleUserData: () => ({ data: profile }) },
  });
  assert.equal(useCurrentLearnerFirstName(), "User", "no stale login name while loading");
  profile = { data: { id: "learner-a", firstName: "Bola" } };
  assert.equal(useCurrentLearnerFirstName(), "Bola");
  profile = { data: { id: "learner-a", firstName: "Grace" } };
  assert.equal(useCurrentLearnerFirstName(), "Grace", "updated profile without re-login");
  assert.equal(useCurrentLearnerFirstName().charAt(0).toUpperCase(), "G");
  userDetails = { id: "learner-b", firstName: "Other" };
  assert.equal(useCurrentLearnerFirstName(), "User", "reject previous learner's profile");
  profile = { data: { id: "learner-b", firstName: "Tunde" } };
  assert.equal(useCurrentLearnerFirstName(), "Tunde");
  for (const firstName of [null, undefined, 123, "", "   "]) {
    profile = { data: { id: "learner-b", firstName } };
    assert.equal(useCurrentLearnerFirstName(), "User");
  }
  profile = { data: { firstName: "Wrong" } };
  assert.equal(useCurrentLearnerFirstName(), "User", "reject profile without owner ID");
  profile = { data: { id: "learner-b", firstName: "Tunde" } };
  userDetails = { id: "", firstName: "Other" };
  assert.equal(useCurrentLearnerFirstName(), "User", "signed out");
});

test("PROFILE-001: all three display locations use the shared verified first name", () => {
  const files = [
    "app/user-dashboard/page.tsx",
    "app/premium/chat-with-ore/page.tsx",
    "components/lessons/contents/InLessonChatWIthOre.tsx",
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    assert.ok(source.includes('import { useCurrentLearnerFirstName } from "@/hooks/useCurrentLearnerFirstName";'));
    assert.ok(source.includes("const firstName = useCurrentLearnerFirstName();"));
    assert.ok(!source.includes("userDetails?.firstName"));
    assert.ok(source.includes(file === files[0] ? "{firstName}" : "{chatLetter}"));
    if (file !== files[0]) assert.ok(source.includes("const chatLetter = firstName.charAt(0).toUpperCase();"));
  }
});

test("PROFILE-001: existing profile query stays learner-keyed and name edits invalidate it", async () => {
  let userId = "learner-a";
  let queryOptions, mutationOptions;
  const invalidations = [];
  const { useGetSingleUserData, useChangeUserNames } = loadTS("services/generalApi/users/mutation.ts", {
    "@tanstack/react-query": {
      useQuery: (options) => { queryOptions = options; },
      useMutation: (options) => { mutationOptions = options; },
      useQueryClient: () => ({ invalidateQueries: (options) => { invalidations.push(options.queryKey); } }),
    },
    "@/contexts/UserContext": { useUser: () => ({ userDetails: { id: userId } }) },
    "./api": { getSingleUser: () => {}, updateUserNames: () => {} },
  });
  useGetSingleUserData();
  assert.deepEqual(queryOptions.queryKey, ["getSingleUserData", "learner-a"]);
  assert.equal(queryOptions.enabled, true);
  assert.equal(queryOptions.refetchOnMount, "always");
  userId = "learner-b";
  useGetSingleUserData();
  assert.deepEqual(queryOptions.queryKey, ["getSingleUserData", "learner-b"]);
  userId = "";
  useGetSingleUserData();
  assert.equal(queryOptions.enabled, false);
  useChangeUserNames();
  await mutationOptions.onSuccess();
  assert.deepEqual(invalidations, [["getSingleUserData"], ["getUserLeaderboard"], ["leaderboard"]]);
});


test("SUB-UX-001: shared error policy requires an explicit 403 subscription denial", () => {
  const { isSubscriptionRequired, isSubscriptionRequiredError, subscriptionRequiredMessage } =
    loadTS("lib/subscription-gating/subscriptionErrors.ts");
  const denial = { status: "error", code: "SUBSCRIPTION_REQUIRED" };
  assert.equal(isSubscriptionRequired(403, denial), true);
  assert.equal(isSubscriptionRequiredError({ response: { status: 403, data: denial } }), true);
  for (const [status, data] of [
    [401, denial], [429, denial], [503, denial], [200, denial],
    [403, { code: "FORBIDDEN" }], [403, { code: "LOGIN_REQUIRED" }],
    [403, { message: "Subscription required" }], [403, null], [403, "SUBSCRIPTION_REQUIRED"],
    [undefined, denial],
  ]) {
    assert.equal(isSubscriptionRequired(status, data), false);
    assert.equal(isSubscriptionRequiredError({ response: { status, data } }), false);
  }
  for (const error of [undefined, null, new Error("network failure"), {}]) {
    assert.equal(isSubscriptionRequiredError(error), false);
  }
  const suffix = " Please subscribe or renew your subscription to continue.";
  assert.equal(subscriptionRequiredMessage("ore"), "An active subscription is required to chat with Ọ̀rẹ́." + suffix);
  assert.equal(subscriptionRequiredMessage("para"), "An active subscription is required to receive Pàrà pronunciation feedback." + suffix);
  assert.equal(subscriptionRequiredMessage("owe"), "An active subscription is required to use Òwe's SPEAK feature." + suffix);
});

test("SUB-UX-001: all five premium UI surfaces use the shared notice without replacing other errors", () => {
  const read = name => fs.readFileSync(path.join(root, name), "utf8");
  const hook = read("hooks/useServerChat.ts");
  const chat = read("app/premium/chat-with-ore/page.tsx");
  const lessonChat = read("components/lessons/contents/InLessonChatWIthOre.tsx");
  const para = read("components/premium/pwp/SelectedPwpScreen.tsx");
  const lessonPara = read("components/lessons/contents/InLessonRecordWithPara.tsx");
  const owe = read("app/premium/listen-with-owe/page.tsx");
  for (const source of [hook, chat, lessonChat, para, lessonPara, owe]) {
    assert.ok(source.includes("@/lib/subscription-gating/subscriptionErrors"));
  }
  for (const source of [chat, lessonChat, para, lessonPara, owe]) {
    assert.ok(source.includes("@/components/general/SubscriptionRequiredNotice"));
    assert.equal(source.split("<SubscriptionRequiredNotice ").length - 1, 1);
    assert.doesNotMatch(source, /addAlert\(\s*"Subscription required"/);
  }
  assert.ok(hook.includes('const subscriptionRequired = isSubscriptionRequiredError(cause);'));
  assert.ok(hook.includes('? subscriptionRequiredMessage("ore")'));
  assert.ok(hook.includes(': "Unable to send your message. Please try again.",'));
  assert.ok(hook.includes('const error = chatError?.message ?? null;'));
  assert.ok(chat.includes('if (isSubscriptionRequiredError(cause)) {'));
  assert.ok(chat.includes('if (subscriptionRequired) return;'));
  assert.ok(chat.includes('else if (cause?.response?.status === 429)'));
  assert.ok(chat.includes('addAlert("Error", "Unable to send your message. Please try again.", "error");'));
  assert.ok(chat.includes('!loading && !error && Boolean(usage)'));
  assert.ok(chat.includes('{error && !subscriptionRequired && ('));
  assert.ok(chat.includes('text-red-300 mt-4'));
  assert.ok(chat.includes('{subscriptionRequired && error && <SubscriptionRequiredNotice message={error} />}'));
  assert.ok(chat.indexOf('<SubscriptionRequiredNotice') < chat.indexOf('{/* Input box */}'));
  assert.ok(lessonChat.includes('if (isSubscriptionRequired(res.status, data))'));
  assert.ok(lessonChat.includes('setSubscriptionNotice(subscriptionRequiredMessage("ore"))'));
  assert.ok(lessonChat.includes('addAlert("Error", "Failed to send message. Please try again.", "error");'));
  for (const source of [para, lessonPara]) {
    assert.ok(source.includes('isSubscriptionRequiredError(error)'));
    assert.ok(source.includes('subscriptionRequiredMessage("para")'));
  }
  for (const source of [lessonChat, lessonPara]) {
    assert.ok(source.includes('noticeGeneration.current === requestGeneration'));
    assert.ok(source.includes('setSubscriptionNotice(null);'));
    assert.ok(source.includes('{subscriptionNotice && <SubscriptionRequiredNotice message={subscriptionNotice} />}'));
  }
  assert.ok(para.includes('feedbackError.subscriptionRequired'));
  assert.ok(para.includes('<SubscriptionRequiredNotice message={feedbackError.message} />'));
  assert.ok(para.includes('role="alert"'));
  assert.ok(para.includes('apiError.response?.data?.message || "Pàrà comparison failed. Please try again."'));
  assert.ok(lessonPara.includes('addAlert("Error", error?.response?.data?.message || "Unable to get feedback, try again please", "error")'));
  assert.ok(owe.includes('if (isSubscriptionRequired(res.status, data))'));
  assert.ok(owe.includes('setSpeechError(subscriptionRequiredMessage("owe"))'));
  assert.ok(owe.includes('setSpeechError(null);'));
  assert.ok(owe.includes('{speechError && <SubscriptionRequiredNotice message={speechError} />}'));
  assert.ok(owe.includes('{pointsNotice}'));
});

test("SUB-UX-001: shared notice renders identical white centered polite guidance for each feature", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const { default: Notice } = loadTS("components/general/SubscriptionRequiredNotice.tsx");
  const { subscriptionRequiredMessage } = loadTS("lib/subscription-gating/subscriptionErrors.ts");
  for (const feature of ["ore", "para", "owe"]) {
    const message = subscriptionRequiredMessage(feature);
    const markup = renderToStaticMarkup(React.createElement(Notice, { message }));
    assert.match(markup, /role="status"/);
    assert.match(markup, /class="[^"]*text-center[^"]*text-base[^"]*font-normal[^"]*text-white[^"]*"/);
    assert.doesNotMatch(markup, /role="alert"|text-red/);
    assert.ok(markup.includes(message.replace(/'/g, "&#x27;")));
  }
});

test("SUB-UX-001: Òwe proxy forwards only explicit subscription denial and never calls TTS when denied", async () => {
  const policy = loadTS("lib/subscription-gating/subscriptionErrors.ts");
  const { POST } = loadTS("app/api/owe/speech/route.ts", {
    "next/server": { NextResponse: { json: (body, init) => new Response(JSON.stringify(body), init) } },
    "@/lib/subscription-gating/subscriptionErrors": policy,
  });
  const savedFetch = global.fetch;
  const keys = ["SPITCH_API_KEY", "ZABBOT_API_INTERNAL_URL"];
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  try {
    process.env.SPITCH_API_KEY = "test-only";
    process.env.ZABBOT_API_INTERNAL_URL = "https://example.invalid";
    const req = { cookies: { get: () => ({ value: "test-only" }) } };
    for (const [status, body, expectedStatus, expectedCode] of [
      [403, { code: "SUBSCRIPTION_REQUIRED" }, 403, "SUBSCRIPTION_REQUIRED"],
      [403, { code: "FORBIDDEN" }, 403, undefined],
      [403, "invalid-json", 403, undefined],
      [401, { code: "LOGIN_REQUIRED" }, 401, undefined],
      [503, { code: "ENTITLEMENT_UNAVAILABLE" }, 503, undefined],
    ]) {
      let calls = 0;
      global.fetch = async url => {
        calls++;
        assert.ok(url.endsWith("/lessons/leaderboard/owe-speech-access"));
        return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
      };
      const res = await POST(req);
      assert.equal(res.status, expectedStatus);
      assert.equal((await res.json()).code, expectedCode);
      assert.equal(calls, 1);
    }
  } finally {
    global.fetch = savedFetch;
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
});

test("R4-002 recurring billing cards display verified contracted price, never catalogue fallback", () => {
  const { formatRecurringBillingPrice } = loadTS("lib/payment/recurringBillingPrice.ts");
  assert.equal(formatRecurringBillingPrice({plan:"monthly",amount:9.99,currency:"USD"},"monthly"),"US$9.99/");
  assert.equal(formatRecurringBillingPrice({plan:"monthly",amount:12.5,currency:"USD"},"monthly"),"US$12.50/");
  assert.equal(formatRecurringBillingPrice({plan:"annual",amount:69.99,currency:"USD"},"annual"),"US$69.99/");
  assert.equal(formatRecurringBillingPrice({plan:"annual",amount:112.5,currency:"USD"},"annual"),"US$112.50/");
  for (const value of [null,undefined,{plan:"annual",amount:112.5,currency:"USD"},{plan:"monthly",amount:NaN,currency:"USD"},{plan:"monthly",amount:-1,currency:"USD"}]) assert.equal(formatRecurringBillingPrice(value,"monthly"),"Price unavailable");
  const page = fs.readFileSync(path.join(root,"app/user-settings/page.tsx"),"utf8");
  assert.ok(page.includes("recurringBilling && options.data?.subscriptionId === subscriptionId"));
  assert.ok(page.includes("!options.isError && matchingOptions?.currentRecurringPrice?.plan === currentPlan"));
  assert.ok(page.includes('subscriptionListing?.data?.status === "cancelling"'));
  for(const card of ["Monthly","Annual"]) {
    const source=fs.readFileSync(path.join(root,"components/userProfile/paymentHistory",card+"SubscriptionCard.tsx"),"utf8");
    assert.ok(source.includes("formatRecurringBillingPrice(recurringPrice"));
    assert.doesNotMatch(source,/US\$12\.50\/|US\$112\.50\//);
  }
});

test("R4-001 tax-aware plan change confirmation does not promise a tax-inclusive total",()=>{
  const {formatTrialPlanChangeNotice}=loadTS("lib/payment/planChangeNotice.ts");
  const effectiveAt="2027-01-02T00:00:00.000Z";
  const offer={currentPlan:"monthly",targetPlan:"annual",effectiveAt,firstPaymentAt:effectiveAt,currency:"USD",nextPaymentAmount:112.5};
  const now=Date.parse("2027-01-01T00:00:00.000Z");
  assert.match(formatTrialPlanChangeNotice({...offer,automaticTaxEnabled:true},effectiveAt,now),/plan price will be US\$112\.50, subject to applicable taxes/);
  assert.match(formatTrialPlanChangeNotice({...offer,automaticTaxEnabled:false},effectiveAt,now),/first payment will be US\$112\.50\./);
  const page=fs.readFileSync(path.join(root,"app/user-settings/page.tsx"),"utf8");
  assert.ok(page.includes('changeOffer.automaticTaxEnabled === false ? "Next payment:" : "Next plan price:"'));
  assert.ok(page.includes("Applicable taxes will be calculated by Stripe at billing."));
  assert.ok(page.includes("changeOffer.automaticTaxEnabled !== false"));
});

test("Release 5: verified achievement badges and profile badge counts agree", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  let profile;
  const mocks = { "@/services/generalApi/users/mutation": {
    useGetSingleUserData: () => ({ data: { data: profile }, isFetching: false, isError: false }),
  }};
  const { default: Achievements } = loadTS("components/dashboard/AchievementsCard.tsx", mocks);
  const { default: Analytics } = loadTS("components/userProfile/profile/UserAnalytics.tsx", mocks);
  for (const [verified, longest, count] of [[false,0,0],[true,1,1],[true,6,1],[true,7,2],[true,14,3],[true,30,4],[false,30,3]]) {
    profile = { firstVerifiedActivityAt: verified ? "2026-09-13T08:41:02Z" : null,
      longestStreak: longest, currentStreak: 0, timeZone: "Africa/Lagos" };
    const achievements = renderToStaticMarkup(React.createElement(Achievements));
    const analytics = renderToStaticMarkup(React.createElement(Analytics));
    assert.ok(achievements.includes(count + " / 4 achievements unlocked"));
    assert.equal((achievements.match(/>Unlocked<\/span>/g) || []).length, count);
    assert.ok(analytics.includes(count + (count === 1 ? " badge" : " badges")));
  }
});

test("Release 5: Current Streak uses learner-local calendar, not longest streak", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  let profile;
  const { default: Analytics } = loadTS("components/userProfile/profile/UserAnalytics.tsx", {
    "@/services/generalApi/users/mutation": { useGetSingleUserData: () => ({ data: { data: profile } }) },
  });
  const RealDate = global.Date;
  const now = "2026-12-11T23:30:00Z"; // Dec 12 in Lagos, Dec 11 in UTC/New York
  global.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return RealDate.parse(now); }
  };
  try {
    for (const [timeZone, lastStreakDate, expected] of [
      ["Africa/Lagos","2026-12-10T10:52:14Z",0],
      ["Africa/Lagos","2026-12-11T10:52:14Z",1],
      ["Africa/Lagos","2026-12-11T23:15:00Z",1],
      ["America/New_York","2026-12-10T10:52:14Z",1],
      [null,"2026-12-10T10:52:14Z",1],
      ["invalid/zone","2026-12-10T10:52:14Z",1],
      ["invalid/zone","2026-12-09T10:52:14Z",0],
      ["Africa/Lagos",null,0],
      ["Africa/Lagos","invalid-date",0],
    ]) {
      profile = { timeZone, lastStreakDate, currentStreak: 1, longestStreak: 30, firstVerifiedActivityAt: "2026-09-13T08:41:02Z" };
      const markup = renderToStaticMarkup(React.createElement(Analytics));
      const currentTile = markup.split(">Current Streak</div>")[1].split(">Longest Streak</div>")[0];
      const longestTile = markup.split(">Longest Streak</div>")[1].split(">Badges Earned</div>")[0];
      assert.ok(currentTile.includes(">" + expected + (expected === 1 ? " Day" : " Days") + "</div>"), JSON.stringify(profile));
      assert.ok(!currentTile.includes("30 Days"));
      assert.ok(longestTile.includes(">30 Days</div>"));
      assert.ok(markup.includes("4 badges"));
    }
  } finally { global.Date = RealDate; }
});

test("Release 5: remaining navigation pages do not call legacy streak mutation", () => {
  for (const file of ["app/flashcards/page.tsx","app/lesson/[courseId]/[lessonId]/learn-intro/page.tsx","app/premium/chat-with-ore/page.tsx"]) {
    assert.doesNotMatch(fs.readFileSync(path.join(root,file),"utf8"), /useLogUserStreak|logUserStreak|log-streak/);
  }
});

test("ANALYTICS-001: four personal profile tiles retain layout, order, and stored streak values", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  let profile;
  const { default: Analytics } = loadTS("components/userProfile/profile/UserAnalytics.tsx", {
    "@/services/generalApi/users/mutation": { useGetSingleUserData: () => ({ data: { data: profile } }) },
  });
  for (const [longest, verified, completed, total, expectedLongest, expectedBadges] of [
    [0, false, 0, 39, "0 Days", "0 badges"],
    [1, false, 0, 39, "1 Day", "0 badges"],
    [1, true, 1, 39, "1 Day", "1 badge"],
    [6, true, 3, 27, "6 Days", "1 badge"],
    [14, true, 2, 39, "14 Days", "3 badges"],
    [null, false, 0, 0, "0 Days", "0 badges"],
  ]) {
    profile = { longestStreak: longest, currentStreak: 5, lastStreakDate: "2020-01-01T00:00:00Z",
      timeZone: "Africa/Lagos", firstVerifiedActivityAt: verified ? "2020-01-01T00:00:00Z" : null,
      completedLessonsCount: completed, totalLessonsCount: total };
    const markup = renderToStaticMarkup(React.createElement(Analytics));
    const grid = markup.split("<section")[1].split("</section>")[0];
    const labels = [...grid.matchAll(/text-\[#475367\][^"]*">([^<]+)<\/div>/g)].map(match => match[1]);
    const values = [...grid.matchAll(/text-\[#344054\][^"]*">([^<]+)<\/div>/g)].map(match => match[1]);
    assert.deepEqual(labels, ["Current Streak", "Longest Streak", "Badges Earned", "Progress"]);
    assert.deepEqual(values, ["0 Days", expectedLongest, expectedBadges, completed + " / " + total + " lessons"]);
    assert.match(grid, /grid-cols-1 sm:grid-cols-2 lg:grid-cols-4/);
    const icons = [...grid.matchAll(/<svg\b[\s\S]*?<\/svg>/g)].map(match => match[0]);
    assert.equal(icons.length, 4);
    assert.equal(new Set(icons).size, 4);
    assert.ok(icons.every(icon => icon.includes('aria-hidden="true"')));
    assert.doesNotMatch(markup, /2,420 hours|Total hours of all learners/);
    assert.ok(markup.includes("completed " + completed + " out of " + total + " lessons"));
    assert.ok(markup.includes((total ? Math.round(completed / total * 100) : 0) + "% complete"));
  }
});

test("Release 6: both dashboard implementations use Total Learners in English and Yoruba", () => {
  for (const file of ["app/user-dashboard/page.tsx", "app/user-dashboard/new.tsx"]) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(source, /title: getPageText\("total_learners"\)/);
    assert.ok(source.includes('value: `${userCount} ${getPageText("learners")}`'));
    assert.doesNotMatch(source, /getPageText\("active_learners"\)/);
  }
  for (const [language, label] of [["englishDataSet", "Total Learners"], ["yorubaDataSet", "Àpapọ̀ Àwọn Akẹ́kọ̀ọ́"]]) {
    const data = JSON.parse(fs.readFileSync(path.join(root, "public/data/languageData", language, "userDashboard.json"), "utf8"));
    assert.equal(data.total_learners, label);
    assert.equal(Object.hasOwn(data, "active_learners"), false);
  }
});

test("Pàrà refreshes score caches after confirmed processing", async () => {
  const { refreshParaPointsQueries } = loadTS("lib/points/refreshParaPointsQueries.ts");
  const calls = [];
  const client = {
    cancelQueries: async ({queryKey}) => { calls.push(["cancel", ...queryKey]); },
    invalidateQueries: async ({queryKey}) => { calls.push(["invalidate", ...queryKey]); },
  };
  for (const status of [undefined, "pending", "unavailable", "disabled"]) {
    await refreshParaPointsQueries(client, status);
  }
  assert.deepEqual(calls, []);
  const hook = loadTS("services/generalApi/pronounciations/mutation.ts", {
    "@tanstack/react-query": { useQueryClient: () => client, useMutation: options => options },
    "./api": {},
    "@/lib/points/refreshParaPointsQueries": { refreshParaPointsQueries },
  });
  const mutation = hook.usePronunciationFeedback();
  const feedback = {data: {pointsAwardStatus: "processed"}};
  assert.equal(await mutation.onSuccess(feedback), feedback);
  assert.deepEqual(calls, [
    ["cancel", "leaderboard"], ["cancel", "getUserLeaderboard"], ["cancel", "my-points"],
    ["invalidate", "leaderboard"], ["invalidate", "getUserLeaderboard"], ["invalidate", "my-points"],
  ]);
  const retry = fs.readFileSync(path.join(root, "components/general/ParaPointsStatus.tsx"), "utf8");
  assert.match(retry, /setUpdated\("processed"\);\s*await refreshParaPointsQueries\(queryClient, "processed"\)/);
});

test("Remember Me restores preference, clears opted-out email and uses session cookies", () => {
  const login = fs.readFileSync(path.join(root, "components/authPage/LoginAuth.tsx"), "utf8");
  assert.match(login, /setEmail\(rememberedEmail\);\s*setStayLoggedIn\(true\);/);
  assert.match(login, /localStorage\.setItem\(REMEMBERED_EMAIL_KEY,[^;]+;\s*\} else \{\s*localStorage\.removeItem\(REMEMBERED_EMAIL_KEY\)/);
  assert.equal((login.match(/\.\.\.\(stayLoggedIn \? \{ expires: 30 \} : \{\}\)/g) || []).length, 3);
  assert.ok(login.includes('searchParams.get("referer") === "upcoming_invoice" ? "/payment-method-update" : "/user-dashboard"'));
  const refresh = fs.readFileSync(path.join(root, "services/axiosInstance.ts"), "utf8");
  assert.match(refresh, /\.\.\.\(rememberMe \? \{ expires: 30 \} : \{\}\)/);
  const server = fs.readFileSync(path.join(root, "lib/sessionServer.ts"), "utf8");
  assert.match(server, /httpOnly: true, secure: true, sameSite: "strict"/);
  assert.match(server, /\.\.\.\(stayLoggedIn \? \{ maxAge: 60 \* 24 \* 60 \* 60 \} : \{\}\)/);
});

test("Google registration shares signup challenge and posts without changing Google login", () => {
  const signup = fs.readFileSync(path.join(root, "components/authPage/RegisterAuth.tsx"), "utf8");
  assert.equal((signup.match(/<SignupTurnstile\b/g) || []).length, 1);
  assert.ok(signup.includes("googleProtectionEnabled && !turnstileToken"));
  assert.ok(signup.includes("initiateGoogleRegistration(googleProtectionEnabled ? turnstileToken : undefined)"));
  const api = fs.readFileSync(path.join(root, "services/generalApi/authentication/api.ts"), "utf8");
  assert.ok(api.includes('form.method = "POST"'));
  assert.ok(api.includes("timezone: getUserTimezone(), turnstileToken"));
  assert.ok(api.includes('export const initiateGoogleLogin = () => beginGoogleOAuth("login");'));
  assert.ok(api.includes('return beginGoogleOAuth("register");'));
  assert.ok(!api.includes('searchParams.set("turnstileToken"'));
});

test("registration verification keeps refresh token server-side and rejects incomplete sessions", async () => {
  let cookie;
  let upstream = { ok: true, status: 200 };
  let data = { data: { token: "access", refreshToken: "refresh", user: { id: "learner" } } };
  const { POST } = loadTS("app/api/auth/session/verify/route.ts", {
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200, headers: new Map() }) } },
    "@/lib/sessionServer": {
      backendAuthUrl: (route) => route,
      proxyPost: async () => ({ response: upstream, data }),
      setRefreshCookie: (_response, token, remember) => { cookie = [token, remember]; },
    },
  });
  const request = { json: async () => ({ email: "test@example.com", otp: "123456" }) };
  const success = await POST(request);
  assert.equal(success.status, 200);
  assert.equal(success.body.data.refreshToken, undefined);
  assert.deepEqual(cookie, ["refresh", false]);
  cookie = undefined;
  upstream = { ok: false, status: 401 };
  assert.equal((await POST(request)).status, 401);
  assert.equal(cookie, undefined);
  upstream = { ok: true, status: 200 };
  data = { data: { token: "access" } };
  assert.equal((await POST(request)).status, 502);
  assert.equal(cookie, undefined);
});

test("login challenge is independent of signup and Google login", () => {
  const login = fs.readFileSync(path.join(root, "components/authPage/LoginAuth.tsx"), "utf8");
  const widget = fs.readFileSync(path.join(root, "components/authPage/SignupTurnstile.tsx"), "utf8");
  assert.equal((login.match(/<SignupTurnstile\b/g) || []).length, 1);
  assert.ok(login.includes('NEXT_PUBLIC_LOGIN_TURNSTILE_ENABLED === "true"'));
  assert.ok(login.includes('action="login"'));
  assert.ok(widget.includes('action = "signup"'));
  // A valid form can queue intent before a token is ready, but the actual
  // protected submission must still refuse a missing token.
  assert.match(login, /gate\.request\(turnstileEnabled, submitLogin\)/);
  assert.match(login, /const submitLogin = \(turnstileToken: string\) => \{\s*if \(submitting.current \|\| \(turnstileEnabled && !turnstileToken\)\) return;/);
  assert.match(login, /onToken=\{gate\.onToken\}/);
  assert.match(login, /onChangeCapture=\{gate\.cancel\}/);
  assert.match(login, /onError: \(error: any\) => \{\s*submitting.current = false;\s*resetChallenge\(\)/);
  assert.match(login, /gate\.invalidate\(\); setChallengeVersion/);
  assert.ok(login.includes("...(turnstileEnabled ? { turnstileToken } : {})"));
  const google = login.slice(login.indexOf('getPageText("or")'));
  assert.ok(google.includes("initiateGoogleSignIn()"));
  assert.ok(!google.includes("!turnstileToken"));
  assert.ok(!login.includes('console.log("Login error:"'));
});

test("Turnstile gate waits for a fresh token, consumes it once, and cancels stale intent", () => {
  const originalWindow = globalThis.window;
  const timers = new Map();
  let sequence = 0;
  globalThis.window = {
    setTimeout: (callback) => { timers.set(++sequence, callback); return sequence; },
    clearTimeout: (id) => timers.delete(id),
  };
  try {
    // Mock React's hook primitives; network and DOM effects are deliberately
    // not run. Exercise the real gate callbacks and token/timer refs.
    const { useTurnstileGate } = loadTS("components/authPage/SignupTurnstile.tsx", {
      react: {
        useRef: (current) => ({ current }),
        useState: (initial) => [initial, () => {}],
        useCallback: (callback) => callback,
        useEffect: () => {},
      },
    });
    const gate = useTurnstileGate(true, false);
    const calls = [];
    const submit = (token) => calls.push(token);
    gate.request(true, submit);
    gate.request(true, submit);
    gate.onToken("");
    assert.deepEqual(calls, []);
    gate.onToken("first");
    assert.deepEqual(calls, ["first"]);
    assert.equal(timers.size, 0);
    gate.request(true, submit);
    assert.deepEqual(calls, ["first"], "the consumed token cannot be reused");
    gate.cancel();
    gate.onToken("second");
    assert.deepEqual(calls, ["first"], "editing cancels the queued submission");
    gate.request(true, submit);
    assert.deepEqual(calls, ["first", "second"]);
    gate.request(true, submit);
    for (const timeout of [...timers.values()]) timeout();
    gate.onToken("late");
    assert.deepEqual(calls, ["first", "second"], "timeout cancels intent");
    gate.invalidate();
    gate.request(true, submit);
    assert.deepEqual(calls, ["first", "second"], "reset invalidates cached token");
    gate.cancel();
    gate.request(false, submit);
    assert.deepEqual(calls, ["first", "second", ""], "disabled policy is unchanged");
    assert.equal(timers.size, 0);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("login BFF forwards challenge and never sets session cookie on rejection", async () => {
  let cookie, forwarded;
  let upstream = { ok: false, status: 400 };
  let data = { message: "Security verification failed" };
  const { POST } = loadTS("app/api/auth/session/login/route.ts", {
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200, headers: new Map() }) } },
    "@/lib/sessionServer": {
      backendAuthUrl: (route) => route,
      proxyPost: async (route, payload) => { forwarded = [route, payload]; return { response: upstream, data }; },
      setRefreshCookie: (_response, token, remember) => { cookie = [token, remember]; },
    },
  });
  const payload = { email: "test@example.com", password: "test-only", turnstileToken: "challenge", stayLoggedIn: true };
  const request = { json: async () => payload };
  assert.equal((await POST(request)).status, 400);
  assert.deepEqual(forwarded, ["login", payload]);
  assert.equal(cookie, undefined);
  upstream = { ok: true, status: 200 };
  data = { data: { token: "access", refreshToken: "refresh" } };
  const success = await POST(request);
  assert.equal(success.body.data.refreshToken, undefined);
  assert.deepEqual(cookie, ["refresh", true]);
});
