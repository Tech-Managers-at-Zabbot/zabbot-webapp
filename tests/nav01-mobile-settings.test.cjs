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
