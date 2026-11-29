import { useEffect, useMemo, useState } from "react";
import {
  GraduationCap,
  Search,
  Plus,
  Pencil,
  Trash2,
  Users,
  ArrowUp,
  ArrowDown,
  ChevronsUpDown,
  LogOut,
} from "lucide-react";
import {
  fetchStudents,
  fetchStats,
  createStudent,
  updateStudent,
  deleteStudent,
  getAuthToken,
  setAuthToken,
  login,
  getCurrentAdmin,
  logout,
} from "./api";

const DEPARTMENTS = [
  "CSE",
  "IT",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL",
  "OTHER",
];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const emptyForm = { studentId: "", name: "", department: "CSE", semester: 1 };

const SORTABLE_COLUMNS = [
  { key: "studentId", label: "Student ID" },
  { key: "name", label: "Name" },
  { key: "semester", label: "Semester" },
];

const sortBtnStyle = (active) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 5,
  background: "none",
  border: "none",
  padding: 0,
  font: "inherit",
  color: "inherit",
  cursor: "pointer",
  borderRadius: 4,
  ...(active ? { color: "var(--primary)" } : {}),
});

function validateForm(form) {
  const errors = {};
  if (!form.studentId.trim()) errors.studentId = "Student ID is required";
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.department.trim()) errors.department = "Department is required";
  const semester = Number(form.semester);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.semester = "Semester must be between 1 and 8";
  }
  return errors;
}

