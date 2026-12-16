const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require.resolve("./script.js"), "utf8");

function run(keys) {
  const listeners = {};
  const addEventListener = (name, handler) => { listeners[name] = handler; };
  const result = { classList: { toggle() {} } };
  const expression = {};
  const elements = { "#result": result, "#expression": expression, ".keypad": { addEventListener } };
  const document = { addEventListener, querySelector: selector => elements[selector] };
  const history = [];
  elements["#history-panel"] = { hidden: true };
  const createHistory = () => ({ add: (expression, result) => history.push({ expression, result }) });
  vm.runInNewContext(source, { document, createHistory });
  for (const key of keys) {
    if (key === "±") {
      const button = { dataset: { action: "toggle-sign" } };
      listeners.click({ target: { closest: () => button } });
    } else {
      listeners.keydown({ key, preventDefault() {} });
    }
  }
  return { result: result.textContent, expression: expression.textContent.trim(), history };
}

for (const [keys, expected] of [
  ["2+3+4=", "9"], ["1250*8%+75=", "175"], ["12/3*2=", "8"],
  ["8/0+2=", "Error"], ["8/0=", "Error"], ["8/0=5+1=", "6"],
  ["1/100000000000=", "1e-11"], ["0.1+0.2=", "0.3"],
  ["200+10%=", "220"], ["200-10%=", "180"], ["50%", "0.5"],
  ["5+*3=", "15"], ["2+±3=", "-1"], ["2..5*2=", "5"],
  [["1", "2", "Backspace", "Enter"], "1"], [["8", "/", "0", "+", "Escape"], "0"],
]) {
  test(String(keys), () => assert.equal(run(keys).result, expected));
}

test("new input clears the finished expression", () => {
  assert.equal(run("2+3=7").expression, "");
  assert.equal(run("2+3=.").expression, "");
});

test("only save completed, valid expressions", () => {
  assert.deepEqual(run("1250*8%+75==").history, [{ expression: "1250 × 8% + 75", result: "175" }]);
  assert.deepEqual(run("2+3*4=").history, [{ expression: "(2 + 3) × 4", result: "20" }]);
  assert.deepEqual(run("8/0=").history, []);
});
