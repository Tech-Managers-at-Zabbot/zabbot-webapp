/** PERF-01B: focused local/CI tests, with no live API calls or credentials. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const source = file => fs.readFileSync(path.join(root, file), "utf8");
const thumbnailFile = "components/dashboard/DashboardThumbnail.tsx";
const premiumFile = "components/dashboard/PremiumMenuIcon.tsx";
const jsx = (type, props, key) => ({ type, props, key });
const jsxRuntime = { jsx, jsxs: jsx, Fragment: "fragment" };
const def = value => ({ __esModule: true, default: value });
function loadTS(file, mocks = {}) {
  const filename = path.join(root, file);
  const result = ts.transpileModule(source(file), {
    fileName: filename,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
  const m = new Module(filename, module);
  m.filename = filename;
  m.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = m.require.bind(m);
  m.require = name => Object.hasOwn(mocks, name) ? mocks[name] : original(name);
  m._compile(result.outputText, filename);
  return m.exports;
}
function all(tree, predicate) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(v => all(v, predicate));
  return [...(predicate(tree) ? [tree] : []), ...all(tree.props?.children, predicate)];
}
function mockHooks() {
  const slots = [], cleanups = new Map();
  let cursor, dirty, queued;
  const react = {
    useRef(initial) {
      const i = cursor++;
      if (!Object.hasOwn(slots, i)) slots[i] = { current: initial };
      return slots[i];
    },
    useState(initial) {
      const i = cursor++;
      if (!Object.hasOwn(slots, i)) slots[i] = initial;
      return [slots[i], v => {
        const next = typeof v === "function" ? v(slots[i]) : v;
        if (!Object.is(next, slots[i])) { slots[i] = next; dirty = true; }
      }];
    },
    useEffect(fn, deps) {
      const i = cursor++, old = slots[i];
      if (!old || deps.some((dep, j) => !Object.is(dep, old[j]))) {
        slots[i] = deps;
        queued.push(() => {
          cleanups.get(i)?.();
          const cleanup = fn();
          if (cleanup) cleanups.set(i, cleanup);
          else cleanups.delete(i);
        });
      }
    },
  };
  return {
    react,
    render(component) {
      for (let i = 0; i < 10; i++) {
        cursor = 0; dirty = false; queued = [];
        const tree = component();
        for (const item of all(tree, node => node.props?.ref)) item.props.ref.current ??= {};
        queued.forEach(fn => fn());
        if (!dirty) return tree;
      }
      throw new Error("Hook state did not settle");
    },
    unmount() { cleanups.forEach(fn => fn()); cleanups.clear(); },
  };
}
const cloud = "https://res.cloudinary.com/example/image/upload/v123/f_auto,q_auto/example.jpg?x=1";
const fallback = "/lessons/yoruba.avif";
function mount(t, overrides = {}, supportObserver = true) {
  const previous = global.IntersectionObserver;
  const observers = [];
  global.IntersectionObserver = supportObserver ? class {
    constructor(cb, options) { Object.assign(this, { cb, options, disconnected: false }); observers.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.disconnected = true; }
    emit(value) { this.cb([{ isIntersecting: value, target: this.target }]); }
  } : undefined;
  const hooks = mockHooks();
  const module = loadTS(thumbnailFile, { react: hooks.react, "react/jsx-runtime": jsxRuntime, "next/image": def("mockImage") });
  const props = { src: cloud, fallbackSrc: fallback, alt: "Journey", sizes: "300px", className: "object-cover rounded-lg", carousel: true, ...overrides };
  const inner = module.default(props);
  t.after(() => { hooks.unmount(); global.IntersectionObserver = previous; });
  const render = () => hooks.render(() => inner.type(inner.props));
  const images = tree => all(tree, n => n.type === "mockImage");
  return { props, module, hooks, observers, render, images };
}
test("B01/B02 first carousel image is high priority but waits until actually visible", t => {
  const m = mount(t, { important: true });
  assert.equal(m.images(m.render()).length, 0);
  assert.equal(m.observers[0].options.rootMargin, "0px");
  m.observers[0].emit(false);
  assert.equal(m.images(m.render()).length, 0);
  m.observers[0].emit(true);
  const [img] = m.images(m.render());
  assert.equal(img.props.loading, "eager");
  assert.equal(img.props.fetchPriority, "high");
  assert.equal(img.props.priority, undefined);
  assert.ok(m.observers[0].disconnected);
});
test("B02 offscreen carousel remains unrequested and then loads as it scrolls into view", t => {
  const m = mount(t);
  const before = m.render();
  assert.equal(m.images(before).length, 0);
  assert.equal(all(before, n => n.props?.className === "absolute inset-0 bg-[#E5E7EB]").length, 1);
  m.observers[0].emit(true);
  const [img] = m.images(m.render());
  assert.equal(img.props.fetchPriority, "auto");
  m.observers[0].emit(false);
  assert.equal(m.images(m.render()).length, 1);
  assert.equal(m.observers.length, 1);
});
test("B02 grid uses native lazy and old browsers fall back to native lazy", t => {
  const m = mount(t, { carousel: false });
  const [img] = m.images(m.render());
  assert.equal(img.props.loading, "lazy");
  assert.equal(m.observers.length, 0);
});
test("B02 missing IntersectionObserver does not leave carousel blank", t => {
  const m = mount(t, {}, false);
  const [img] = m.images(m.render());
  assert.equal(img.props.loading, "lazy");
});
test("B02 observer disconnects when component unmounts and ignores stale callbacks", t => {
  const m = mount(t);
  m.render();
  const observer = m.observers[0];
  m.hooks.unmount();
  assert.ok(observer.disconnected);
  observer.emit(true);
  assert.equal(m.images(m.render()).length, 0);
});
test("B03/B04 sizes are explicit and Cloudinary path/query is unchanged through next/image", t => {
  const m = mount(t, { carousel: false });
  const [img] = m.images(m.render());
  assert.equal(img.props.src, cloud);
  assert.equal(img.props.sizes, "300px");
  assert.equal(img.props.fill, true);
  assert.equal(img.props.unoptimized, undefined);
  assert.equal(img.props.loader, undefined);
  assert.deepEqual(m.module.DASHBOARD_THUMBNAIL_SIZES, {
    progress: "(min-width: 640px) 194px, 170px",
    journeyCarousel: "300px",
    grid: "(min-width: 1800px) 20vw, 320px",
    journeySteps: "278px",
  });
});
test("B06 missing, malformed, non-allowlisted and non-string sources use existing fallback", t => {
  const m = mount(t, { carousel: false });
  for (const src of [undefined, "", "  ", "bad-url", "//example.com/a.jpg", "https://example.com/a.jpg", "https://user:pass@res.cloudinary.com/a.jpg", 123]) {
    assert.equal(m.module.default({ ...m.props, src }).props.src, fallback);
  }
  assert.equal(m.module.default({ ...m.props, src: "/userDashboard/yoruba/coming-soon.svg" }).props.src, "/userDashboard/yoruba/coming-soon.svg");
});
test("B06 placeholder remains until load then disappears without changing reserved bounds", t => {
  const m = mount(t, { carousel: false });
  let tree = m.render();
  const [img] = m.images(tree);
  assert.match(img.props.className, /opacity-0/);
  img.props.onLoad();
  const loaded = m.render();
  assert.doesNotMatch(m.images(loaded)[0].props.className, /opacity-0/);
  assert.equal(all(loaded, n => n.props?.className === "absolute inset-0 bg-[#E5E7EB]").length, 0);
  assert.equal(tree.props.className, loaded.props.className);
});
test("B06 primary failure tries fallback once; fallback failure leaves stable accessible placeholder", t => {
  const m = mount(t, { carousel: false });
  let [img] = m.images(m.render());
  img.props.onError();
  [img] = m.images(m.render());
  assert.equal(img.props.src, fallback);
  img.props.onError();
  const end = m.render();
  assert.equal(m.images(end).length, 0);
  assert.equal(all(end, n => n.props?.role === "img")[0].props["aria-label"], "Journey (image unavailable)");
});
test("B06 missing source only attempts fallback once; new source receives new keyed state", t => {
  const m = mount(t, { carousel: false, src: "" });
  const [img] = m.images(m.render());
  assert.equal(img.props.src, fallback);
  img.props.onError();
  assert.equal(m.images(m.render()).length, 0);
  assert.notEqual(m.module.default(m.props).key, m.module.default({ ...m.props, src: cloud }).key);
});
test("B01-B04 all five shared cards use bounded image sizes and retain navigation/access controls", () => {
  const calls = [], routes = [];
  const props = { data: { id: "id", courseId: "c", title: "Test", thumbnailImage: cloud, lessonImg: cloud, isActive: true }, courseId: "c", lessonId: "id", imagePath: cloud, importantImage: true };
  const sizes = { progress: "progress", journeyCarousel: "journeyCarousel", grid: "grid", journeySteps: "journeySteps" };
  const tileCopy = loadTS("lib/dashboard/tileCopy.ts");
  let language = "english";
  const cards = loadTS("components/dashboard/UserLessonDataComponent.tsx", {
    react: {}, "react/jsx-runtime": jsxRuntime, "@mui/material": { LinearProgress: "progress" },
    "react-icons/tfi": { TfiArrowCircleLeft: "left", TfiArrowCircleRight: "right" },
    "react-icons/io": { IoIosArrowDroprightCircle: "arrow" }, "../InAppButton": def("button"),
    "./DashboardThumbnail": { ...def("thumbnail"), DASHBOARD_THUMBNAIL_SIZES: sizes },
    "next/navigation": { useRouter: () => ({ push: value => routes.push(value) }) },
    "@/contexts/LoadingProvider": { useLoading: () => ({ setLoading: value => calls.push(value) }) },
    "@/contexts/ThemeProvider": { useTheme: () => ({ theme: "light" }) },
    "@/contexts/LanguageContext": { useLanguage: () => ({ currentLanguage: language }) },
    "@/lib/dashboard/tileCopy": tileCopy,
    "@/lib/dashboard/plannedBiteCounts": loadTS("lib/dashboard/plannedBiteCounts.ts"),
    "@/lib/lessons/routeAliases": loadTS("lib/lessons/routeAliases.ts"),
  });
  const plannedId = "bd630fa0-886a-4a3a-881c-da904d3cf21c";
  const expectedPlan = 7;
  const display = loadTS("lib/dashboard/plannedBiteCounts.ts").displayStepBiteCount;
  assert.equal(display({id:plannedId,isActive:false,totalContents:0}),expectedPlan);
  assert.equal(display({id:plannedId,isActive:false,totalContents:1}),expectedPlan);
  assert.equal(display({id:plannedId,isActive:true,totalContents:0}),0);
  assert.equal(display({id:plannedId,isActive:true,totalContents:9}),9);
  assert.equal(display({id:plannedId,isActive:false}),expectedPlan);
  assert.equal(display({id:"unknown",isActive:false,totalContents:4}),4);
  assert.equal(display({id:plannedId,totalContents:1}),1);
  assert.equal(display({id:"47b36ea5-a032-4002-bd89-cf0779943bb7",isActive:false,totalContents:4}),17);
  assert.equal(display({id:"be5d57e3-2583-471d-ba24-28afd9546d29",isActive:false,totalContents:35}),35);
  assert.equal(display({id:"33ee4b42-89e9-47a7-b72c-2c34cd7666c0",isActive:false,totalContents:1}),14);
  assert.equal(display({id:"unknown",isActive:false,totalContents:0}),0);
  assert.equal(display({id:"__proto__",isActive:false,totalContents:0}),0);
  for (const name of ["LessonProgressCard","LessonsCard2","StepsCard"]) {
    const planned = cards[name]({...props,data:{...props.data,id:plannedId,isActive:false,totalContents:0},isClickable:false});
    assert.ok(JSON.stringify(planned).includes(String(expectedPlan)));
    assert.ok(JSON.stringify(planned).includes("Bites"));
    planned.props.onClick();
    assert.equal(routes.length,0);
    const partial = cards[name]({...props,data:{...props.data,id:plannedId,isActive:false,totalContents:1},isClickable:false});
    assert.ok(JSON.stringify(partial).includes(String(expectedPlan)));
    assert.ok(JSON.stringify(partial).includes("Bites"));
    partial.props.onClick();
    assert.equal(routes.length,0);
    const actual = cards[name]({...props,data:{...props.data,id:plannedId,isActive:true,totalContents:1},isClickable:false});
    assert.ok(JSON.stringify(actual).includes("Bite"));
    assert.ok(!JSON.stringify(actual).includes("Bites"));
  }
  const expected = [
    ["LessonProgressCard", "progress", "/lesson/c/id/learn-intro", true],
    ["LessonsCard", "journeyCarousel", "/lesson/id", true],
    ["CoursesCard", "grid", "/lesson/id", false],
    ["LessonsCard2", "journeySteps", "/lesson/c/id/learn-intro", false],
    ["StepsCard", "grid", "/lesson/c/id/learn-intro", false],
  ];
  for (const [name, size, route, carousel] of expected) {
    const denied = cards[name]({ ...props, isClickable: false });
    denied.props.onClick();
    assert.equal(routes.length, 0);
    const allowed = cards[name]({ ...props, isClickable: true });
    allowed.props.onClick();
    assert.equal(routes.pop(), route);
    assert.equal(calls.pop(), true);
    const [img] = all(allowed, n => n.type === "thumbnail");
    assert.equal(img.props.sizes, size);
    assert.equal(Boolean(img.props.carousel), carousel);
    assert.equal(Boolean(img.props.important), carousel);
    assert.equal(img.props.src, cloud);
    const labels = name === "LessonsCard" || name === "CoursesCard" ? ["step", "ìgbésẹ̀"] : ["Bite", "ìpín ẹ̀kọ́"];
    const localizedProps = { ...props, data: { ...props.data, estimatedDuration: 10, totalLessons: 1, totalContents: 1 } };
    for (const [languageChoice, min, unit] of [["english", "min", labels[0]], ["yoruba", "ìṣẹ́jú", labels[1]], ["english", "min", labels[0]]]) {
      language = languageChoice;
      const tree = JSON.stringify(cards[name](localizedProps));
      assert.ok(tree.includes(min));
      assert.ok(tree.includes(unit));
      assert.ok(tree.includes("Test")); // existing curriculum title is not translated
    }
  }
});
test("B01 first image only is marked important in carousel maps; access and order stay intact", () => {
  for (const file of ["ProgressSection.tsx", "PopularCourses.tsx", "UserLessons.tsx"]) {
    const content = source("components/dashboard/" + file);
    assert.match(content, /importantImage=\{index === 0\}/);
    if (file !== "UserLessons.tsx") {
      assert.match(content, /resolveTileAccess\(/);
      assert.match(content, /<SubscriptionTileOverlay state=\{tileState\}/);
      assert.match(content, /isClickable=\{gatingEnabled \? tileState === "accessible" :/);
    }
    if (file === "ProgressSection.tsx") assert.match(content, /orderStepsByJourney\(allLessonsData.data\)/);
  }
});
test("B05 original three Premium icons are inline at both sizes; other icons unchanged", () => {
  const Icon = loadTS(premiumFile, { "react/jsx-runtime": jsxRuntime, "next/image": def("mockImage") }).default;
  for (const name of ["premium-chat.svg", "premium-headphones.svg", "premium-mic.svg"]) {
    const asset = source("public/userDashboard/" + name);
    for (const size of [24, 45]) {
      const icon = Icon({ src: "/userDashboard/" + name, size });
      assert.equal(icon.type, "svg");
      assert.equal(icon.props.width, size);
      assert.equal(icon.props.height, size);
      assert.equal(icon.props["aria-hidden"], "true");
      assert.equal(icon.props.viewBox, "0 0 45 45");
      assert.equal(all(icon, n => n.type === "mockImage").length, 0);
      for (const p of all(icon, n => n.type === "path")) assert.ok(asset.includes(`d="${p.props.d}"`));
    }
  }
  assert.equal(Icon({ src: "/other.svg", size: 45 }).type, "mockImage");
  assert.match(source("components/MainDropdown.tsx"), /<PremiumMenuIcon src=\{option.icon\} size=\{45\}/);
  for (const nav of ["UserDashboardNav", "AdminDashboardNav"]) assert.match(source(`components/dashboard/${nav}.tsx`), /<PremiumMenuIcon src=\{option.icon\} size=\{24\}/);
});
test("B07 optimized 4x Home/Steps artwork retains original SVG dimensions and PNG alpha-capable payload", () => {
  for (const file of ["isHomeActive.svg", "isHomeInactive.svg", "isSteps.svg", "isStepsActive.svg"]) {
    const svg = source("public/userDashboard/" + file);
    assert.match(svg, /viewBox="0 0 4[56] 45"/);
    assert.match(svg, /<image[^>]+width="450" height="450"/);
    const match = svg.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
    assert.ok(match);
    const png = Buffer.from(match[1], "base64");
    assert.equal(png.readUInt32BE(16), 180);
    assert.equal(png.readUInt32BE(20), 180);
    assert.ok(svg.length < 50000, file);
  }
});

test("LOC-01: overlay switches EN/YO/EN, preserves exact approved copy, and never changes access behavior", () => {
  const tileCopy = loadTS("lib/dashboard/tileCopy.ts");
  let language = "english";
  const { SubscriptionTileOverlay: Overlay } = loadTS("lib/subscription-gating/SubscriptionTileOverlay.tsx", {
    react: {}, "react/jsx-runtime": jsxRuntime, "next/link": def("link"),
    "@/contexts/LanguageContext": { useLanguage: () => ({ currentLanguage: language }) },
    "@/lib/dashboard/tileCopy": tileCopy,
    "@/lib/lessons/routeAliases": loadTS("lib/lessons/routeAliases.ts"),
  });
  for (const lang of ["english", "yoruba", "english"]) {
    language = lang;
    const copy = tileCopy.getTileCopy(lang);
    assert.equal(Overlay({ state: "accessible" }), null);
    const inactive = Overlay({ state: "admin_inactive" });
    const inactiveText = JSON.stringify(inactive);
    assert.ok(inactiveText.includes(copy.comingSoon));
    assert.ok(inactiveText.includes(copy.notAvailable));
    assert.equal(all(inactive, n => n.type === "link").length, 0);
    const locked = Overlay({ state: "subscription_required" });
    const lockedText = JSON.stringify(locked);
    for (const text of [copy.unlock, copy.trial, copy.viewPlans]) assert.ok(lockedText.includes(text));
    const [link] = all(locked, n => n.type === "link");
    assert.equal(link.props.href, "/#pricing");
    let stopped = false;
    link.props.onClick({ stopPropagation: () => { stopped = true; } });
    assert.equal(stopped, true);
    assert.equal(all(Overlay({ state: "loading" }), n => n.type === "link").length, 0);
    assert.equal(all(Overlay({ state: "unavailable" }), n => n.type === "link").length, 0);
  }
  assert.equal(tileCopy.getTileCopy("yoruba").notAvailable, "Ẹ̀kọ́ yìí kò tíì wa nílẹ̀");
  assert.equal(tileCopy.getTileCopy("yoruba").comingSoon, "Ó ń bọ̀ láìpẹ́");
  assert.equal(tileCopy.getTileCopy("yoruba").unlock, "Ṣí sílẹ̀ pẹ̀lú Zabbot");
  assert.equal(tileCopy.getTileCopy("yoruba").trial, "Bẹ̀rẹ̀ ìdánwò ọ̀fẹ́ ọlọ́jọ́ méje tàbí ṣe ìforúkọsílẹ̀.");
  assert.equal(tileCopy.getTileCopy("yoruba").viewPlans, "Wo àwọn ètò ìforúkọsílẹ̀");
  assert.deepEqual(tileCopy.getTileCopy("french"), tileCopy.getTileCopy("english"));
});