function StudentForm({ initial, onSubmit, onClose, submitLabel }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const next = validateForm(form);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      await onSubmit({
        studentId: form.studentId.trim(),
        name: form.name.trim(),
        department: form.department.trim(),
        semester: Number(form.semester),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <h2>{submitLabel === "Save Changes" ? "Edit Student" : "Add Student"}</h2>
        <p className="modal-sub">
          Fill in the student details below. All fields are required.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="studentId">Student ID</label>
            <input
              id="studentId"
              type="text"
              value={form.studentId}
              onChange={(e) => set("studentId", e.target.value)}
              placeholder="e.g. 101"
            />
            {errors.studentId && (
              <p className="field-error">{errors.studentId}</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Rahul"
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div className="field">
            <label htmlFor="department">Department</label>
            <select
              id="department"
              value={form.department}
              onChange={(e) => set("department", e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {errors.department && (
              <p className="field-error">{errors.department}</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="semester">Semester</label>
            <select
              id="semester"
              value={form.semester}
              onChange={(e) => set("semester", Number(e.target.value))}
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
            {errors.semester && <p className="field-error">{errors.semester}</p>}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmDialog({ student, onConfirm, onClose }) {
  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <h2>Delete student?</h2>
        <p className="modal-sub">
          This will permanently remove{" "}
          <strong>{student.name}</strong> ({student.studentId}) from the
          records.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ admin, onLogout }) {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [semFilter, setSemFilter] = useState("");
  const [sort, setSort] = useState({ key: null, dir: "asc" });

  const [editing, setEditing] = useState(null); // student object or "new"
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(message, type = "success") {
    setToast({ message, type });
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 3000);
  }

  const filters = useMemo(
    () => ({
      q: search.trim(),
      department: deptFilter,
      semester: semFilter,
      sortBy: sort.key,
      sortDir: sort.dir,
    }),
    [search, deptFilter, semFilter, sort]
  );

  function toggleSort(key) {
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  }

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchStudents(filters);
        if (active) setStudents(Array.isArray(data) ? data : []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    const t = window.setTimeout(load, 250);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [filters]);

  async function refreshStats() {
    try {
      setStats(await fetchStats());
    } catch {
      /* stats are non-critical; keep last known values */
    }
  }

  useEffect(() => {
    let active = true;

    async function loadStats() {
      try {
        const data = await fetchStats();
        if (active) setStats(data);
      } catch {
        // Stats are non-critical; keep the last known values.
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(data) {
    try {
      if (editing === "new") {
        await createStudent(data);
        showToast(`Student ${data.name} added`);
      } else {
        await updateStudent(editing.studentId, data);
        showToast(`Student ${data.studentId} updated`);
      }
      setEditing(null);
      await refreshStats();
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleDelete() {
    try {
      await deleteStudent(deleting.studentId);
      showToast(`Student ${deleting.studentId} deleted`);
      setDeleting(null);
      await refreshStats();
    } catch (err) {
      showToast(err.message, "error");
      setDeleting(null);
    }
  }

  const isFiltered = filters.q || filters.department || filters.semester;

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={24} />
          </div>
          <div>
            <h1>Student Management</h1>
            <p>Admin dashboard</p>
          </div>
        </div>
        <div className="header-actions">
          <span className="admin-email" title={admin.email}>
            {admin.email}
          </span>
          <button
            className="btn btn-primary"
            onClick={() => setEditing("new")}
          >
            <Plus size={18} />
            Add Student
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onLogout}
            aria-label="Log out"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <section className="stats" aria-label="Dashboard overview">
        <div className="stat-card">
          <p className="stat-label">Total Students</p>
          <p className="stat-value">
            <Users
              size={22}
              style={{
                verticalAlign: "-3px",
                marginRight: 8,
                color: "var(--primary)",
              }}
            />
            {stats ? stats.total : "—"}
          </p>
        </div>
        {stats &&
          stats.departments.map((d) => (
            <div className="stat-card dept" key={d.department}>
              <p className="stat-label">{d.department}</p>
              <p className="stat-value">{d.count}</p>
            </div>
          ))}
      </section>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search by name or student ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search students"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={semFilter}
          onChange={(e) => setSemFilter(e.target.value)}
          aria-label="Filter by semester"
        >
          <option value="">All Semesters</option>
          {SEMESTERS.map((s) => (
            <option key={s} value={s}>
              Semester {s}
            </option>
          ))}
        </select>
      </div>

      <p className="result-count">
        {loading
          ? "Loading..."
          : `${students.length} student${students.length === 1 ? "" : "s"}${
              isFiltered ? " matching filters" : ""
            }`}
      </p>

      <div className="card">
        {error ? (
          <div className="error-banner" role="alert">
            {error} — make sure the API server is running.
          </div>
        ) : loading ? (
          <div className="loading">
            <div className="spinner" />
            Loading students...
          </div>
        ) : students.length === 0 ? (
          <div className="empty">
            {isFiltered
              ? "No students match your search or filters."
              : "No students yet. Click Add Student to create the first record."}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {SORTABLE_COLUMNS.map((col) => (
                    <th key={col.key}>
                      <button
                        type="button"
                        style={sortBtnStyle(sort.key === col.key)}
                        onClick={() => toggleSort(col.key)}
                        aria-label={`Sort by ${col.label} ${
                          sort.key === col.key && sort.dir === "asc"
                            ? "descending"
                            : "ascending"
                        }`}
                      >
                        {col.label}
                        {sort.key === col.key ? (
                          sort.dir === "asc" ? (
                            <ArrowUp size={14} />
                          ) : (
                            <ArrowDown size={14} />
                          )
                        ) : (
                          <ChevronsUpDown size={14} />
                        )}
                      </button>
                    </th>
                  ))}
                  <th>Department</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.studentId}>
                    <td>
                      <span className="student-id-badge">{s.studentId}</span>
                    </td>
                    <td className="student-name">{s.name}</td>
                    <td>
                      <span className="dept-badge">{s.department}</span>
                    </td>
                    <td>
                      <span className="sem-badge">Sem {s.semester}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setEditing(s)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleting(s)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <StudentForm
          initial={editing === "new" ? emptyForm : editing}
          submitLabel={editing === "new" ? "Add Student" : "Save Changes"}
          onSubmit={handleSubmit}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          student={deleting}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && (
        <div className={`toast ${toast.type === "error" ? "error" : ""}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);
      setAuthToken(data.token);
      onLogin(data.admin);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <div className="brand-icon">
            <GraduationCap size={26} />
          </div>
          <div>
            <p className="login-eyebrow">Student Management</p>
            <h1 id="login-title">Admin sign in</h1>
          </div>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              disabled={submitting}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary login-submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default function App() {
  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(() => Boolean(getAuthToken()));

  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      if (!getAuthToken()) {
        return;
      }

      try {
        const data = await getCurrentAdmin();
        if (active) setAdmin(data.admin);
      } catch (error) {
        if (error.status === 401) {
          setAuthToken(null);
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    }

    function handleUnauthorized() {
      setAuthToken(null);
      setAdmin(null);
    }

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    checkAuthentication();

    return () => {
      active = false;
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  async function handleLogout() {
    await logout();
    setAdmin(null);
  }

  if (checkingAuth) {
    return (
      <main className="login-page">
        <div className="auth-loading" role="status">
          <div className="spinner" />
          Checking authentication...
        </div>
      </main>
    );
  }

  if (!admin) {
    return <LoginPage onLogin={setAdmin} />;
  }

  return <Dashboard admin={admin} onLogout={handleLogout} />;
}
