import React, { useEffect, useMemo, useState } from "react";
import { readStudents, writeStudents } from "./storage.js";

const emptyStudent = { id: "", name: "", email: "", course: "", marks: "" };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const statusFor = (marks) => (Number(marks) >= 50 ? "Pass" : "Fail");

function validate(student, students, editingId) {
  const errors = {};
  if (!student.id.trim()) errors.id = "Student ID is required.";
  else if (
    students.some(
      (s) =>
        s.id.toLowerCase() === student.id.trim().toLowerCase() &&
        s.id !== editingId,
    )
  )
    errors.id = "Student ID must be unique.";
  if (!student.name.trim()) errors.name = "Student name is required.";
  if (!student.email.trim()) errors.email = "Email is required.";
  else if (!emailPattern.test(student.email.trim()))
    errors.email = "Enter a valid email address.";
  if (!student.course.trim()) errors.course = "Course is required.";
  const marks = Number(student.marks);
  if (student.marks === "") errors.marks = "Marks are required.";
  else if (!Number.isFinite(marks) || marks < 0 || marks > 100)
    errors.marks = "Marks must be from 0 to 100.";
  return errors;
}

function StudentForm({
  students,
  editingId,
  initialStudent,
  onSave,
  onCancel,
}) {
  const [student, setStudent] = useState(initialStudent);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    setStudent(initialStudent);
    setErrors({});
  }, [initialStudent]);
  const update = (key, value) =>
    setStudent((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = validate(student, students, editingId);
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length)
      onSave({
        ...student,
        id: student.id.trim(),
        name: student.name.trim(),
        email: student.email.trim(),
        course: student.course.trim(),
        marks: Number(student.marks),
      });
  };
  const fields = [
    ["id", "Student ID", "text"],
    ["name", "Student name", "text"],
    ["email", "Email", "email"],
    ["course", "Course", "text"],
    ["marks", "Marks", "number"],
  ];
  return (
    <section className="panel" aria-labelledby="form-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">RECORDS</p>
          <h2 id="form-heading">
            {editingId ? "Edit student" : "Add a student"}
          </h2>
        </div>
        <p>All fields are required.</p>
      </div>
      <form noValidate onSubmit={submit}>
        <div className="form-grid">
          {fields.map(([key, label, type]) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{label}</label>
              <input
                id={key}
                name={key}
                type={type}
                required
                value={student[key]}
                onChange={(e) => update(key, e.target.value)}
                min={key === "marks" ? "0" : undefined}
                max={key === "marks" ? "100" : undefined}
                aria-invalid={Boolean(errors[key])}
                aria-describedby={errors[key] ? `${key}-error` : undefined}
              />
              {key === "marks" && <small>0–100. Pass mark: 50.</small>}
              {errors[key] && (
                <p className="error" id={`${key}-error`} role="alert">
                  {errors[key]}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="form-actions">
          <button className="primary" type="submit">
            {editingId ? "Update Student" : "Add Student"}
          </button>
          {editingId && (
            <button type="button" onClick={onCancel}>
              Cancel edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function Stats({ students }) {
  const stats = useMemo(() => {
    const total = students.length;
    const average = total
      ? students.reduce((sum, s) => sum + Number(s.marks), 0) / total
      : 0;
    const top = total
      ? students.reduce((best, s) =>
          Number(s.marks) > Number(best.marks) ? s : best,
        )
      : null;
    return { total, average, top };
  }, [students]);
  return (
    <section className="stats" aria-label="Student statistics">
      <article>
        <span>Total students</span>
        <strong>{stats.total}</strong>
      </article>
      <article>
        <span>Average marks</span>
        <strong>{stats.total ? stats.average.toFixed(1) : "—"}</strong>
      </article>
      <article>
        <span>Top student</span>
        <strong>
          {stats.top ? `${stats.top.name} · ${stats.top.marks}` : "—"}
        </strong>
      </article>
    </section>
  );
}

function StudentTable({ students, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Student records</caption>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Course</th>
            <th>Marks</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.length ? (
            students.map((student) => (
              <tr key={student.id}>
                <td>{student.id}</td>
                <td>{student.name}</td>
                <td>{student.email}</td>
                <td>{student.course}</td>
                <td>{student.marks}</td>
                <td>
                  <span
                    className={`status ${statusFor(student.marks).toLowerCase()}`}
                  >
                    {statusFor(student.marks)}
                  </span>
                </td>
                <td className="row-actions">
                  <button type="button" onClick={() => onEdit(student)}>
                    Edit <span className="sr-only">{student.name}</span>
                  </button>
                  <button
                    type="button"
                    className="delete"
                    onClick={() => onDelete(student)}
                  >
                    Delete <span className="sr-only">{student.name}</span>
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="7" className="empty">
                No students match this view.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [students, setStudents] = useState(readStudents);
  const [editingId, setEditingId] = useState(null);
  const [formStudent, setFormStudent] = useState(emptyStudent);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    setStorageAvailable(writeStudents(students));
  }, [students]);
  const save = (student) => {
    setStudents((current) =>
      editingId
        ? current.map((s) => (s.id === editingId ? student : s))
        : [...current, student],
    );
    setEditingId(null);
    setFormStudent({ ...emptyStudent });
  };
  const edit = (student) => {
    setEditingId(student.id);
    setFormStudent({ ...student, marks: String(student.marks) });
    document.getElementById("id")?.focus();
  };
  const cancel = () => {
    setEditingId(null);
    setFormStudent({ ...emptyStudent });
  };
  const remove = (student) => {
    if (window.confirm(`Delete ${student.name}?`)) {
      setStudents((current) => current.filter((s) => s.id !== student.id));
      if (editingId === student.id) cancel();
    }
  };
  const shown = students.filter(
    (s) =>
      (s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.course.toLowerCase().includes(query.toLowerCase())) &&
      (filter === "All" || statusFor(s.marks) === filter),
  );
  return (
    <div className="page">
      <header>
        <p className="eyebrow">STUDENT MANAGEMENT</p>
        <h1>Clear records. Better learning.</h1>
        <p className="lede">
          Manage student performance in one calm, focused workspace.
        </p>
      </header>
      <main>
        <Stats students={students} />
        <StudentForm
          students={students}
          editingId={editingId}
          initialStudent={formStudent}
          onSave={save}
          onCancel={cancel}
        />
        <section className="panel" aria-labelledby="directory-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">DIRECTORY</p>
              <h2 id="directory-heading">Student records</h2>
            </div>
            <p aria-live="polite">{shown.length} shown</p>
          </div>
          <div className="toolbar">
            <div className="field search">
              <label htmlFor="search">Search by name or course</label>
              <input
                id="search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try a name or course"
              />
            </div>
            <fieldset>
              <legend>Filter by result</legend>
              {["All", "Pass", "Fail"].map((value) => (
                <label className="filter" key={value}>
                  <input
                    type="radio"
                    name="result"
                    value={value}
                    checked={filter === value}
                    onChange={() => setFilter(value)}
                  />
                  {value === "All" ? "All" : `${value}ed`}
                </label>
              ))}
            </fieldset>
          </div>
          <StudentTable students={shown} onEdit={edit} onDelete={remove} />
        </section>
      </main>
      <footer role="status">
        {storageAvailable
          ? "React student management lab · Records are saved on this device."
          : "Browser storage is unavailable. Records work this session but may not survive refresh."}
      </footer>
    </div>
  );
}
