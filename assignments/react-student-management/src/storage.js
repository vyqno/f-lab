export const STORAGE_KEY = "student-management-records";
const storage = () => window.localStorage;
export function readStudents() {
  try {
    const value = JSON.parse(storage().getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    const ids = new Set();
    return value.filter((student) => {
      if (
        !student ||
        !["id", "name", "email", "course"].every(
          (key) => typeof student[key] === "string" && student[key].trim(),
        ) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email) ||
        !Number.isFinite(student.marks) ||
        student.marks < 0 ||
        student.marks > 100
      )
        return false;
      const id = student.id.trim().toLowerCase();
      if (ids.has(id)) return false;
      ids.add(id);
      return true;
    });
  } catch {
    return [];
  }
}
export function writeStudents(students) {
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(students));
    return true;
  } catch {
    return false;
  }
}
