const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://student-management-api-h4s2.onrender.com";
const TOKEN_KEY = "student_management_admin_token";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const publicRequest = options.public === true;
  const headers = {
    "Content-Type": "application/json",
    ...(!publicRequest && token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const fetchOptions = { ...options };
  delete fetchOptions.headers;
  delete fetchOptions.public;

  const res = await fetch(`${API_URL}${path}`, {
    headers,
    ...fetchOptions,
  });

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401) {
      setAuthToken(null);
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
    const message =
      (body && body.message) || `Request failed with status ${res.status}`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return body;
}

export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    public: true,
  });
}

export function getCurrentAdmin() {
  return request("/auth/me");
}

export async function logout() {
  const token = getAuthToken();
  if (token) {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch {
      // A missing or expired token cannot invalidate a local bearer session.
    }
  }
  setAuthToken(null);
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
