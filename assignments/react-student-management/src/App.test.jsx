import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";
import { STORAGE_KEY } from "./storage.js";

const fillStudent = async (user, values = {}) => {
  const data = {
    id: "S-101",
    name: "Asha Rao",
    email: "asha@example.com",
    course: "React",
    marks: "76",
    ...values,
  };
  for (const [label, value] of Object.entries({
    "Student ID": data.id,
    "Student name": data.name,
    Email: data.email,
    Course: data.course,
    Marks: data.marks,
  }))
    await user.type(screen.getByLabelText(label), value);
  await user.click(screen.getByRole("button", { name: "Add Student" }));
};
const add = async (user, value) => {
  await fillStudent(user, value);
};
describe("student management lab", () => {
  beforeEach(() => vi.restoreAllMocks());
  it("creates a student and displays all table columns", async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillStudent(user);
    expect(screen.getByRole("cell", { name: "Asha Rao" })).toBeVisible();
    expect(screen.getByText("Pass")).toBeVisible();
    expect(
      screen.getByText("Total students").nextElementSibling,
    ).toHaveTextContent("1");
  });
  it("validates blank fields, email and mark range", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Add Student" }));
    expect(await screen.findAllByRole("alert")).toHaveLength(5);
    await user.type(screen.getByLabelText("Student ID"), "S1");
    await user.type(screen.getByLabelText("Student name"), "A");
    await user.type(screen.getByLabelText("Email"), "bad");
    await user.type(screen.getByLabelText("Course"), "JS");
    await user.type(screen.getByLabelText("Marks"), "101");
    await user.click(screen.getByRole("button", { name: "Add Student" }));
    expect(screen.getByText("Enter a valid email address.")).toBeVisible();
    expect(screen.getByText("Marks must be from 0 to 100.")).toBeVisible();
  });
  it("prevents duplicate student IDs", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    await fillStudent(user, { name: "Mira", email: "mira@example.com" });
    expect(screen.getByText("Student ID must be unique.")).toBeVisible();
  });
  it("edits including an ID and changes Add Student to Update Student", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user);
    await user.click(screen.getByRole("button", { name: /Edit Asha Rao/ }));
    expect(
      screen.getByRole("button", { name: "Update Student" }),
    ).toBeVisible();
    await user.clear(screen.getByLabelText("Student ID"));
    await user.type(screen.getByLabelText("Student ID"), "S-202");
    await user.clear(screen.getByLabelText("Marks"));
    await user.type(screen.getByLabelText("Marks"), "88");
    await user.click(screen.getByRole("button", { name: "Update Student" }));
    expect(screen.getByText("S-202")).toBeVisible();
    expect(screen.getByText("88")).toBeVisible();
  });
  it("keeps student when delete is cancelled and removes on confirmation", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    render(<App />);
    await add(user);
    await user.click(screen.getByRole("button", { name: /Delete Asha Rao/ }));
    expect(screen.getByRole("cell", { name: "Asha Rao" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Delete Asha Rao/ }));
    expect(
      screen.queryByRole("cell", { name: "Asha Rao" }),
    ).not.toBeInTheDocument();
  });
  it("uses 50 as pass boundary and filters by name, course and result", async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user, {
      id: "F49",
      name: "Failing Noor",
      email: "noor@example.com",
      course: "Design",
      marks: "49",
    });
    await add(user, {
      id: "P50",
      name: "Passing Li",
      email: "li@example.com",
      course: "React",
      marks: "50",
    });
    expect(screen.getByText("Fail")).toBeVisible();
    expect(screen.getByText("Pass")).toBeVisible();
    const search = screen.getByLabelText("Search by name or course");
    await user.type(search, "design");
    expect(screen.getByRole("cell", { name: "Failing Noor" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "Passing Li" }),
    ).not.toBeInTheDocument();
    await user.clear(search);
    await user.click(screen.getByLabelText("Passed"));
    expect(screen.getByRole("cell", { name: "Passing Li" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "Failing Noor" }),
    ).not.toBeInTheDocument();
  });
  it("calculates stats and restores stored records after remount", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: "1", name: "Arun", email: "a@x.com", course: "JS", marks: 80 },
        { id: "2", name: "Bea", email: "b@x.com", course: "CSS", marks: 60 },
      ]),
    );
    const view = render(<App />);
    expect(
      screen.getByText("Average marks").nextElementSibling,
    ).toHaveTextContent("70.0");
    expect(
      screen.getByText("Top student").nextElementSibling,
    ).toHaveTextContent("Arun · 80");
    view.unmount();
    render(<App />);
    expect(screen.getByRole("cell", { name: "Arun" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "Bea" })).toBeVisible();
  });
});

describe("student regression cases", () => {
  beforeEach(() => vi.restoreAllMocks());
  it("rejects an edited ID that belongs to another student", async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillStudent(user, { id: "S1" });
    await fillStudent(user, {
      id: "S2",
      name: "Mira",
      email: "mira@example.com",
    });
    await user.click(screen.getByRole("button", { name: /Edit Mira/ }));
    await user.clear(screen.getByLabelText("Student ID"));
    await user.type(screen.getByLabelText("Student ID"), "s1");
    await user.click(screen.getByRole("button", { name: "Update Student" }));
    expect(screen.getByText("Student ID must be unique.")).toBeVisible();
    expect(screen.getByRole("cell", { name: "S2" })).toBeVisible();
  });
  it("ignores malformed and duplicate saved records without crashing", () => {
    const valid = {
      id: "S1",
      name: "Asha",
      email: "asha@example.com",
      course: "BCA",
      marks: 50,
    };
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        null,
        {},
        valid,
        { ...valid, id: "s1" },
        { ...valid, id: "bad", marks: 101 },
      ]),
    );
    render(<App />);
    expect(
      screen.getByText("Total students").nextElementSibling,
    ).toHaveTextContent("1");
  });
  it("warns but remains usable when storage is unavailable", async () => {
    vi.spyOn(localStorage, "setItem").mockImplementation(
      () => {
        throw new Error("blocked");
      },
    );
    const user = userEvent.setup();
    render(<App />);
    await fillStudent(user);
    expect(screen.getByRole("cell", { name: "Asha Rao" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Browser storage is unavailable",
    );
  });
});
