import test from "node:test";
import assert from "node:assert/strict";
import { createStudentsCsv } from "./csv.js";

test("CSV exports only student fields with escaped delimiters and quotes", () => {
  const csv = createStudentsCsv([{
    studentId: "STU-1",
    name: 'Taylor, "Tay" Morgan',
    department: "Computer Science",
    semester: 2,
    createdAt: "2026-01-02T03:04:05.000Z",
    updatedAt: "2026-01-03T03:04:05.000Z",
    password: "must-not-export",
  }]);

  assert.equal(
    csv,
    '\uFEFF"Student ID","Name","Department","Semester","Created At","Updated At"\r\n' +
      '"STU-1","Taylor, ""Tay"" Morgan","Computer Science","2",' +
      '"2026-01-02T03:04:05.000Z","2026-01-03T03:04:05.000Z"',
  );
  assert.equal(csv.includes("must-not-export"), false);
});

test("CSV exports every record supplied", () => {
  const csv = createStudentsCsv([
    { studentId: "STU-1", name: "First Student", department: "CSE", semester: 1 },
    { studentId: "STU-2", name: "Second Student", department: "Arts", semester: 3 },
  ]);
  const rows = csv.slice(1).split("\r\n");

  assert.equal(rows.length, 3);
  assert.match(rows[1], /"STU-1","First Student","CSE","1"/);
  assert.match(rows[2], /"STU-2","Second Student","Arts","3"/);
});

test("CSV neutralizes formulas, including values with leading whitespace", () => {
  const csv = createStudentsCsv([{
    studentId: "\t=1+1",
    name: "+SUM(A1:A2)",
    department: "-1+2",
    semester: 1,
    createdAt: "@HYPERLINK",
    updatedAt: "",
  }]);

  assert.match(csv, /"'\s*=1\+1","'\+SUM\(A1:A2\)","'-1\+2","1","'@HYPERLINK",""/);
});

test("empty CSV data contains headers only", () => {
  assert.equal(
    createStudentsCsv([]),
    '\uFEFF"Student ID","Name","Department","Semester","Created At","Updated At"',
  );
});
