/** NAV-01: run the actual shared navigation component with mocked hooks/router. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const filename = path.join(root, "components/dashboard/UserDashboardNav.tsx");
const source = fs.readFileSync(filename, "utf8");
const compiled = ts.transpileModule(source, {
  fileName: filename,
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
const jsx = (type, props, key) => ({ type, props, key });
const def = value => ({ __esModule: true, default: value });
function all(tree, predicate) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(v => all(v, predicate));
  return [...(predicate(tree) ? [tree] : []), ...all(tree.props?.children, predicate)];
}
function mount({ pathname = "/user-dashboard", tab = "", role = "user" } = {}) {
  const slots = [];
  let cursor = 0;
  const routes = [], loads = [];
  const mocks = {
    react: { useState(initial) {
      const index = cursor++;
      if (!Object.hasOwn(slots, index)) slots[index] = initial;
      return [slots[index], value => {
        slots[index] = typeof value === "function" ? value(slots[index]) : value;
      }];
    }, useEffect() {} },
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "fragment" },
    "next/image": def("mockImage"),
    "next/navigation": {
      usePathname: () => pathname,
      useSearchParams: () => new URLSearchParams(tab ? { tab } : {}),
      useRouter: () => ({ push: route => routes.push(route) }),
    },
    "../MainDropdown": def("mockDropdown"),
    "./PremiumMenuIcon": def("mockPremiumIcon"),
    "../languageToggle/LanguageToggle": def("mockLanguageToggle"),
    "./DashboardSubscribeButton": def("mockSubscribeButton"),
    "../general/Modal": { Modal: "mockModal" },
    "../InAppButton": def("mockButton"),
    "../CustomSpinner": { CustomSpinner: "mockSpinner" },
    "next-alert": { useAlert: () => ({ addAlert() {} }) },
    "@/contexts/LoadingProvider": { useLoading: () => ({ setLoading: value => loads.push(value) }) },
    "@/contexts/UserContext": { useUser: () => ({ userDetails: { role }, setUserDetails() {} }) },
    "js-cookie": def({ remove() {} }),
  };
  const m = new Module(filename, module);
  m.filename = filename;
  m.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = m.require.bind(m);
  m.require = name => Object.hasOwn(mocks, name) ? mocks[name] : original(name);
  m._compile(compiled.outputText, filename);
  const render = () => { cursor = 0; return m.exports.default({}); };
  const menu = tree => all(tree, n => n.type === "div" && n.props?.className?.includes("max-h-[80vh]"))[0];
  const open = () => {
    const tree = render();
    const toggle = all(tree, n => n.type === "button" && n.props?.className?.includes("flex items-center gap-2 text-white"))[0];
    assert.ok(toggle, "mobile toggle exists");
    toggle.props.onClick();
    assert.ok(menu(render()), "drawer opened");
  };
  const item = name => {
    const nodes = all(menu(render()), n => n.type === "button" &&
      all(n, child => child.type === "span" && child.props?.children === name).length > 0);
    assert.equal(nodes.length, 1, name);
    return nodes[0];
  };
  return { routes, loads, render, menu, open, item };
}
for (const [name, tab] of [["Profile", "profile"], ["Notifications", "notifications"]]) {
  for (const [role, pathname] of [["user", "/user-dashboard"], ["admin", "/admin"]]) {
    test(`${role}: mobile ${name} opens its matching settings tab without a stuck global loader`, () => {
      const m = mount({ role, pathname });
      m.open();
      const button = m.item(name);
      assert.equal(button.props.disabled, false);
      assert.match(button.props.className, /text-\[#FFFFFF\]/);
      assert.equal(all(button, n => n.type === "mockImage")[0].props.src, `/userDashboard/${tab}.svg`);
      button.props.onClick();
      assert.deepEqual(m.routes, [`/user-settings?tab=${tab}`]);
      assert.deepEqual(m.loads, []);
      assert.equal(m.menu(m.render()), undefined);
    });
  }
  test(`mobile ${name}: switching tabs on same pathname navigates and closes drawer`, () => {
    const m = mount({ pathname: "/user-settings", tab: tab === "profile" ? "notifications" : "profile" });
    m.open();
    m.item(name).props.onClick();
    assert.deepEqual(m.routes, [`/user-settings?tab=${tab}`]);
    assert.deepEqual(m.loads, []);
    assert.equal(m.menu(m.render()), undefined);
  });
  test(`mobile ${name}: active icon is valid and re-select closes without duplicate navigation`, () => {
    const m = mount({ pathname: "/user-settings", tab });
    m.open();
    const button = m.item(name);
    assert.match(button.props.className, /bg-\[#FFE933\]/);
    assert.equal(all(button, n => n.type === "mockImage")[0].props.src, `/userDashboard/${tab}.svg`);
    button.props.onClick();
    assert.deepEqual(m.routes, []);
    assert.deepEqual(m.loads, []);
    assert.equal(m.menu(m.render()), undefined);
  });
}
test("default settings profile can be opened explicitly without starting a loader", () => {
  const m = mount({ pathname: "/user-settings" });
  m.open();
  m.item("Profile").props.onClick();
  assert.deepEqual(m.routes, ["/user-settings?tab=profile"]);
  assert.deepEqual(m.loads, []);
  assert.equal(m.menu(m.render()), undefined);
});
test("Marketplace remains truly disabled in the mobile drawer for user and admin", () => {
  for (const role of ["user", "admin"]) {
    const m = mount({ role });
    m.open();
    const button = m.item("Marketplace");
    assert.equal(button.props.disabled, true);
    assert.match(button.props.className, /text-\[#666666\]/);
    // React/browser blocks native disabled clicks; route handler is also a no-op.
    button.props.onClick();
    assert.deepEqual(m.routes, []);
    assert.deepEqual(m.loads, []);
    assert.ok(m.menu(m.render()));
  }
});
test("existing desktop Marketplace and Payment behavior remains unchanged", () => {
  const m = mount();
  const tree = m.render();
  const desktop = all(tree, n => n.type === "section" && n.props?.className?.includes("hidden lg:flex"))[0];
  assert.ok(desktop);
  const item = name => all(desktop, n => n.type === "nav" &&
    all(n, child => child.type === "div" && child.props?.children === name).length > 0)[0];
  item("Marketplace").props.onClick();
  assert.deepEqual(m.routes, []);
  item("Payment").props.onClick();
  assert.deepEqual(m.routes, ["/user-settings?tab=payment"]);
  assert.deepEqual(m.loads, []);
});

test("mobile Settings opens the default profile route from the dashboard without a loader", () => {
  const m = mount();
  m.open();
  m.item("Settings").props.onClick();
  assert.deepEqual(m.routes, ["/user-settings"]);
  assert.deepEqual(m.loads, []);
  assert.equal(m.menu(m.render()), undefined);
});
for (const tab of ["profile", "payment", "notifications", "achievements"]) {
  test(`mobile Settings returns from ${tab} to the default profile without a loader`, () => {
    const m = mount({ pathname: "/user-settings", tab });
    m.open();
    m.item("Settings").props.onClick();
    assert.deepEqual(m.routes, ["/user-settings"]);
    assert.deepEqual(m.loads, []);
    assert.equal(m.menu(m.render()), undefined);
  });
}
test("re-selecting the default Settings route closes the drawer without a stuck loader or invalid image", () => {
  const m = mount({ pathname: "/user-settings" });
  m.open();
  const button = m.item("Settings");
  assert.match(button.props.className, /bg-\[#FFE933\]/);
  assert.equal(all(button, n => n.type === "mockImage")[0].props.src, "/userDashboard/settings.svg");
  button.props.onClick();
  assert.deepEqual(m.routes, []);
  assert.deepEqual(m.loads, []);
  assert.equal(m.menu(m.render()), undefined);
});

test("NAV-03: primary mobile drawer and backdrop stack above Home, Journeys and Steps page headers", () => {
  for (const pathname of ["/user-dashboard", "/user-dashboard/lessons", "/user-dashboard/steps"]) {
    const m = mount({ pathname });
    const closed = m.render();
    assert.match(closed.props.className, /(?:^| )z-50(?: |$)/);
    assert.doesNotMatch(closed.props.className, /(?:^| )z-\[300\](?: |$)/);
    m.open();
    const opened = m.render();
    // Elevate the navbar's ancestor stacking context, not only its drawer.
    assert.match(opened.props.className, /(?:^| )z-\[300\] lg:z-50(?: |$)/);
    assert.match(opened.props.className, /has-\[\[data-premium-open=true\]\]:z-\[300\]/);
    const drawer = m.menu(opened);
    assert.match(drawer.props.className, /bg-\[#162B6E\]/);
    assert.match(drawer.props.className, /\bz-50\b/);
    const [backdrop] = all(opened, n => n.type === "div" && n.props?.className?.includes("fixed inset-0 bg-black/50"));
    assert.ok(backdrop);
    assert.match(backdrop.props.className, /\bz-40\b/);
    for (const page of ["app/user-dashboard/page.tsx", "app/user-dashboard/lessons/page.tsx", "app/user-dashboard/steps/page.tsx"]) {
      const pageSource = fs.readFileSync(path.join(root, page), "utf8");
      const levels = [...pageSource.matchAll(/(?:^|\s)z-\[(\d+)\]/g)].map(m => +m[1]);
      assert.ok(levels.every(z => z < 300), page);
    }
    backdrop.props.onClick();
    const dismissed = m.render();
    assert.equal(m.menu(dismissed), undefined);
    assert.match(dismissed.props.className, /(?:^| )z-50(?: |$)/);
    assert.doesNotMatch(dismissed.props.className, /(?:^| )z-\[300\](?: |$)/);
    assert.deepEqual(m.routes, []);
  }
});


// SUB-UX-01: exercise the real CTA with isolated, server-response mocks.
const ctaPath = path.join(root, "components/dashboard/DashboardSubscribeButton.tsx");
const ctaSource = fs.readFileSync(ctaPath, "utf8");
const ctaCompiled = ts.transpileModule(ctaSource, {
  fileName: ctaPath,
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  reportDiagnostics: true,
});
assert.equal(ctaCompiled.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
function cta({ state = "denied", entitlement = null, userId = "learner", role = "user", language = "english", history = [], billing = null, placement = "all" } = {}) {
  const queries = [];
  const displayChecks = [];
  const mocks = {
    "next/link": def("mockLink"),
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "@/contexts/LanguageContext": { useLanguage: () => ({ currentLanguage: language }) },
    "@/contexts/UserContext": { useUser: () => ({ userDetails: { id: userId, role } }) },
    "@/lib/subscription-gating/useSubscriptionEntitlement": { useSubscriptionEntitlement: (display) => { displayChecks.push(display); return { state, entitlement }; } },
    "@/services/payment/transactions/api": { getUserPaymentHistory() {}, getUserSubscriptionListing() {} },
    "@tanstack/react-query": { useQuery: options => {
      queries.push(options);
      return { isSuccess: true, data: { data: options.queryKey[0] === "dashboardSubscribeHistory" ? { allUserTransactions: history } : billing } };
    }},
  };
  const m = new Module(ctaPath, module);
  m.filename = ctaPath;
  m.paths = Module._nodeModulePaths(path.dirname(ctaPath));
  m.require = name => {
    assert.ok(Object.hasOwn(mocks, name), name);
    return mocks[name];
  };
  m._compile(ctaCompiled.outputText, ctaPath);
  return { link: m.exports.default({ placement }), queries, displayChecks };
}
test("SUB-UX-01: free learner gets direct plans link on every viewport; prior subscriber gets Renew", () => {
  const { link, queries, displayChecks } = cta();
  assert.equal(link.props.children, "Subscribe");
  assert.equal(link.props.href, "/user-settings?tab=payment&subscribe=1");
  assert.doesNotMatch(link.props.className, /lg:hidden/);
  assert.deepEqual(displayChecks, [true]);
  assert.match(cta({ placement: "mobile" }).link.props.className, /inline-flex lg:hidden/);
  assert.match(cta({ placement: "desktop" }).link.props.className, /hidden lg:inline-flex/);
  assert.match(link.props.className, /min-h-11/);
  assert.deepEqual(queries[0].queryKey, ["dashboardSubscribeHistory", "learner"]);
  assert.equal(cta({ history: [{ userId: "learner", status: "success" }] }).link.props.children, "Renew Subscription");
  assert.equal(cta({ history: [{ userId: "other", status: "success" }] }).link.props.children, "Subscribe");
  assert.equal(cta({ language: "yoruba" }).link.props.children, "Ṣe àlábàápín");
});
test("SUB-UX-01C: subscription action remains visible during account loading, lookup failure, and missing profile data", () => {
  for (const role of ["user", "admin"]) {
    for (const placement of ["all", "desktop", "mobile"]) {
      for (const input of [
        { state: "loading" }, { state: "unavailable" }, { userId: "" },
        { state: "granted", entitlement: null }
      ]) {
        const { link } = cta({ ...input, role, placement });
        assert.equal(link.props.children, "Subscribe");
        assert.equal(link.props.href, "/user-settings?tab=payment&subscribe=1");
      }
    }
  }
});
test("SUB-UX-01C: confirmed paid accounts have a visible management link, not a purchase prompt", () => {
  for (const input of [
    { state: "granted", entitlement: { reason: "lifetime_paid" } },
    { state: "granted", entitlement: { reason: "recurring_period" }, billing: { userId: "learner", trialEndsAt: "2000-01-01" } },
    { state: "granted", entitlement: { reason: "recurring_period" }, billing: null },
  ]) {
    const { link } = cta(input);
    assert.equal(link.props.children, "Manage Subscription");
    assert.equal(link.props.href, "/user-settings?tab=payment");
  }
});
test("SUB-UX-01D: monthly, annual and lifetime trials show Manage Subscription without a second billing lookup", () => {
  for (const role of ["user", "admin"]) {
    for (const placement of ["all", "desktop", "mobile"]) {
      for (const entitlement of [
        { reason: "recurring_period", planType: "monthly" },
        { reason: "recurring_period", planType: "annual" },
        { reason: "lifetime_trial", planType: "lifetime" },
      ]) {
        for (const language of ["english", "yoruba"]) {
          const { link, queries } = cta({ role, placement, state: "granted", entitlement, language });
          assert.equal(link.props.children, language === "yoruba" ? "Ṣàkóso àlábàápín" : "Manage Subscription");
          assert.equal(link.props.href, "/user-settings?tab=payment");
          assert.equal(queries.length, 1);
          assert.equal(queries[0].enabled, false);
        }
      }
    }
  }
});
test("SUB-UX-01B: admin and learner receive identical subscription-status decisions", () => {
  for (const placement of ["all", "desktop", "mobile"]) {
    for (const role of ["user", "admin"]) {
      assert.equal(cta({ role, placement }).link.props.children, "Subscribe");
      assert.equal(cta({ role, placement, history: [{ userId: "learner", status: "success" }] }).link.props.children, "Renew Subscription");
      assert.equal(cta({ role, placement, state: "granted", entitlement: { reason: "lifetime_paid" } }).link.props.children, "Manage Subscription");
      assert.equal(cta({ role, placement, state: "granted", entitlement: { reason: "lifetime_trial" } }).link.props.href, "/user-settings?tab=payment");
    }
  }
});
test("SUB-UX-01B: exactly one visible CTA per viewport on Home and shared navigation on other dashboards", () => {
  const home = fs.readFileSync(path.join(root, "app/user-dashboard/page.tsx"), "utf8");
  assert.match(home, /<DashboardSubscribeButton placement="mobile" \/>\s*\{\/\* Settings/);
  for (const pathname of ["/user-dashboard", "/user-dashboard/lessons", "/user-dashboard/steps", "/admin"]) {
    const m = mount({ pathname });
    const buttons = all(m.render(), n => n.type === "mockSubscribeButton");
    assert.equal(buttons.length, 1);
    assert.equal(buttons[0].props.placement, pathname === "/user-dashboard" ? "desktop" : "all");
    m.open();
    assert.equal(all(m.render(), n => n.type === "mockSubscribeButton").length, 0);
  }
  for (const pathname of ["/user-settings", "/payment-page"]) {
    assert.equal(all(mount({ pathname }).render(), n => n.type === "mockSubscribeButton").length, 0);
  }
});
test("SUB-UX-01: deep link waits for verified payment history and only opens the existing modal without a current plan", () => {
  const settings = fs.readFileSync(path.join(root, "app/user-settings/page.tsx"), "utf8");
  assert.match(settings, /!paymentHistorySuccess \|\| paymentHistoryFetching\) return;/);
  assert.match(settings, /userPaymentHistory\.data\.userCurrentPlan === null\) \{\s*setSubScriptionModalOpen\(true\)/);
  assert.match(settings, /router\.replace\("\/user-settings\?tab=payment"\)/);
});
