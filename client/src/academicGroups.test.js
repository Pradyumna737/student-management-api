import assert from "node:assert/strict";
import test from "node:test";
import { countDepartments, countSemesters, SEMESTERS } from "./academicGroups.js";

test("department counts include only actual named departments and sort by name", () => {
  const counts = countDepartments([
    { department: "Computer Science" },
    { department: "Biology" },
    { department: "Computer Science" },
    { department: "   " },
    {},
  ]);

  assert.deepEqual(counts, [
    { name: "Biology", count: 1 },
    { name: "Computer Science", count: 2 },
  ]);
});

test("semester counts cover all eight semesters and ignore invalid values", () => {
  const counts = countSemesters([
    { semester: 1 },
    { semester: "2" },
    { semester: 2 },
    { semester: 8 },
    { semester: 0 },
    { semester: 9 },
  ]);

  assert.deepEqual(counts.map(({ semester }) => semester), SEMESTERS);
  assert.deepEqual(counts.map(({ count }) => count), [1, 2, 0, 0, 0, 0, 0, 1]);
});
