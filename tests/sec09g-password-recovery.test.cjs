/**
 * SEC-09G-C: exercise real client modules with mocked React hooks/browser/API.
 * No live credentials, Cloudflare, API, or production calls.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const source = file => fs.readFileSync(path.join(root, file), "utf8");
function loadTS(file, mocks = {}) {
  const filename = path.join(root, file);
  const compiled = ts.transpileModule(source(file), {
    fileName: filename, compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const m = new Module(filename, module);
  m.filename = filename;
  m.paths = Module._nodeModulePaths(path.dirname(filename));
  const requireOriginal = m.require.bind(m);
  m.require = name => Object.hasOwn(mocks, name) ? mocks[name] : requireOriginal(name);
  m._compile(compiled, filename);
  return m.exports;
}

const recovery = loadTS("lib/passwordRecovery.ts");
const Forgot = "components/changePasswordFlow/ForgotPasswordComponent.tsx";
const Change = "components/changePasswordFlow/ChangePasswordComponent.tsx";
const defaultExport = value => ({ __esModule: true, default: value });

// A small deterministic hook renderer for these forms. Execute effects between
// renders and preserve hook state/refs, rather than testing just source strings.
function hooks() {
  const slots = [];
  let index = 0, changed = false, effects = [];
  const react = {
    useState(initial) {
      const i = index++;
      if (!Object.hasOwn(slots, i)) slots[i] = typeof initial === "function" ? initial() : initial;
      return [slots[i], value => {
        const next = typeof value === "function" ? value(slots[i]) : value;
        if (!Object.is(next, slots[i])) { slots[i] = next; changed = true; }
      }];
    },
    useRef(initial) {
      const i = index++;
      if (!Object.hasOwn(slots, i)) slots[i] = { current: initial };
      return slots[i];
    },
    useEffect(fn, deps) {
      const i = index++;
      const prev = slots[i];
      if (!prev || !deps || deps.some((v, j) => !Object.is(v, prev[j]))) {
        slots[i] = deps;
        effects.push(fn);
      }
    },
    useLayoutEffect(fn, deps) { return react.useEffect(fn, deps); },
  };
  const jsx = (type, props, key) => ({ type, props, key });
  return {
    react,
    jsxRuntime: { jsx, jsxs: jsx, Fragment: "fragment" },
    render(Component) {
      for (let limit = 0; limit < 20; limit++) {
        index = 0; changed = false; effects = [];
        const result = Component();
        effects.forEach(fn => fn());
        if (!changed) return result;
      }
      throw new Error("Hook renderer did not settle");
    },
  };
}

function findAll(tree, predicate) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(node => findAll(node, predicate));
  return [...(predicate(tree) ? [tree] : []), ...findAll(tree.props?.children, predicate)];
}

function mount(file, { href = "https://staging.example.invalid/forgot-password", pending = false } = {}) {
  const render = hooks();
  const alerts = [], navigations = [], requests = [], replaced = [];
  let resets = 0, searchParams = new URL(href).searchParams, languageLoading = false;
  const previousWindow = global.window;
  const location = {
    href,
    replace(value) {
      replaced.push({ kind: "location", value });
      location.href = new URL(value, location.href).toString();
      searchParams = new URL(location.href).searchParams;
    },
  };
  global.window = {
    location,
    history: {
      replaceState(state, title, value) {
        replaced.push({ kind: "history", state, title, value });
        location.href = new URL(value, location.href).toString();
        searchParams = new URL(location.href).searchParams;
      },
    },
  };
  const mutation = () => ({
    isPending: pending,
    reset: () => resets++,
    mutate: (payload, handlers) => requests.push({ payload, handlers }),
  });
  const mocks = {
    react: render.react,
    "react/jsx-runtime": render.jsxRuntime,
    "../InAppButton": defaultExport("submit-button"),
    "../NormalInputField": defaultExport("input-field"),
    "../authPage/SignupTurnstile": defaultExport("turnstile-widget"),
    "../CustomSpinner": { CustomSpinner: "spinner" },
    "react-icons/io5": { IoChevronBackSharp: "icon", IoCloseOutline: "icon" },
    "react-icons/ai": { AiOutlineEye: "icon", AiOutlineEyeInvisible: "icon" },
    "react-icons/pi": { PiWarningCircle: "icon" },
    "next-alert": { useAlert: () => ({ addAlert: (...args) => alerts.push(args) }) },
    "next/navigation": {
      useRouter: () => ({ push: value => navigations.push(value), back: () => {} }),
      useSearchParams: () => searchParams,
    },
    "@/constants/colors": { appColors: { darkRoyalBlueForBtn: "blue" } },
    "@/contexts/LanguageContext": { usePageLanguage: () => ({ getPageText: key => key, isPageLoading: languageLoading }) },
    "@/services/generalApi/authentication/mutation": { useRequestPasswordLink: mutation, useResetPassword: mutation },
    "@/lib/passwordRecovery": recovery,
  };
  const Component = loadTS(file, mocks).default;
  let tree;
  const refresh = () => (tree = render.render(Component));
  const nodes = type => findAll(tree, node => node.type === type);
  const input = (id, value) => {
    const field = nodes("input-field").find(node => node.props.id === id);
    assert.ok(field, id);
    field.props.onChange({ target: { value } });
    refresh();
  };
  const submit = () => nodes("form")[0].props.onSubmit({ preventDefault() {} });
  const disabled = () => nodes("submit-button")[0].props.disabled;
  refresh();
  return { alerts, navigations, requests, replaced, location, refresh, nodes, input, submit, disabled,
    get resets() { return resets; },
    setPending(value) { pending = value; refresh(); },
    setLanguageLoading(value) { languageLoading = value; refresh(); },
    cleanup() { global.window = previousWindow; },
  };
}

function withFlag(value, fn) {
  const key = "NEXT_PUBLIC_PASSWORD_RESET_TURNSTILE_ENABLED";
  const before = process.env[key];
  if (value === undefined) delete process.env[key]; else process.env[key] = value;
  try { return fn(); } finally {
    if (before === undefined) delete process.env[key]; else process.env[key] = before;
  }
}

test("C01–C03: reset flag off preserves old contract; on renders one action-bound widget and blocks Enter until solved", () => {
  withFlag(undefined, () => {
    const form = mount(Forgot);
    try {
      assert.equal(form.nodes("turnstile-widget").length, 0);
      form.input("email", "TEST@example.invalid");
      assert.equal(form.disabled(), false);
      form.submit(); form.submit();
      assert.equal(form.requests.length, 1);
      assert.deepEqual(form.requests[0].payload, { email: "test@example.invalid" });
    } finally { form.cleanup(); }
  });
  withFlag("true", () => {
    const form = mount(Forgot);
    try {
      form.input("email", "test@example.invalid");
      assert.equal(form.nodes("turnstile-widget").length, 1);
      const widget = form.nodes("turnstile-widget")[0];
      assert.equal(widget.props.action, "password-reset");
      assert.equal(form.disabled(), true);
      form.submit();
      assert.equal(form.requests.length, 0);
      widget.props.onToken("fake-challenge"); form.refresh();
      assert.equal(form.disabled(), false);
      form.submit(); form.submit();
      assert.equal(form.requests.length, 1);
      assert.deepEqual(form.requests[0].payload, { email: "test@example.invalid", turnstileToken: "fake-challenge" });
      form.requests[0].handlers.onError(new recovery.PasswordRecoveryError(400)); form.refresh();
      assert.equal(form.disabled(), true);
      const next = form.nodes("turnstile-widget")[0];
      assert.notEqual(widget.key, next.key);
      assert.equal(form.resets, 1);
      form.submit();
      assert.equal(form.requests.length, 1);
      next.props.onToken("fresh-challenge"); form.refresh();
      form.submit();
      assert.equal(form.requests[1].payload.turnstileToken, "fresh-challenge");
    } finally { form.cleanup(); }
  });
});

test("C02–C03: challenge expiry, pending submission, and widget remount during language loading fail closed", () => {
  withFlag("true", () => {
    const form = mount(Forgot);
    try {
      form.input("email", "test@example.invalid");
      form.nodes("turnstile-widget")[0].props.onToken("verified"); form.refresh();
      form.nodes("turnstile-widget")[0].props.onToken(""); form.refresh();
      assert.equal(form.disabled(), true);
      form.nodes("turnstile-widget")[0].props.onToken("verified-again"); form.refresh();
      form.setPending(true);
      form.submit();
      assert.equal(form.requests.length, 0);
      form.setPending(false);
      form.setLanguageLoading(true);
      form.setLanguageLoading(false);
      assert.equal(form.disabled(), true);
      assert.equal(form.nodes("turnstile-widget").length, 1);
    } finally { form.cleanup(); }
  });
});

test("C04–C05: success and legacy ineligible cases share the same confirmation, errors never expose backend bodies", () => {
  withFlag("false", () => {
    for (const oldStatus of [null, 403, 404]) {
      const form = mount(Forgot);
      try {
        form.input("email", "test@example.invalid");
        form.submit();
        const handlers = form.requests[0].handlers;
        if (oldStatus) handlers.onError(new recovery.PasswordRecoveryError(oldStatus));
        else handlers.onSuccess({ message: "account-specific downstream message" });
        assert.deepEqual(form.alerts, [["Success", recovery.PASSWORD_RESET_CONFIRMATION, "success"]]);
        assert.deepEqual(form.navigations, ["/login"]);
      } finally { form.cleanup(); }
    }
    const form = mount(Forgot);
    try {
      form.input("email", "test@example.invalid"); form.submit();
      form.requests[0].handlers.onError({ response: { data: { message: "PRIVATE-email-token" } } });
      assert.deepEqual(form.alerts, [["Error", recovery.PASSWORD_RESET_REQUEST_FAILED, "error"]]);
      assert.deepEqual(form.navigations, []);
    } finally { form.cleanup(); }
  });
});

test("C06: URL extraction removes every token entry, preserves other URL fields, rejects ambiguous credentials", () => {
  assert.deepEqual(recovery.extractPasswordResetToken("https://example.invalid/change-password?lang=en&token=test.jwt&other=1#section"),
    { token: "test.jwt", cleanPath: "/change-password?lang=en&other=1#section" });
  for (const query of ["token=", "token=one&token=two", "token=%20", "token=" + "x".repeat(4097)]) {
    assert.deepEqual(recovery.extractPasswordResetToken("https://example.invalid/change-password?" + query),
      { token: null, cleanPath: "/change-password" });
  }
  assert.equal(recovery.extractPasswordResetToken("https://example.invalid/change-password"), null);
});

test("C05–C06: real reset form scrubs the URL before submission, keeps the token in memory, and permits safe retry", () => {
  const form = mount(Change, { href: "https://staging.example.invalid/change-password?token=unit.jwt&lang=en" });
  try {
    assert.deepEqual(form.replaced, [{ kind: "history", state: null, title: "", value: "/change-password?lang=en" }]);
    assert.equal(new URL(form.location.href).searchParams.has("token"), false);
    form.input("newPassword", "NewPassword123"); form.input("confirmPassword", "NewPassword123");
    assert.equal(form.disabled(), false);
    form.submit(); form.submit();
    assert.equal(form.requests.length, 1);
    assert.deepEqual(form.requests[0].payload, { token: "unit.jwt", newPassword: "NewPassword123", confirmNewPassword: "NewPassword123" });
    form.requests[0].handlers.onError({ response: { data: { message: "PRIVATE body" } } }); form.refresh();
    assert.deepEqual(form.alerts, [["Error", recovery.PASSWORD_RESET_FAILED, "error"]]);
    form.submit();
    assert.equal(form.requests[1].payload.token, "unit.jwt");
    form.requests[1].handlers.onSuccess(); form.refresh();
    assert.equal(form.disabled(), true);
    assert.deepEqual(form.navigations, ["/success-page"]);
    assert.equal(form.resets, 2);
  } finally { form.cleanup(); }
});

test("C06: refresh without a token and duplicate tokens cannot submit matching passwords", () => {
  for (const query of ["", "?token=a&token=b"]) {
    const form = mount(Change, { href: "https://staging.example.invalid/change-password" + query });
    try {
      form.input("newPassword", "NewPassword123"); form.input("confirmPassword", "NewPassword123");
      assert.equal(form.disabled(), true);
      form.submit();
      assert.equal(form.requests.length, 0);
      assert.equal(new URL(form.location.href).searchParams.has("token"), false);
    } finally { form.cleanup(); }
  }
});

test("C05: real public recovery API sends credential only in POST body and never retains raw response or Axios error", async () => {
  const calls = [];
  let reject = false;
  const fake = { response: { status: 429, data: { message: "private-token" } }, config: { data: "private-password" } };
  const api = loadTS("services/generalApi/authentication/api.ts", {
    "@/lib/passwordRecovery": recovery,
    "@/utilities/utilities": { getUserTimezone: () => "UTC" },
    "../../axiosInstance": defaultExport({ post: () => { throw Error("authenticated API forbidden for recovery"); } }),
    axios: defaultExport({
      isAxiosError: error => error === fake,
      create: options => ({
        post: async (route, payload) => {
          calls.push({ route, payload, options });
          if (reject) throw fake;
          return { data: { email: "private@example.invalid", token: "private-token" } };
        },
      }),
    }),
  });
  assert.equal(await api.requestPasswordResetLink({ email: "test@example.invalid", turnstileToken: "test-challenge" }), undefined);
  assert.equal(await api.resetPassword({ token: "test.jwt", newPassword: "password1", confirmNewPassword: "password1" }), undefined);
  assert.equal(calls[0].route, "/users/auth/reset-password-request");
  assert.equal(calls[1].route, "/users/auth/reset-password");
  assert.deepEqual(calls[0].payload, { email: "test@example.invalid", turnstileToken: "test-challenge" });
  assert.equal(calls[1].payload.token, "test.jwt");
  reject = true;
  await assert.rejects(api.resetPassword({ token: "test.jwt", newPassword: "password1", confirmNewPassword: "password1" }), error => {
    assert.ok(error instanceof recovery.PasswordRecoveryError);
    assert.equal(error.status, 429);
    assert.equal(error.config, undefined);
    assert.equal(error.response, undefined);
    assert.ok(!JSON.stringify(error).includes("private"));
    return true;
  });
  assert.equal(recovery.passwordResetRequestErrorMessage(new recovery.PasswordRecoveryError(429)), "Too many requests. Please wait and try again.");
});

test("C05: recovery mutation cache cannot retain completed requests after reset/unmount or retry automatically", () => {
  const mutation = loadTS("services/generalApi/authentication/mutation.ts", {
    "@tanstack/react-query": { useMutation: opts => opts },
    "./api": { requestPasswordResetLink() {}, resetPassword() {} },
  });
  for (const opts of [mutation.useRequestPasswordLink(), mutation.useResetPassword()]) {
    assert.equal(opts.gcTime, 0);
    assert.equal(opts.retry, false);
    assert.equal(opts.onError, undefined);
  }
  assert.ok(!source(Forgot).includes("console."));
  assert.ok(!source(Change).includes("console."));
});

test("C07: only recovery routes have no-referrer/no-store headers and dynamic rendering", async () => {
  const config = loadTS("next.config.ts").default;
  const headers = await config.headers();
  assert.deepEqual(headers.map(rule => rule.source), ["/forgot-password", "/change-password"]);
  for (const rule of headers) assert.deepEqual(rule.headers, [
    { key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "no-store" },
  ]);
  for (const file of ["app/forgot-password/page.tsx", "app/change-password/page.tsx"]) {
    assert.match(source(file), /export const dynamic = "force-dynamic"/);
  }
});
