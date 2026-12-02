export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function countDepartments(students = []) {
  const counts = new Map();
  for (const student of students) {
    const name = student?.department;
    if (typeof name !== "string" || !name.trim()) continue;
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

export function countSemesters(students = []) {
  const counts = SEMESTERS.map((semester) => ({ semester, count: 0 }));
  const countBySemester = new Map(counts.map((item) => [item.semester, item]));
  for (const student of students) {
    const item = countBySemester.get(Number(student?.semester));
    if (item) item.count += 1;
  }
  return counts;
}
