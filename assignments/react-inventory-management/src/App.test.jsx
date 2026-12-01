import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App, { STORAGE_KEY } from "./App.jsx";

const product = {
  id: "P-100",
  name: "Sage Headphones",
  category: "Electronics",
  price: 25,
  quantity: 5,
};
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());
const fields = () => ({
  id: screen.getByLabelText("Product ID"),
  name: screen.getByLabelText("Product Name"),
  category: screen.getByLabelText("Category"),
  price: screen.getByLabelText("Price"),
  quantity: screen.getByLabelText("Quantity"),
});
async function add(user, value = product) {
  const f = fields();
  await user.type(f.id, value.id);
  await user.type(f.name, value.name);
  await user.selectOptions(f.category, value.category);
  await user.type(f.price, String(value.price));
  await user.type(f.quantity, String(value.quantity));
  await user.click(screen.getByRole("button", { name: "Add Product" }));
}

describe("Inventory Management", () => {
  it("adds, edits, and confirms product deletion", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    expect(screen.getByText("Sage Headphones")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(
      screen.getByRole("button", { name: "Update Product" }),
    ).toBeVisible();
    const name = screen.getByLabelText("Product Name");
    await user.clear(name);
    await user.type(name, "Sage Pro Headphones");
    await user.click(screen.getByRole("button", { name: "Update Product" }));
    expect(screen.getByText("Sage Pro Headphones")).toBeVisible();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByText("Sage Pro Headphones")).toBeVisible();
    window.confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.queryByText("Sage Pro Headphones")).not.toBeInTheDocument();
  });
  it("validates required title, nonnegative price, and whole nonnegative quantity", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Add Product" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a product ID and name",
    );
    const f = fields();
    await user.type(f.id, "bad");
    await user.type(f.name, "Bad");
    await user.type(f.price, "-1");
    await user.type(f.quantity, "1.5");
    await user.click(screen.getByRole("button", { name: "Add Product" }));
    expect(screen.getByRole("alert")).toBeVisible();
  });
  it("rejects duplicate IDs on add and update", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    await add(user, {
      id: "P-200",
      name: "Tea",
      category: "Food",
      price: 2,
      quantity: 2,
    });
    await user.click(screen.getAllByRole("button", { name: "Edit" })[1]);
    const id = screen.getByLabelText("Product ID");
    await user.clear(id);
    await user.type(id, "P-100");
    await user.click(screen.getByRole("button", { name: "Update Product" }));
    expect(screen.getByRole("alert")).toHaveTextContent("unique");
  });
  it("updates status through 0, 1, 4, and 5 while clamping at zero", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user, { ...product, quantity: 0 });
    const down = screen.getByRole("button", {
      name: "Decrease quantity for Sage Headphones",
    });
    expect(down).toBeDisabled();
    expect(screen.getByText("Out of Stock")).toBeVisible();
    const up = screen.getByRole("button", {
      name: "Increase quantity for Sage Headphones",
    });
    await user.click(up);
    expect(screen.getByText("Low Stock")).toBeVisible();
    await user.click(up);
    await user.click(up);
    await user.click(up);
    expect(screen.getByText("Low Stock")).toBeVisible();
    await user.click(up);
    expect(screen.getByText("Available")).toBeVisible();
  });
  it("filters by live name search and category", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    await add(user, {
      id: "P-200",
      name: "Wool Scarf",
      category: "Clothing",
      price: 14,
      quantity: 3,
    });
    await user.type(screen.getByLabelText("Search product name"), "wool");
    expect(screen.getByText("Wool Scarf")).toBeVisible();
    expect(screen.queryByText("Sage Headphones")).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText("Search product name"));
    await user.selectOptions(
      screen.getByLabelText("Filter category"),
      "Electronics",
    );
    expect(screen.getByText("Sage Headphones")).toBeVisible();
    expect(screen.queryByText("Wool Scarf")).not.toBeInTheDocument();
  });
  it("calculates global stats and restores inventory after refresh", async () => {
    const user = userEvent.setup();
    const view = render(<App />);
    await add(user, { ...product, price: 10, quantity: 5 });
    await add(user, {
      id: "P-200",
      name: "Tea",
      category: "Food",
      price: 2,
      quantity: 3,
    });
    expect(screen.getByText("2", { selector: "strong" })).toBeVisible();
    expect(screen.getByText("₹56.00")).toBeVisible();
    expect(screen.getByText("1", { selector: "strong" })).toBeVisible();
    expect(localStorage.getItem(STORAGE_KEY)).toContain("Sage Headphones");
    view.unmount();
    render(<App />);
    expect(screen.getByText("Sage Headphones")).toBeVisible();
    expect(screen.getByText("Tea")).toBeVisible();
  });
});

describe("inventory regression cases", () => {
  it("rejects duplicate IDs on creation without changing global totals", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    await add(user, { ...product, id: "p-100", name: "Duplicate" });
    expect(screen.getByRole("alert")).toHaveTextContent("unique");
    expect(screen.getByText("1", { selector: "strong" })).toBeVisible();
    expect(
      screen.queryByText("Duplicate", { selector: "td" }),
    ).not.toBeInTheDocument();
  });
  it("ignores malformed and duplicate persisted products", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        null,
        {},
        product,
        { ...product, id: "p-100" },
        { ...product, id: "P2", quantity: -1 },
      ]),
    );
    render(<App />);
    expect(screen.getByText("1", { selector: "strong" })).toBeVisible();
    expect(screen.getByText("Sage Headphones")).toBeVisible();
  });
  it("warns but retains session functionality if storage writes fail", async () => {
    vi.spyOn(Object.getPrototypeOf(localStorage), "setItem").mockImplementation(
      () => {
        throw new Error("blocked");
      },
    );
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Browser storage is unavailable",
    );
    expect(screen.getByText("Sage Headphones")).toBeVisible();
  });
});
