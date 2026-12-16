const expressionEl = document.querySelector("#expression");
const resultEl = document.querySelector("#result");

let current = "0";
let previous = null;
let operator = null;
let phase = "entry";
let expression = "";
let percentLabel = "";
const historyPanel = document.querySelector("#history-panel");
const calculations = createHistory();

const operations = {
  "+": (a, b) => a + b,
  "−": (a, b) => a - b,
  "×": (a, b) => a * b,
  "÷": (a, b) => a / b,
};

function render() {
  resultEl.textContent = current;
  resultEl.classList.toggle("compact", current.length > 7);
  expressionEl.textContent = expression || "\u00a0";
}

function reset(value = "0") {
  current = value;
  previous = operator = null;
  expression = percentLabel = "";
  phase = value === "Error" ? "error" : "entry";
}

function format(value) {
  if (!Number.isFinite(value)) return "Error";
  return String(Number(value.toPrecision(15)));
}

function enter(key) {
  if (phase === "result") reset();
  if (phase !== "entry") current = "0";
  phase = "entry";
  percentLabel = "";
  if (key === ".") {
    if (!current.includes(".")) current += ".";
  } else if (current === "0" || current === "-0") {
    current = current.replace("0", key);
  } else {
    current += key;
  }
}

function calculate(intermediate = false) {
  if (!operator || phase === "pending") return;
  const answer = format(operations[operator](previous, Number(current)));
  if (answer === "Error") return reset("Error");
  expression += " " + (percentLabel || current);
  if (!intermediate) calculations.add(expression, answer);
  current = answer;
  previous = operator = null;
  percentLabel = "";
  phase = "result";
}

function chooseOperator(key) {
  // A basic calculator evaluates each completed operation left to right.
  const chaining = operator && phase !== "pending";
  calculate(true);
  if (phase === "error") {
    phase = "invalidChain";
    return;
  }
  previous = Number(current);
  operator = key;
  let left = current;
  if (chaining) left = expression;
  if (phase === "pending") left = expression.slice(0, -2);
  if ((key === "×" || key === "÷") && / [−+] /.test(left)) left = "(" + left + ")";
  expression = left + " " + key;
  percentLabel = "";
  phase = "pending";
}

function percent() {
  if (phase === "pending" || phase === "percent") return;
  if (!operator) expression = "";
  const base = operator === "+" || operator === "−" ? previous : 1;
  percentLabel = current + "%";
  current = format(base * (Number(current) / 100));
  if (current === "Error") return reset("Error");
  phase = "percent";
}

function negate(value) {
  return value.startsWith("-") ? value.slice(1) : "-" + value;
}

function handleInput(key) {
  const numeric = /^[0-9.]$/.test(key);
  if (key === "clear") reset();
  else if (phase === "invalidChain") {
    // Ignore the remainder of an invalid chain until clear or equals.
    if (key === "calculate") phase = "error";
  } else if (phase === "error") {
    if (numeric) enter(key);
  } else if (numeric) enter(key);
  else if (Object.hasOwn(operations, key)) chooseOperator(key);
  else if (key === "calculate") calculate();
  else if (key === "percent") percent();
  else if (key === "toggle-sign") {
    if (phase === "pending") enter("0");
    if (!operator) expression = "";
    current = negate(current);
    if (percentLabel) percentLabel = negate(percentLabel);
  } else if (key === "backspace" && phase === "entry") {
    current = current.slice(0, -1);
    if (!current || current === "-") current = "0";
  }
  render();
}

function reuseResult(value) {
  if (!operator) reset();
  current = value;
  percentLabel = "";
  phase = operator ? "recalled" : "result";
  render();
}

document.querySelector(".keypad").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) handleInput(button.dataset.value ?? button.dataset.action);
});

const shortcuts = {
  "/": "÷", "*": "×", "-": "−", "+": "+", "%": "percent",
  Enter: "calculate", "=": "calculate", Escape: "clear", Backspace: "backspace",
};

document.addEventListener("keydown", (event) => {
  if (!historyPanel.hidden) return;
  if (event.key === "Enter" && event.target?.id === "history-toggle" && !operator) return;
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key;
  if (!/^[0-9.]$/.test(key) && !Object.hasOwn(shortcuts, key)) return;
  event.preventDefault();
  if (event.target?.id === "history-toggle") event.target.blur();
  handleInput(shortcuts[key] ?? key);
});

render();
