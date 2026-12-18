const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = ["./scientific.js", "./script.js"].map(file => fs.readFileSync(require.resolve(file), "utf8")).join("\n");

function run(keys, scientific = false) {
  const listeners = {};
  const addEventListener = (name, handler) => { listeners[name] = handler; };
  const result = { classList: { toggle() {} } };
  const expression = {};
  const elements = { "#result": result, "#expression": expression, ".keypad": { addEventListener } };
  const document = { addEventListener, querySelector: selector => elements[selector] };
  const history = [];
  elements["#history-panel"] = { hidden: true };
  elements[".science"] = { hidden: !scientific, addEventListener() {} };
  elements[".modes"] = { addEventListener() {} };
  const createHistory = () => ({ add: (expression, result) => history.push({ expression, result }) });
  const context = vm.createContext({ document, createHistory });
  vm.runInContext(source, context);
  for (const key of keys) {
    if (scientific && key === "RAD") {
      vm.runInContext("degrees = false", context);
    } else if (scientific && (key.length > 1 || "√∛²³".includes(key))) {
      context.handleInput(key);
    } else if (key === "±") {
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

for (const [input, expected] of [
  ["2+3*4=", "14"], ["(2+3)*4=", "20"], ["2^3^2=", "512"],
  ["-2^2=", "-4"], ["2^-3=", "0.125"], ["2(3+4)=", "14"],
  ["5!=", "120"], ["0!=", "1"], ["171!=", "Error"], ["2.5!=", "Error"],
  ["8/0=", "Error"], ["2+=", "Error"], ["(2+3=", "5"],
  ["1250*8%+75=", "175"], ["1/0=3+4=", "7"],
  [["sin", "3", "0", ")", "+", "√", "2", "5", ")", "="], "5.5"],
  [["RAD", "sin", "π", "/", "2", "="], "1"],
  [["tan", "9", "0", "="], "Error"], [["asin", "1", "="], "90"],
  [["cos", "6", "0", "="], "0.5"], [["acos", "0", "="], "90"],
  [["atan", "1", "="], "45"], [["√", "-", "1", "="], "Error"],
  [["ln", "e", "="], "1"], [["log", "1", "0", "0", "="], "2"],
  [["log", "0", "="], "Error"], [["10ˣ", "2", "="], "100"],
  [["eˣ", "0", "="], "1"], [["∛", "8", "="], "2"],
  [["4", "²", "+", "2", "³", "="], "24"],
]) {
  test("scientific " + input, () => assert.equal(run(input, true).result, expected));
}

test("only save completed, valid expressions", () => {
  assert.deepEqual(run("1250*8%+75==").history, [{ expression: "1250 × 8% + 75", result: "175" }]);
  assert.deepEqual(run("2+3*4=").history, [{ expression: "(2 + 3) × 4", result: "20" }]);
  assert.deepEqual(run("8/0=").history, []);
});
