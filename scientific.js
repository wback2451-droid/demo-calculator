// Only calculator tokens are accepted. Powers associate from right to left.
const precedence = { "+": 1, "−": 1, "×": 2, "÷": 2, "^": 4 };
const postfix = ["!", "²", "³", "%"];

function factorial(x) {
  if (!Number.isInteger(x) || x < 0 || x > 170) return NaN;
  let product = 1;
  for (let n = 2; n <= x; n++) product *= n;
  return product;
}

function scientificFunctions(degrees) {
  const scale = degrees ? Math.PI / 180 : 1;
  const angle = x => degrees ? (x % 360) * scale : x;
  const sin = x => angle(x) % Math.PI === 0 ? 0 : Math.sin(angle(x));
  const cos = x => Math.abs(angle(x) % Math.PI) === Math.PI / 2 ? 0 : Math.cos(angle(x));
  return {
    sin, cos, tan: x => sin(x) / cos(x),
    asin: x => Math.asin(x) / scale, acos: x => Math.acos(x) / scale,
    atan: x => Math.atan(x) / scale,
    "√": Math.sqrt, "∛": Math.cbrt, log: Math.log10, ln: Math.log,
    "10ˣ": x => 10 ** x, "eˣ": Math.exp,
    "!": factorial, "²": x => x ** 2, "³": x => x ** 3, "%": x => x / 100,
  };
}

function evaluateScientific(tokens, degrees) {
  const functions = scientificFunctions(degrees);
  let index = 0;
  function check(value) {
    if (!Number.isFinite(value)) throw new RangeError("Invalid calculation");
    return value;
  }

  function parse(minimum) {
    const token = tokens[index++];
    let value;
    if (token === "−") value = -parse(3);
    else if (token === "π") value = Math.PI;
    else if (token === "e") value = Math.E;
    else if (token?.endsWith("(")) {
      const name = token.slice(0, -1);
      const inner = parse(1);
      if (tokens[index++] !== ")") throw new SyntaxError("Missing bracket");
      value = name ? functions[name](inner) : inner;
    } else value = Number(token);
    check(value);

    while (postfix.includes(tokens[index])) {
      value = check(functions[tokens[index++]](value));
    }
    while (precedence[tokens[index]] >= minimum) {
      const op = tokens[index++];
      const right = parse(precedence[op] + (op === "^" ? 0 : 1));
      if (op === "^") value = check(value ** right);
      else value = check(operations[op](value, right));
    }
    return value;
  }
  const result = parse(1);
  if (index !== tokens.length) throw new SyntaxError("Unexpected token");
  return result;
}

function completeBrackets(tokens) {
  const depth = tokens.reduce((n, t) => n + Number(t.endsWith("(")) - Number(t === ")"), 0);
  return tokens.concat(Array(Math.max(0, depth)).fill(")"));
}

function formula(tokens) {
  return tokens.map(t => Object.hasOwn(precedence, t) ? " " + t + " " : t).join("").trim();
}

function editFormula(tokens, key) {
  const last = tokens.at(-1);
  const pending = !last || last.endsWith("(") || Object.hasOwn(precedence, last);
  const number = last && Number.isFinite(Number(last));
  if (key === "backspace") {
    if (number && last.length > 1 && !last.includes("e") && last !== "-0") {
      tokens[tokens.length - 1] = last.slice(0, -1);
      if (tokens.at(-1) === "-") tokens.pop();
    } else tokens.pop();
  } else if (key === "toggle-sign") {
    if (number) tokens[tokens.length - 1] = negate(last);
    else if (pending) tokens.push("−");
    else {
      tokens.unshift("−", "(");
      tokens.push(")");
    }
  } else if (/^[0-9.]$/.test(key)) {
    if (number && !last.includes("e")) {
      if (key === "." && last.includes(".")) return;
      tokens[tokens.length - 1] = key !== "." && /^-?0$/.test(last) ? last.replace("0", key) : last + key;
    } else {
      if (!pending) tokens.push("×");
      tokens.push(key === "." ? "0." : key);
    }
  } else if (Object.hasOwn(precedence, key)) {
    if (!pending || key === "−") tokens.push(key);
    else if (Object.hasOwn(precedence, last)) tokens[tokens.length - 1] = key;
  } else if (postfix.includes(key)) {
    if (!pending) tokens.push(key);
  } else if (key === ")") {
    if (!pending && completeBrackets(tokens).length > tokens.length) tokens.push(key);
  } else if (key === "(" || key === "π" || key === "e") {
    if (!pending) tokens.push("×");
    tokens.push(key);
  } else if (Object.hasOwn(scientificFunctions(true), key)) {
    // Both sin(30) and entering 30 followed by sin are supported.
    if (pending) tokens.push(key + "(");
    else {
      let start = tokens.length - 1;
      while (postfix.includes(tokens[start])) start--;
      if (tokens[start] === ")") {
        let depth = 1;
        while (start > 0 && depth) {
          const t = tokens[--start];
          depth += Number(t === ")") - Number(t.endsWith("("));
        }
      }
      tokens.splice(start, 0, key + "(");
      tokens.push(")");
    }
  }
}
