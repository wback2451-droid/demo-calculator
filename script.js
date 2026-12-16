const expressionEl = document.querySelector("#expression");
const resultEl = document.querySelector("#result");

let current = "0";
let previous = null;
let operator = null;
let waitingForOperand = false;
let expression = "";

const symbols = { "+": "+", "−": "−", "×": "×", "÷": "÷" };

function render() {
  resultEl.textContent = current;
  expressionEl.textContent = expression || "\u00a0";
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "Error";
  const rounded = Math.round((value + Number.EPSILON) * 1e10) / 1e10;
  return String(rounded);
}

function inputDigit(digit) {
  if (current === "Error" || waitingForOperand) {
    current = digit;
    waitingForOperand = false;
  } else {
    current = current === "0" ? digit : current + digit;
  }
  render();
}

function inputDecimal() {
  if (current === "Error" || waitingForOperand) {
    current = "0.";
    waitingForOperand = false;
  } else if (!current.includes(".")) {
    current += ".";
  }
  render();
}

function chooseOperator(nextOperator) {
  if (current === "Error") return clear();
  const value = Number(current);
  if (operator && !waitingForOperand) calculate(false);
  previous = operator && !waitingForOperand ? Number(current) : value;
  operator = nextOperator;
  expression = `${formatNumber(previous)} ${symbols[nextOperator]}`;
  waitingForOperand = true;
  render();
}

function calculate(showExpression = true) {
  if (operator === null || previous === null) return;
  const next = Number(current);
  let answer;
  if (operator === "+") answer = previous + next;
  if (operator === "−") answer = previous - next;
  if (operator === "×") answer = previous * next;
  if (operator === "÷") answer = next === 0 ? NaN : previous / next;
  if (showExpression) expression = `${formatNumber(previous)} ${symbols[operator]} ${formatNumber(next)} =`;
  current = formatNumber(answer);
  previous = null;
  operator = null;
  waitingForOperand = true;
  render();
}

function clear() {
  current = "0";
  previous = null;
  operator = null;
  waitingForOperand = false;
  expression = "";
  render();
}

function toggleSign() {
  if (current !== "0" && current !== "Error") current = current.startsWith("-") ? current.slice(1) : `-${current}`;
  render();
}

function percent() {
  if (current !== "Error") current = formatNumber(Number(current) / 100);
  render();
}

function backspace() {
  if (waitingForOperand || current === "Error") return;
  current = current.length > 1 ? current.slice(0, -1) : "0";
  if (current === "-") current = "0";
  render();
}

function handleInput(value) {
  if (/^\d$/.test(value)) inputDigit(value);
  else if (value === ".") inputDecimal();
  else if (Object.hasOwn(symbols, value)) chooseOperator(value);
}

document.querySelector(".keypad").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.value) return handleInput(button.dataset.value);
  const action = button.dataset.action;
  if (action === "clear") clear();
  if (action === "toggle-sign") toggleSign();
  if (action === "percent") percent();
  if (action === "backspace") backspace();
  if (action === "calculate") calculate();
});

document.addEventListener("keydown", (event) => {
  const keyMap = { "/": "÷", "*": "×", "-": "−", "+": "+" };
  if (/^\d$/.test(event.key) || event.key === ".") handleInput(event.key);
  else if (keyMap[event.key]) handleInput(keyMap[event.key]);
  else if (event.key === "Enter" || event.key === "=") calculate();
  else if (event.key === "Escape") clear();
  else if (event.key === "Backspace") backspace();
  else if (event.key === "%") percent();
});

render();
