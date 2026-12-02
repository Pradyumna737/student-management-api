const CSV_COLUMNS = [
  ["studentId", "Student ID"],
  ["name", "Name"],
  ["department", "Department"],
  ["semester", "Semester"],
  ["createdAt", "Created At"],
  ["updatedAt", "Updated At"],
];

function safeCsvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(text.trimStart())) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function createStudentsCsv(students) {
  const rows = [
    CSV_COLUMNS.map(([, label]) => safeCsvCell(label)).join(","),
    ...(students || []).map((student) =>
      CSV_COLUMNS.map(([field]) => safeCsvCell(student[field])).join(","),
    ),
  ];

  return `\uFEFF${rows.join("\r\n")}`;
}

export function downloadStudentsCsv(students) {
  if (!Array.isArray(students) || students.length === 0) {
    return false;
  }

  const blob = new Blob([createStudentsCsv(students)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `campusdesk-students-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
  return true;
}
