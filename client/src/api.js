const API_URL = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      (body && body.message) || `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return body;
}

export function fetchStudents(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.department) params.set("department", filters.department);
  if (filters.semester) params.set("semester", filters.semester);
  if (filters.sortBy) {
    params.set("sortBy", filters.sortBy);
    params.set("order", filters.sortDir || "asc");
  }
  const qs = params.toString();
  return request(`/students${qs ? `?${qs}` : ""}`);
}

export function fetchStats() {
  return request("/students/stats/overview");
}

export function createStudent(data) {
  return request("/students", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateStudent(studentId, data) {
  return request(`/students/${encodeURIComponent(studentId)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteStudent(studentId) {
  return request(`/students/${encodeURIComponent(studentId)}`, {
    method: "DELETE",
  });
}
