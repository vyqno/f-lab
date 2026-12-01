const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const root = path.join(__dirname, "..");
function app(file, stored) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, file), "utf8"), {
    runScripts: "outside-only",
    url: "https://coursework.test/",
  });
  if (stored)
    for (const [key, value] of Object.entries(stored))
      dom.window.localStorage.setItem(key, value);
  dom.window.confirm = () => true;
  dom.window.eval(fs.readFileSync(path.join(root, "app.js"), "utf8"));
  return dom;
}
function submit(dom, values) {
  const { document, Event } = dom.window;
  const form = document.querySelector("form");
  for (const [name, value] of Object.entries(values))
    form.elements[name].value = value;
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}
function click(dom, text) {
  [...dom.window.document.querySelectorAll("button")]
    .find((b) => b.textContent === text)
    .click();
}

test("student UI validates, CRUDs, filters, calculates and restores storage", () => {
  const dom = app("student-management.html"),
    d = dom.window.document;
  submit(dom, {
    id: "S1",
    name: "<b>Asha</b>",
    email: "bad",
    course: "BCA",
    marks: "60",
  });
  assert.match(d.querySelector("#form-message").textContent, /valid email/);
  submit(dom, {
    id: "S1",
    name: "<b>Asha</b>",
    email: "asha@example.com",
    course: "BCA",
    marks: "90",
  });
  submit(dom, {
    id: "S2",
    name: "Bina",
    email: "bina@example.com",
    course: "BSc",
    marks: "40",
  });
  assert.equal(d.querySelectorAll("#records-body tr").length, 2);
  assert.equal(d.querySelector("#stat-one").textContent, "2");
  assert.equal(d.querySelector("#stat-two").textContent, "65.0");
  assert.equal(d.querySelector("#stat-three").textContent, "<b>Asha</b>");
  assert.equal(
    d.querySelector("td:nth-child(2)").innerHTML,
    "&lt;b&gt;Asha&lt;/b&gt;",
  );
  d.querySelector("#filter").value = "failed";
  d.querySelector("#filter").dispatchEvent(new dom.window.Event("change"));
  assert.match(d.querySelector("#records-body").textContent, /Bina/);
  assert.doesNotMatch(d.querySelector("#records-body").textContent, /Asha/);
  d.querySelector("#filter").value = "all";
  d.querySelector("#filter").dispatchEvent(new dom.window.Event("change"));
  click(dom, "Edit");
  assert.equal(d.querySelector("#submit-button").textContent, "Update Student");
  d.querySelector("form").elements.marks.value = "95";
  d.querySelector("form").dispatchEvent(
    new dom.window.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.equal(d.querySelector("#stat-three").textContent, "<b>Asha</b>");
  click(dom, "Delete");
  assert.equal(d.querySelector("#stat-one").textContent, "1");
  const saved = dom.window.localStorage.getItem("vanillaCrud.students");
  const restored = app("student-management.html", {
    "vanillaCrud.students": saved,
  });
  assert.equal(
    restored.window.document.querySelector("#stat-one").textContent,
    "1",
  );
  const corrupt = app("student-management.html", {
    "vanillaCrud.students": "not json",
  });
  assert.equal(
    corrupt.window.document.querySelector("#stat-one").textContent,
    "0",
  );
});

test("inventory UI enforces numeric rules, thresholds, controls, filtering and persistence", () => {
  const dom = app("inventory-management.html"),
    d = dom.window.document;
  submit(dom, {
    id: "P1",
    name: "Phone",
    category: "Electronics",
    price: "",
    quantity: "0",
  });
  assert.match(
    d.querySelector("#form-message").textContent,
    /complete every field/,
  );
  submit(dom, {
    id: "P1",
    name: "Phone",
    category: "Electronics",
    price: "10",
    quantity: "0",
  });
  submit(dom, {
    id: "P2",
    name: "Shirt",
    category: "Clothing",
    price: "5",
    quantity: "3",
  });
  submit(dom, {
    id: "P3",
    name: "Rice",
    category: "Food",
    price: "2",
    quantity: "5",
  });
  assert.match(d.querySelector("#records-body").textContent, /Out of Stock/);
  assert.match(d.querySelector("#records-body").textContent, /Low Stock/);
  assert.match(d.querySelector("#records-body").textContent, /Available/);
  assert.equal(d.querySelector("#stat-one").textContent, "3");
  assert.equal(d.querySelector("#stat-two").textContent, "₹25.00");
  assert.equal(d.querySelector("#stat-three").textContent, "1");
  const phoneRow = [...d.querySelectorAll("#records-body tr")].find((r) =>
    r.textContent.includes("Phone"),
  );
  phoneRow.querySelector('button[aria-label^="Decrease"]').click();
  assert.equal(phoneRow.children[4].textContent, "0");
  const refreshedPhone = [...d.querySelectorAll("#records-body tr")].find((r) =>
    r.textContent.includes("Phone"),
  );
  refreshedPhone.querySelector('button[aria-label^="Increase"]').click();
  assert.match(d.querySelector("#records-body").textContent, /Low Stock/);
  d.querySelector("#filter").value = "Clothing";
  d.querySelector("#filter").dispatchEvent(new dom.window.Event("change"));
  assert.match(d.querySelector("#records-body").textContent, /Shirt/);
  assert.doesNotMatch(d.querySelector("#records-body").textContent, /Rice/);
  d.querySelector("#filter").value = "all";
  d.querySelector("#filter").dispatchEvent(new dom.window.Event("change"));
  d.querySelector("#search").value = "rice";
  d.querySelector("#search").dispatchEvent(new dom.window.Event("input"));
  assert.match(d.querySelector("#records-body").textContent, /Rice/);
  d.querySelector("#search").value = "";
  d.querySelector("#search").dispatchEvent(new dom.window.Event("input"));
  const riceRow = [...d.querySelectorAll("#records-body tr")].find((r) =>
    r.textContent.includes("Rice"),
  );
  riceRow.querySelectorAll("button")[2].click();
  assert.equal(d.querySelector("#submit-button").textContent, "Update Product");
  d.querySelector("form").elements.price.value = "3";
  d.querySelector("form").dispatchEvent(
    new dom.window.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.match(d.querySelector("#records-body").textContent, /3.00/);
  const shirtRow = [...d.querySelectorAll("#records-body tr")].find((r) =>
    r.textContent.includes("Shirt"),
  );
  shirtRow.querySelectorAll("button")[3].click();
  assert.equal(d.querySelector("#stat-one").textContent, "2");
  const saved = dom.window.localStorage.getItem("vanillaCrud.inventory");
  const restored = app("inventory-management.html", {
    "vanillaCrud.inventory": saved,
  });
  assert.equal(
    restored.window.document.querySelector("#stat-one").textContent,
    "2",
  );
});

test("student boundaries, uniqueness on edit, name/course search, and deletion cancellation", () => {
  const dom = app("student-management.html"),
    d = dom.window.document;
  submit(dom, {
    id: "S1",
    name: "Asha",
    email: "a@example.com",
    course: "BCA",
    marks: "49",
  });
  submit(dom, {
    id: "S2",
    name: "Bina",
    email: "b@example.com",
    course: "BSc",
    marks: "50",
  });
  assert.match(d.querySelectorAll("#records-body tr")[0].textContent, /Fail/);
  assert.match(d.querySelectorAll("#records-body tr")[1].textContent, /Pass/);
  submit(dom, {
    id: "s1",
    name: "Clash",
    email: "c@example.com",
    course: "BCA",
    marks: "100",
  });
  assert.match(d.querySelector("#form-message").textContent, /unique/);
  assert.equal(d.querySelector("#stat-one").textContent, "2");
  click(dom, "Edit");
  submit(dom, { id: "s2" });
  assert.match(d.querySelector("#form-message").textContent, /unique/);
  d.querySelector("#cancel-edit").click();
  d.querySelector("#search").value = "bsc";
  d.querySelector("#search").dispatchEvent(new dom.window.Event("input"));
  assert.match(d.querySelector("#records-body").textContent, /Bina/);
  assert.doesNotMatch(d.querySelector("#records-body").textContent, /Asha/);
  dom.window.confirm = () => false;
  click(dom, "Delete");
  assert.equal(d.querySelector("#stat-one").textContent, "2");
});

test("numeric validation rejects out-of-range student marks and fractional inventory quantities", () => {
  const student = app("student-management.html"),
    d = student.window.document;
  for (const marks of ["-1", "101", ""]) {
    submit(student, {
      id: "S1",
      name: "Asha",
      email: "a@example.com",
      course: "BCA",
      marks,
    });
    assert.equal(d.querySelector("#stat-one").textContent, "0");
  }
  const inventory = app("inventory-management.html"),
    p = inventory.window.document;
  for (const values of [
    { price: "-1", quantity: "1" },
    { price: "1", quantity: "-1" },
    { price: "1", quantity: "1.5" },
  ]) {
    submit(inventory, {
      id: "P1",
      name: "Phone",
      category: "Electronics",
      ...values,
    });
    assert.equal(p.querySelector("#stat-one").textContent, "0");
  }
});

test("inventory unique editable IDs and quantity 4-to-5 threshold preserve correct totals", () => {
  const dom = app("inventory-management.html"),
    d = dom.window.document;
  submit(dom, {
    id: "P1",
    name: "Phone",
    category: "Electronics",
    price: "10",
    quantity: "4",
  });
  submit(dom, {
    id: "P2",
    name: "Rice",
    category: "Food",
    price: "2",
    quantity: "0",
  });
  const phone = () =>
    [...d.querySelectorAll("#records-body tr")].find((r) =>
      r.textContent.includes("Phone"),
    );
  phone().querySelector('button[aria-label^="Increase"]').click();
  assert.match(phone().textContent, /Available/);
  assert.equal(d.querySelector("#stat-three").textContent, "0");
  phone().querySelectorAll("button")[2].click();
  submit(dom, { id: "p2" });
  assert.match(d.querySelector("#form-message").textContent, /unique/);
  assert.equal(d.querySelector("#stat-one").textContent, "2");
  dom.window.confirm = () => false;
  click(dom, "Delete");
  assert.equal(d.querySelector("#stat-one").textContent, "2");
});

test("malformed saved record shapes are ignored safely in both labs", () => {
  for (const [file, key] of [
    ["student-management.html", "vanillaCrud.students"],
    ["inventory-management.html", "vanillaCrud.inventory"],
  ]) {
    const dom = app(file, { [key]: JSON.stringify([null, {}, "wrong"]) });
    assert.equal(
      dom.window.document.querySelector("#stat-one").textContent,
      "0",
    );
  }
});
