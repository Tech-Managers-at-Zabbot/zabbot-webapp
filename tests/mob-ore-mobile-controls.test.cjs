const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const page = read("app/premium/chat-with-ore/page.tsx");
const section = page.match(/<section aria-label="Chat history"[\s\S]*?<\/section>/)?.[0];

test("MOB-ORE-01: mobile history controls are not conditional on saved chats", () => {
  assert.ok(section);
  assert.match(section, /w-full min-w-0 lg:hidden/);
  assert.match(section, /grid-cols-1 gap-3 sm:grid-cols-\[minmax\(0,1fr\)_auto\]/);
  assert.match(section, /type="search"[\s\S]*?aria-label="Search conversations"[\s\S]*?value=\{searchTerm\}[\s\S]*?onChange=\{\(e\) => setSearchTerm\(e.target.value\)\}/);
  assert.match(section, /onClick=\{handleNewChat\}[\s\S]*?disabled=\{newChatDisabled\}[\s\S]*?\+ New Chat/);
  assert.ok(section.indexOf("+ New Chat") < section.indexOf("{conversations.length > 0"));
  assert.match(section, /searchTerm && conversations.length === 0/);
  assert.match(section, /No matching conversations/);
  assert.match(section, /onClick=\{\(\) => setActiveId\(item.id\)\}/);
  assert.match(section, /onRename=\{handleRename\}/);
  assert.match(section, /onDelete=\{handleDelete\}/);
  assert.match(page, /hidden lg:block w-1\/4 max-w-80/);
});

test("MOB-ORE-02: new chat clears filtering on success only, with pending guard", async () => {
  const handler = page.match(/const handleNewChat = async \(\) => \{[\s\S]*?\n  \};/)[0];
  for (const scenario of ["success", "failure", "disabled"]) {
    const calls = [];
    const run = vm.runInNewContext(handler + "\nhandleNewChat", {
      newChatDisabled: scenario === "disabled",
      setCreatingChat: value => calls.push(["pending", value]),
      start: async () => { calls.push(["start"]); if (scenario === "failure") throw new Error("test"); },
      setSearchTerm: value => calls.push(["search", value]),
      addAlert: () => calls.push(["alert"]),
      console: {error() {}},
    });
    await run();
    assert.deepEqual(calls, scenario === "success"
      ? [["pending", true], ["start"], ["search", ""], ["pending", false]]
      : scenario === "failure"
        ? [["pending", true], ["start"], ["alert"], ["pending", false]]
        : []);
  }
  assert.match(page, /if \(!message \|\| chatBusy \|\| sending \|\| loading \|\| creatingChat\) return/);
});

test("MOB-ORE-03: search uses existing case-insensitive server-history filtering", () => {
  const hook = read("hooks/useServerChat.ts");
  const expression = hook.match(/conversations: (conversations\.filter\([^\n]+\)),/)[1];
  const conversations = [{title:"Say Hello"}, {title:"Numbers"}, {title:"Hello again"}];
  for (const [searchTerm, expected] of [["hello",["Say Hello","Hello again"]],["NUM",["Numbers"]],["xyz",[]],["",conversations.map(c=>c.title)]]) {
    const filtered = vm.runInNewContext(expression, {conversations, searchTerm});
    assert.deepEqual(Array.from(filtered, c=>c.title), expected);
  }
});

test("MOB-ORE-04: mobile usage counter mirrors live quota and remains outside history conditions", () => {
  assert.ok(section);
  assert.match(section, /<p className="mb-3 text-center text-white" role="status" aria-live="polite">\s*\{usage \? <>Used \{usage.used\} out of \{totalCalls\}<\/> : loading \? "Loading daily usage\.\.\." : "Daily usage unavailable"\}/);
  assert.ok(section.indexOf("Used {usage.used}") < section.indexOf('type="search"'));
  assert.ok(section.indexOf("Used {usage.used}") < section.indexOf("{conversations.length > 0"));
  assert.match(page, /const totalCalls = usage\?\.limit \?\? 30;/);
  assert.match(page, /Used \{usage\?\.used \?\? 0\} out of \{totalCalls\}/);
  const hook = read("hooks/useServerChat.ts");
  assert.match(hook, /used: result.used/);
  assert.match(hook, /limit: result.limit/);
});
