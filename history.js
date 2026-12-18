function createHistory() {
  const key = "demo-calculator.history.v1";
  const panel = document.querySelector("#history-panel");
  const toggle = document.querySelector("#history-toggle");
  const close = document.querySelector("#close-history");
  const erase = document.querySelector("#erase");
  const list = document.querySelector("#entries");
  const keypad = document.querySelector(".keypad");
  let items = [];
  let temporary = false;

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      items = Array.isArray(data) ? data.filter(item =>
        typeof item?.expression === "string" && typeof item.result === "string" &&
        item.result.trim() && Number.isFinite(Number(item.result))
      ).slice(0, 50) : [];
    } catch {
      items = [];
    }
  }
  read();

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      temporary = false;
    } catch {
      temporary = true;
    }
  }

  function show(open) {
    panel.hidden = !open;
    keypad.inert = open;
    document.querySelector(".science").inert = open;
    document.querySelector(".modes").inert = open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      draw();
      list.scrollTop = 0;
      close.focus();
    } else {
      toggle.focus();
    }
  }

  function draw() {
    list.replaceChildren();
    erase.disabled = !items.length;
    const hint = items.length ? "Tap a result to use it" : "No calculations yet";
    document.querySelector("#hint").textContent = temporary ? hint + " · Session only" : hint;
    items.forEach(({ expression, result }, index) => {
      const row = document.createElement("div");
      row.className = "entry";
      const reuse = document.createElement("button");
      reuse.className = "reuse";
      const label = document.createElement("span");
      label.textContent = expression;
      const value = document.createElement("strong");
      value.textContent = result;
      reuse.append(label, value);
      reuse.onclick = () => {
        reuseResult(result);
        show(false);
      };
      const remove = document.createElement("button");
      remove.className = "remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Delete " + expression);
      remove.onclick = () => {
        items.splice(index, 1);
        save();
        draw();
        const buttons = list.querySelectorAll(".remove");
        (buttons[index] || buttons[index - 1] || close).focus();
      };
      row.append(reuse, remove);
      list.append(row);
    });
  }

  toggle.onclick = () => show(panel.hidden);
  close.onclick = () => show(false);
  erase.onclick = () => {
    if (!confirm("Delete all calculation history?")) return;
    items = [];
    save();
    draw();
    close.focus();
  };
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    read();
    if (!panel.hidden) draw();
  });
  window.addEventListener("keydown", event => {
    if (!panel.hidden && event.key === "Escape") show(false);
  });
  const header = panel.querySelector("header");
  let startY;
  header.onpointerdown = event => {
    if (event.target.closest("button")) return;
    header.setPointerCapture(event.pointerId);
    startY = event.clientY;
  };
  header.onpointerup = event => {
    if (event.clientY - startY > 45) show(false);
    startY = undefined;
  };
  header.onpointercancel = () => { startY = undefined; };

  return {
    add(expression, result) {
      items.unshift({ expression, result });
      items.length = Math.min(items.length, 50);
      save();
    },
  };
}
