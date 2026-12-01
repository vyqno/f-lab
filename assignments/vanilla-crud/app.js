(function () {
  "use strict";
  const configs = {
    student: {
      storage: "vanillaCrud.students",
      entity: "Student",
      plural: "Students",
      fields: ["id", "name", "email", "course", "marks"],
      numberFields: ["marks"],
      status: (r) =>
        Number(r.marks) >= 50 ? ["Pass", "pass"] : ["Fail", "fail"],
      value: (r) => "",
      validate(r) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email))
          return "Enter a valid email address.";
        if (
          !Number.isFinite(+r.marks) ||
          r.marks === "" ||
          +r.marks < 0 ||
          +r.marks > 100
        )
          return "Marks must be a number from 0 to 100.";
        return "";
      },
      stats(records) {
        const total = records.length,
          avg = total
            ? (records.reduce((s, r) => s + +r.marks, 0) / total).toFixed(1)
            : "0.0";
        const top = total
          ? records.reduce((a, b) => (+a.marks >= +b.marks ? a : b)).name
          : "—";
        return [total, avg, top];
      },
    },
    inventory: {
      storage: "vanillaCrud.inventory",
      entity: "Product",
      plural: "Products",
      fields: ["id", "name", "category", "price", "quantity"],
      numberFields: ["price", "quantity"],
      status: (r) => {
        const q = +r.quantity;
        return q === 0
          ? ["Out of Stock", "out"]
          : q < 5
            ? ["Low Stock", "low"]
            : ["Available", "available"];
      },
      value: (r) => (+r.price * +r.quantity).toFixed(2),
      validate(r) {
        if (!["Electronics", "Clothing", "Food", "Other"].includes(r.category))
          return "Choose a valid category.";
        if (!Number.isFinite(+r.price) || r.price === "" || +r.price < 0)
          return "Price must be zero or greater.";
        if (
          !Number.isSafeInteger(+r.quantity) ||
          r.quantity === "" ||
          +r.quantity < 0
        )
          return "Quantity must be a non-negative whole number.";
        if (!Number.isFinite(+r.price * +r.quantity))
          return "Inventory value is too large.";
        return "";
      },
      stats(records) {
        const total = records.length,
          value = records
            .reduce((s, r) => s + +r.price * +r.quantity, 0)
            .toFixed(2),
          low = records.filter(
            (r) => +r.quantity >= 1 && +r.quantity <= 4,
          ).length;
        return [total, value, low];
      },
    },
  };
  const kind = document.body.dataset.app;
  if (!configs[kind]) return;
  const cfg = configs[kind],
    $ = (id) => document.getElementById(id);
  const form = $("record-form"),
    message = $("form-message"),
    submit = $("submit-button"),
    search = $("search"),
    filter = $("filter"),
    tbody = $("records-body");
  let editingId = null;
  const storageNotice = document.createElement("p");
  storageNotice.setAttribute("role", "status");
  message.after(storageNotice);
  let records = load();
  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(cfg.storage) || "[]");
      if (!Array.isArray(parsed)) return [];
      const ids = new Set();
      return parsed.filter((r) => {
        if (
          !r ||
          !cfg.fields.every(
            (f) =>
              (typeof r[f] === "string" || typeof r[f] === "number") &&
              String(r[f]).trim() !== "",
          )
        )
          return false;
        const normalized = Object.fromEntries(
          cfg.fields.map((f) => [f, String(r[f]).trim()]),
        );
        if (cfg.validate(normalized)) return false;
        const id = normalized.id.toLowerCase();
        if (ids.has(id)) return false;
        ids.add(id);
        Object.assign(r, normalized);
        return true;
      });
    } catch (_) {
      return [];
    }
  }
  function save() {
    try {
      localStorage.setItem(cfg.storage, JSON.stringify(records));
      storageNotice.textContent = "";
    } catch (_) {
      storageNotice.textContent =
        "Browser storage is unavailable. Records work this session but may not survive refresh.";
    }
  }
  function clean(value) {
    return String(value).trim();
  }
  function getForm() {
    const r = {};
    cfg.fields.forEach((f) => (r[f] = clean(form.elements[f].value)));
    return r;
  }
  function validate(r) {
    if (cfg.fields.some((f) => r[f] === ""))
      return "Please complete every field.";
    const duplicate = records.some(
      (x) => x.id.toLowerCase() === r.id.toLowerCase() && x.id !== editingId,
    );
    if (duplicate) return `${cfg.entity} ID must be unique.`;
    return cfg.validate(r);
  }
  function show(text, ok) {
    message.textContent = text;
    message.className = "form-message" + (ok ? " success" : "");
  }
  function reset() {
    form.reset();
    editingId = null;
    submit.textContent = `Add ${cfg.entity}`;
    show("");
  }
  function cell(row, text, className) {
    const td = document.createElement("td");
    if (className) td.className = className;
    td.textContent = text;
    row.append(td);
  }
  function render() {
    const query = search.value.trim().toLowerCase(),
      selected = filter.value;
    const visible = records.filter((r) => {
      const status = cfg.status(r)[0];
      const matches =
        kind === "student"
          ? r.name.toLowerCase().includes(query) ||
            r.course.toLowerCase().includes(query)
          : r.name.toLowerCase().includes(query);
      const filterMatch =
        kind === "student"
          ? selected === "all" ||
            (selected === "passed" && status === "Pass") ||
            (selected === "failed" && status === "Fail")
          : selected === "all" || r.category === selected;
      return matches && filterMatch;
    });
    tbody.replaceChildren();
    if (!visible.length) {
      const tr = document.createElement("tr"),
        td = document.createElement("td");
      td.colSpan = kind === "student" ? 7 : 8;
      td.className = "empty";
      td.textContent = "No records match your selection.";
      tr.append(td);
      tbody.append(tr);
    }
    visible.forEach((r) => {
      const tr = document.createElement("tr");
      cell(tr, r.id);
      cell(tr, r.name);
      if (kind === "student") {
        cell(tr, r.email);
        cell(tr, r.course);
        cell(tr, r.marks);
      } else {
        cell(tr, r.category);
        cell(tr, Number(r.price).toFixed(2));
        cell(tr, r.quantity);
      }
      const [status, klass] = cfg.status(r);
      const statusTd = document.createElement("td"),
        badge = document.createElement("span");
      badge.className = `badge ${klass}`;
      badge.textContent = status;
      statusTd.append(badge);
      tr.append(statusTd);
      if (kind === "inventory") cell(tr, cfg.value(r));
      const actions = document.createElement("td");
      actions.className = "actions";
      if (kind === "inventory") {
        const minus = document.createElement("button");
        minus.type = "button";
        minus.className = "compact secondary";
        minus.textContent = "−";
        minus.setAttribute("aria-label", `Decrease ${r.name} quantity`);
        minus.addEventListener("click", () => adjust(r.id, -1));
        actions.append(minus);
        const plus = document.createElement("button");
        plus.type = "button";
        plus.className = "compact secondary";
        plus.textContent = "+";
        plus.setAttribute("aria-label", `Increase ${r.name} quantity`);
        plus.addEventListener("click", () => adjust(r.id, 1));
        actions.append(plus);
      }
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "compact secondary";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => editRecord(r.id));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "compact danger";
      del.textContent = "Delete";
      del.addEventListener("click", () => remove(r.id));
      actions.append(edit, del);
      tr.append(actions);
      tbody.append(tr);
    });
    const values = cfg.stats(records);
    ["stat-one", "stat-two", "stat-three"].forEach(
      (id, i) =>
        ($(id).textContent =
          kind === "inventory" && i === 1 ? `₹${values[i]}` : values[i]),
    );
  }
  function editRecord(id) {
    const r = records.find((x) => x.id === id);
    if (!r) return;
    cfg.fields.forEach((f) => (form.elements[f].value = r[f]));
    editingId = id;
    submit.textContent = `Update ${cfg.entity}`;
    show(`Editing ${r.name}.`);
    form.elements.id.focus();
  }
  function remove(id) {
    const r = records.find((x) => x.id === id);
    if (r && confirm(`Delete ${r.name}?`)) {
      records = records.filter((x) => x.id !== id);
      save();
      if (editingId === id) reset();
      render();
    }
  }
  function adjust(id, amount) {
    const r = records.find((x) => x.id === id);
    if (!r) return;
    const next = Math.max(0, +r.quantity + amount);
    if (!Number.isSafeInteger(next) || !Number.isFinite(+r.price * next))
      return;
    r.quantity = String(next);
    save();
    render();
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const r = getForm(),
      error = validate(r);
    if (error) return show(error);
    if (editingId) records = records.map((x) => (x.id === editingId ? r : x));
    else records.push(r);
    save();
    reset();
    render();
  });
  $("cancel-edit").addEventListener("click", reset);
  search.addEventListener("input", render);
  filter.addEventListener("change", render);
  render();
})();
