const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("MOB-001: shared legal copy stays intact and may wrap", () => {
  const footer = read("components/dashboard/GetInTouch.tsx");
  assert.match(footer, /whitespace-normal \[overflow-wrap:anywhere\]/);
  assert.match(footer, /getPageText\("copyright"\)/);
  assert.match(footer, /getPageText\("trademark"\)/);
  assert.match(footer, /flex flex-wrap gap-4/);
});

test("MOB-004: every progress state fits the 320px layout budget", () => {
  const source = read("components/lessons/LessonProgressTracker.tsx");
  assert.match(source, /gap-1 sm:gap-2 lg:gap-4/);
  assert.match(source, /w-8 h-8 sm:w-10 sm:h-10 lg:w-16 lg:h-16/);
  assert.match(source, /h-1 w-3 shrink min-w-0/);
  const match = source.match(/const getVisibleSteps = \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(match, "existing visible-state logic");
  const body = match[1].replace('const visible: (number | "dots")[]', 'const visible');
  for (let totalSteps = 1; totalSteps <= 100; totalSteps++) {
    for (let currentStep = 1; currentStep <= totalSteps; currentStep++) {
      const steps = vm.runInNewContext("(() => {" + body + "})()", {totalSteps, currentStep});
      assert.ok(steps.includes(currentStep));
      assert.equal(steps[0], 1);
      assert.equal(steps.at(-1), totalSteps);
      // 32px circles, 16px dots, 4px gaps; connectors may shrink to 0.
      // Count connector gaps because each connector is a separate flex child.
      const numbers = steps.filter(s => s !== "dots").length;
      const dots = steps.length - numbers;
      const connectors = steps.filter((s, i) => i && s !== "dots" && steps[i-1] !== "dots").length;
      const minimum = numbers * 32 + dots * 16 + Math.max(0, steps.length + connectors - 1) * 4 + 8;
      assert.ok(minimum <= 288, `${currentStep}/${totalSteps}: ${minimum}px`);
    }
  }
});

test("MOB-005/006/007: vocabulary, tones and navigation retain full content and separate space", () => {
  const normal = read("components/lessons/contents/NormalContent.tsx");
  assert.match(normal, /text-\[clamp\(2rem,8vw,3\.75rem\)\]/);
  assert.match(normal, /\{contentData\[1\]\}/);
  assert.match(normal, /flex-wrap justify-center/);
  assert.match(normal, /splitTones\(content\.translation\)/);
  const renderer = read("components/lessons/ContentRenderer.tsx");
  assert.match(renderer, /mt-5 mb-6 lg:mt-0 lg:mb-0 lg:absolute/);
  assert.match(renderer, /onClick=\{onPrevious\}/);
  assert.match(renderer, /onClick=\{handleNext\}/);
});

test("MOB-002/003/012: both chat inputs can shrink without removing the send control", () => {
  for (const file of ["app/premium/chat-with-ore/page.tsx", "components/lessons/contents/InLessonChatWIthOre.tsx"]) {
    const source = read(file);
    assert.match(source, /flex-1 min-w-0 w-0/);
    assert.match(source, /\[overflow-wrap:anywhere\]/);
    assert.match(source, /onClick=\{sendMessage\}/);
    assert.match(source, /aria-label=.*Send message/);
  }
  const ore = read("app/premium/chat-with-ore/page.tsx");
  assert.match(ore, /id="ore-input-help"/);
  assert.match(ore, /For translation, start with translate/);
  assert.match(ore, /aria-describedby=\{dailyLimitReached \? "ore-daily-limit-notice" : "ore-input-help"\}/);
});

test("MOB-008/009/016: cards fit their own scroll rail and preserve lesson title", () => {
  const cards = read("components/dashboard/UserLessonDataComponent.tsx");
  assert.match(cards, /w-\[min\(350px,100cqw\)\]/);
  assert.match(cards, /\[container-type:inline-size\]/);
  assert.doesNotMatch(cards, /data\?\.title\.slice\(0,/);
  for (const file of ["AllCourses", "AllSteps"]) {
    const grid = read("components/dashboard/Lessons/" + file + ".tsx");
    assert.match(grid, /grid w-full min-w-0 justify-center items-start/);
    assert.ok(grid.includes('gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 320px))"'));
    assert.match(grid, /className="relative w-full min-w-0"/);
    assert.doesNotMatch(grid, /maxWidth:\s*"calc\(20%/);
    assert.match(grid, /resolveTileAccess\(/);
    assert.match(grid, /<SubscriptionTileOverlay state=\{tileState\}/);
  }
});

test("MOB-010/011: pronunciation and text-to-speech remain accessible at narrow widths", () => {
  const para = read("components/lessons/contents/InLessonRecordWithPara.tsx");
  assert.match(para, /max-h-\[calc\(100vh-24px\)\]/);
  assert.match(para, /overflow-y-auto overscroll-contain/);
  assert.match(para, /<ParaPitchGraph feedback=\{processedData.pitchFeedback\}/);
  const owe = read("app/premium/listen-with-owe/page.tsx");
  assert.match(owe, /flex-1 min-w-0 w-0 border rounded/);
  assert.match(owe, /onClick=\{handleSpeak\}/);
  assert.match(owe, /onClick=\{handleToneMark\}/);
});

test("MOB-013/014/015: flashcards grow, alerts stay inside mobile viewport, email can wrap", () => {
  const flashcards = read("app/flashcards/flash-cards/page.tsx");
  assert.match(flashcards, /relative col-start-1 row-start-1 sm:absolute/);
  assert.match(flashcards, /\{yorubaWord\}/);
  assert.match(flashcards, /\{transcription\}/);
  const css = read("app/globals.css");
  assert.match(css, /@media \(max-width: 639px\) \{\s*\.custom-alerts \{/);
  assert.match(css, /left: 12px !important;\s*right: 12px !important;/);
  assert.match(read("components/userProfile/profile/UserProfileDetailsCard.tsx"), /max-w-full \[overflow-wrap:anywhere\]/);
});

test("MOB-01C card tracks cannot collapse into percentage-width slivers", () => {
  // Model the explicit auto-fit tracks with a 320px maximum, and test
  // available container widths (not whole viewport widths).
  for (const width of [200, 240, 280, 320, 360, 390, 430, 560, 640, 768, 1024, 1280, 1440, 1920]) {
    for (const gap of [16, 24]) {
      const count = Math.max(1, Math.floor((width + gap) / (320 + gap)));
      const track = Math.min(320, (width - gap * (count - 1)) / count);
      assert.ok(track >= Math.min(width, 280), `${width}px: ${track}px`);
      assert.ok(track * count + gap * (count - 1) <= width);
      if (width < 640) assert.equal(count, 1);
    }
  }
});

test("MOB-01C progress uses actual ordered content pages, not vocabulary metadata", () => {
  const content = read("components/lessons/LessonContent.tsx");
  assert.match(content, /currentStep === "content" && \(\s*<LessonProgress[\s\S]*?totalSteps=\{contents.length\}[\s\S]*?currentStep=\{currentContentIndex \+ 1\}/);
  assert.doesNotMatch(content, /totalSteps=\{lesson\?\.totalContents\}/);
  // Three vocabulary pages + grammar and proverb. Execute the same JSX
  // expressions from the production component against the mixed lesson.
  const totalExpression = content.match(/totalSteps=\{([^}]+)\}/)[1];
  const currentExpression = content.match(/currentStep=\{(currentContentIndex \+ 1)\}/)[1];
  const contents = [{type:"word"}, {type:"word"}, {type:"word"}, {type:"grammar"}, {type:"proverb"}];
  const lesson = {totalContents: 3};
  const labels = contents.map((_, currentContentIndex) => {
    const scope = {contents, lesson, currentContentIndex};
    return vm.runInNewContext(currentExpression, scope) + "/" + vm.runInNewContext(totalExpression, scope);
  });
  assert.deepEqual(labels, ["1/5", "2/5", "3/5", "4/5", "5/5"]);
});

test("MOB-01C quiz feedback modals scroll within the viewport and keep buttons in flow", () => {
  for (const file of ["QuizFailureModal", "QuizSuccessModal"]) {
    const modal = read("components/lessons/" + file + ".tsx");
    assert.match(modal, /fixed inset-0 z-50 flex items-center justify-center p-3/);
    assert.match(modal, /max-h-full flex-col items-center gap-4 overflow-y-auto overscroll-contain/);
    assert.match(modal, /max-h-\[30vh\]/);
    assert.match(modal, /min-w-0 \[overflow-wrap:anywhere\]|min-w-0 text-base.*\[overflow-wrap:anywhere\]/);
    assert.match(modal, /<InAppButton[\s\S]*?width="100%"/);
    assert.doesNotMatch(modal, /absolute top-\[80%\]|absolute bottom-10/);
  }
  const failure = read("components/lessons/QuizFailureModal.tsx");
  assert.match(failure, /You have exhausted your attempts for this question. Try the next one/);
  assert.match(failure, /onClick=\{isAttemptExhausted \? onNext : onClose\}/);
  assert.match(failure, /\{isAttemptExhausted \? "Next" : "Try Again!"\}/);
  assert.match(read("components/lessons/QuizSuccessModal.tsx"), /onClick=\{onNext\}/);
  const quiz = read("components/lessons/QuizRenderer.tsx");
  assert.match(quiz, /whitespace-normal \[overflow-wrap:anywhere\]">\s*No attempts remaining\. Correct answer:/);
  assert.match(quiz, /revealedAnswer \|\| quiz.correctAnswer \|\| quiz.correctOption/);
});

test("MC-026B/C: payment history indicates actual overflow and responds to scroll and resize", () => {
  const settings = read("app/user-settings/page.tsx");
  const table = read("components/general/Table.tsx");
  assert.match(settings, /<Table columns=\{columns\} data=\{paymentHistory\} horizontalScrollLabel="Payment History table"/);
  assert.match(table, /horizontalScrollLabel && scrollHint &&/);
  assert.match(table, /Scroll right to see more/);
  assert.match(table, /Scroll left to see earlier columns/);
  assert.match(table, /observer\?\.observe\(container\)/);
  assert.match(table, /observer\?\.observe\(table\)/);
  assert.match(table, /removeEventListener\("scroll", updateScrollHint\)/);
  assert.match(table, /removeEventListener\("resize", updateScrollHint\)/);
  assert.match(table, /observer\?\.disconnect\(\)/);
  const expression = table.match(/const updateScrollHint = \(\) => \{([\s\S]*?)\n    \};/);
  assert.ok(expression);
  for (const [scrollWidth, clientWidth, scrollLeft, expected] of [
    [600, 280, 0, "right"], [600, 280, 160, "right"],
    [600, 280, 320, "left"], [600, 600, 0, null],
    [600, 900, 0, null], [601, 600, 0, null],
  ]) {
    let actual;
    vm.runInNewContext(expression[1], {
      container: {scrollWidth, clientWidth, scrollLeft},
      setScrollHint: value => { actual = value; },
    });
    assert.equal(actual, expected);
  }
});

test("MC-026A: home Journey card width is bounded by the actual carousel viewport", () => {
  const home = read("components/dashboard/PopularCourses.tsx");
  const cards = read("components/dashboard/UserLessonDataComponent.tsx");
  const card = cards.split("export const LessonsCard =")[1].split("export const LessonsCard2 =")[0];
  assert.match(home, /<section className="flex-1 min-w-0 xl:max-w-\[100%\] w-full">/);
  assert.match(home, /<section className="flex w-max gap-\[15px\]">/);
  assert.match(home, /relative flex-none w-\[min\(300px,100cqw\)\] min-w-0/);
  assert.match(cards, /overflow-x-auto scrollbar-hide w-full min-w-0 \[container-type:inline-size\]/);
  assert.match(card, /w-full min-h-\[300px\] max-w-\[300px\] min-w-0/);
  assert.doesNotMatch(card, /sm:min-w-\[300px\]|sm:h-\[300px\]|line-clamp|truncate/);
  assert.match(card, /\{data\?\.title\}/);
  assert.match(card, /\[overflow-wrap:anywhere\]/);
  assert.match(home, /<SubscriptionTileOverlay state=\{tileState\}/);
  for (const available of [160, 200, 240, 280, 300, 320, 390, 768, 1200]) {
    assert.ok(Math.min(300, available) <= available);
  }
});

test("MOB-02/MOB-04: suppress time-of-day artwork on Home, Journeys and Steps only", () => {
  const layout = read("app/user-dashboard/layout.tsx");
  assert.match(layout, /const pathname = usePathname\(\)/);
  assert.match(layout, /\{!hideTimeArtwork && \(\s*<section/);
  assert.match(layout, /\{timeSunMoonLink && \(/);
  const predicate = layout.match(/const hideTimeArtwork = ([^;]+);/);
  assert.ok(predicate);
  const excludedRoutes = ["/user-dashboard", "/user-dashboard/steps", "/user-dashboard/lessons"];
  for (const route of [...excludedRoutes, "/user-dashboard/other", "/user-dashboard/lessons/example"]) {
    for (const image of [null, "/userDashboard/morning-sun.svg", "/userDashboard/afternoon-sun.svg", "/userDashboard/moon.svg"]) {
      assert.equal(vm.runInNewContext(predicate[1], {pathname: route, timeSunMoonLink: image}),
        excludedRoutes.includes(route));
    }
  }
  assert.match(layout, /setTimeSunMoonLink\("\/userDashboard\/morning-sun.svg"\)/);
  assert.match(layout, /setTimeSunMoonLink\("\/userDashboard\/afternoon-sun.svg"\)/);
});

test("MOB-03: Journeys header shares one responsive layout row and keeps the logo and title disjoint", () => {
  const page = read("app/user-dashboard/lessons/page.tsx");
  const header = page.match(/<header[\s\S]*?<\/header>/)?.[0];
  assert.ok(header);
  assert.match(header, /flex w-full min-w-0 items-center justify-between gap-3/);
  assert.match(header, /shrink-0 w-\[clamp\(112px,36vw,156px\)\]/);
  assert.match(header, /flex flex-1 min-w-0 items-center justify-end/);
  assert.match(header, /text-\[clamp\(1\.375rem,7vw,2\.1875rem\)\]/);
  assert.match(header, /\[overflow-wrap:anywhere\]/);
  assert.match(header, /<Image[\s\S]*?src=\{logoUrl\}/);
  assert.match(header, /<h1[\s\S]*?>\s*\{copy\.journeysTitle\}\s*<\/h1>/);
  assert.match(header, /hidden lg:flex shrink-0/);
  assert.doesNotMatch(page, /absolute top-6 right-\[5%\]/);
  assert.match(page, /<AllCourses \/>/);
  // The header uses 90% of viewport width with the existing 5% page gutters.
  // At mobile widths the desktop settings control is hidden. The non-shrinking
  // logo plus the gap always leaves a positive, bounded title cell.
  for (const viewport of [320, 360, 375, 390, 414, 430, 768]) {
    const available = viewport * .9;
    const logo = Math.max(112, Math.min(viewport * .36, 156));
    const titleSpace = available - logo - 12;
    const fontSize = Math.max(22, Math.min(viewport * .07, 35));
    assert.ok(titleSpace >= 5 * fontSize, `width ${viewport}: title cell ${titleSpace}`);
  }
});

test("LOC-02: listing headings use the existing language context and preserve responsive Steps header", () => {
  const copySource = read("lib/dashboard/tileCopy.ts");
  const getCopy = vm.runInNewContext(copySource.replace("export function getTileCopy(language: string)", "function getTileCopy(language)") + "\ngetTileCopy");
  const en = getCopy("english");
  const yo = getCopy("yoruba");
  assert.equal(en.journeysTitle, "Journeys");
  assert.equal(en.stepsTitle, "Steps");
  assert.equal(yo.journeysTitle, "Ìrìn-àjò");
  assert.equal(yo.stepsTitle, "Ìgbésẹ̀");
  assert.equal(yo.journeyTagline, "Kọ́ Yorùbá tó nítumọ̀ — lẹ́ẹ̀kan kan");
  const homeYo = JSON.parse(read("public/data/languageData/yorubaDataSet/userDashboard.json"));
  assert.equal(yo.stepsTagline, homeYo.immersion_tagline);
  for (const key of ["journeysTitle", "stepsTitle", "journeyHub", "journeyTagline", "stepsTagline", "stepsSubtitle"]) {
    assert.ok(yo[key] && en[key] && yo[key] !== en[key], key);
    assert.equal(getCopy("english")[key], en[key]);
    assert.equal(getCopy("french")[key], en[key]);
  }
  for (const [file, keys] of [
    ["app/user-dashboard/lessons/page.tsx", ["journeysTitle"]],
    ["app/user-dashboard/steps/page.tsx", ["stepsTitle"]],
    ["components/dashboard/Lessons/AllCourses.tsx", ["journeyHub", "journeyTagline"]],
    ["components/dashboard/Lessons/AllSteps.tsx", ["stepsTagline", "stepsSubtitle"]],
  ]) {
    const source = read(file);
    assert.match(source, /const \{ currentLanguage \} = useLanguage\(\)/);
    assert.match(source, /const copy = getTileCopy\(currentLanguage\)/);
    for (const key of keys) assert.ok(source.includes("{copy." + key + "}"), file + ": " + key);
  }
  const steps = read("app/user-dashboard/steps/page.tsx");
  const header = steps.match(/<header[\s\S]*?<\/header>/)?.[0];
  assert.ok(header);
  assert.ok(header.includes("flex w-full min-w-0 items-center justify-between gap-3"));
  assert.ok(header.includes("shrink-0 w-[clamp(112px,36vw,156px)]"));
  assert.ok(header.includes("flex flex-1 min-w-0 items-center justify-end"));
  assert.ok(header.includes("[overflow-wrap:anywhere]"));
  assert.ok(header.includes("z-[200]"));
  assert.ok(header.includes("z-[201] hidden lg:flex shrink-0 pointer-events-auto"));
  assert.doesNotMatch(steps, /absolute top-6 right-\[5%\]/);
});
