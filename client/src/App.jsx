import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronsUpDown,
  CircleCheck,
  Clock3,
  Download,
  Eye,
  GraduationCap,
  Grid2X2,
  Layers3,
  LockKeyhole,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  createStudent,
  deleteStudent,
  fetchStats,
  fetchStudents,
  getCurrentAdmin,
  getAuthToken,
  login,
  logout,
  setAuthToken,
  updateStudent,
} from "./api";
import { downloadStudentsCsv } from "./csv.js";
import { countDepartments, countSemesters, SEMESTERS } from "./academicGroups.js";

const EMPTY_FORM = { studentId: "", name: "", department: "", semester: "" };
const CURRENT_MONTH = new Date();
const DashboardCharts = lazy(() => import("./DashboardCharts.jsx"));

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function relativeDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return "Added today";
  if (days === 1) return "Added yesterday";
  if (days < 7) return `Added ${days} days ago`;
  return `Added ${formatDate(value)}`;
}

function buildStudentFilters(search, department, semester, sort) {
  const filters = {};
  if (search.trim()) filters.q = search.trim();
  if (department) filters.department = department;
  if (semester) filters.semester = semester;
  if (sort.key) {
    filters.sortBy = sort.key;
    filters.sortDir = sort.direction;
  }
  return filters;
}

function AnimatedNumber({ value = 0 }) {
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(reducedMotion ? value : 0);

  useEffect(() => {
    if (reducedMotion) {
      const frame = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(frame);
    }
    let frame;
    const start = performance.now();
    const from = shown;
    const duration = 850;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setShown(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // The animation should restart only when the target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reducedMotion]);

  return <>{shown.toLocaleString()}</>;
}

function Toast({ toast, onDismiss }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          className={`toast toast-${toast.type || "success"}`}
          role="status"
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          {toast.type === "error" ? <X size={17} /> : <CircleCheck size={17} />}
          <span>{toast.message}</span>
          <button type="button" className="toast-dismiss" onClick={onDismiss} aria-label="Dismiss notification">
            <X size={15} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AnimatedSelect({ label, value, options, onChange, placeholder, disabled = false, compact = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const selected = options.find((option) => String(option.value) === String(value));

  useEffect(() => {
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <div className={`select-root${compact ? " select-compact" : ""}`} ref={rootRef}>
      {label && <span className="field-label">{label}</span>}
      <button
        type="button"
        className={`select-trigger${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((state) => !state)}
      >
        <span className={selected ? "" : "select-placeholder"}>{selected?.label || placeholder}</span>
        <ChevronDown size={16} className={open ? "chevron-open" : ""} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="select-menu"
            role="listbox"
            initial={reducedMotion ? false : { opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
          >
            {options.map((option) => (
              <button
                type="button"
                role="option"
                aria-selected={String(option.value) === String(value)}
                key={`${option.value}`}
                className={`select-option${String(option.value) === String(value) ? " selected" : ""}`}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <span>{option.label}</span>
                {String(option.value) === String(value) && <Check size={15} />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DashboardHeader({ admin, onMenuClick }) {
  const displayName = admin?.name || admin?.email?.split("@")[0] || "Administrator";
  const initial = displayName.slice(0, 1).toUpperCase();
  return (
    <header className="topbar">
      <button type="button" className="mobile-menu-button icon-button" onClick={onMenuClick} aria-label="Open navigation">
        <Menu size={19} />
      </button>
      <div className="breadcrumb">
        <strong>CampusDesk</strong>
      </div>
      <div className="topbar-right">
        <div className="admin-identity">
          <div className="admin-avatar">{initial}</div>
          <div className="admin-copy"><strong>{displayName}</strong></div>
        </div>
      </div>
    </header>
  );
}

function Sidebar({ activeView, onNavigate, onLogout, open, onClose }) {
  const reducedMotion = useReducedMotion();
  const nav = [
    { id: "overview", label: "Dashboard", icon: Grid2X2 },
    { id: "students", label: "Students", icon: UsersRound },
    { id: "departments", label: "Departments", icon: Building2 },
    { id: "semesters", label: "Semesters", icon: Layers3 },
  ];

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.button
            className="sidebar-backdrop"
            aria-label="Close navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>
      <motion.aside
        className={`sidebar${open ? " sidebar-open" : ""}`}
        initial={false}
        animate={open || window.innerWidth > 900 ? { x: 0 } : { x: "-100%" }}
        transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="brand-lockup">
          <div className="brand-mark"><GraduationCap size={21} strokeWidth={2.2} /></div>
          <div className="brand-type"><strong>Campus<span>Desk</span></strong><small>Student Management System</small></div>
          <button type="button" className="sidebar-close icon-button" onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {nav.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={`nav-item${activeView === id ? " nav-active" : ""}`}
              onClick={() => { onNavigate(id); onClose(); }}
            >
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {activeView === id && <motion.i className="nav-active-mark" layoutId="active-nav-mark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button type="button" className="sidebar-logout" onClick={onLogout}><LogOut size={17} /><span>Logout</span></button>
        </div>
      </motion.aside>
    </>
  );
}

function MetricCard({ icon: Icon, label, value, detail, tone, index, loading }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.article
      className={`metric-card metric-${tone}`}
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, delay: reducedMotion ? 0 : index * 0.065 }}
      whileHover={reducedMotion ? undefined : { y: -3, transition: { duration: 0.18 } }}
      whileTap={reducedMotion ? undefined : { scale: 0.995 }}
    >
      <div className="metric-top">
        <div className={`metric-icon metric-icon-${tone}`}><Icon size={18} strokeWidth={1.9} /></div>
        <span className="metric-label">{label}</span>
        <span className="metric-dot" />
      </div>
      {loading ? (
        <div className="skeleton metric-skeleton" />
      ) : (
        <div className="metric-value"><strong>{typeof value === "number" ? <AnimatedNumber value={value} /> : value}</strong></div>
      )}
      <div className="metric-foot">{detail}</div>
    </motion.article>
  );
}

function RecentStudentsPanel({ students, loading, onViewAll }) {
  const reducedMotion = useReducedMotion();
  const recent = useMemo(() => (students || [])
    .filter((student) => student.createdAt && !Number.isNaN(new Date(student.createdAt).getTime()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5), [students]);

  return (
    <section className="panel recent-panel">
      <div className="panel-heading">
        <div><h2>Recently added</h2></div>
        <button type="button" className="text-action" onClick={onViewAll}>View directory <ArrowRight size={14} /></button>
      </div>
      {loading ? (
        <div className="recent-loading">
          {[0, 1, 2].map((item) => <div className="recent-skeleton-row" key={item}><span className="skeleton avatar-skeleton" /><div><span className="skeleton line-skeleton" /><span className="skeleton short-skeleton" /></div></div>)}
        </div>
      ) : recent.length === 0 ? (
        <div className="recent-empty"><Clock3 size={18} /><span>New student records with a creation date will appear here.</span></div>
      ) : (
        <div className="recent-list">
          {recent.map((student, index) => (
            <motion.div
              className="recent-row"
              key={student._id || student.studentId}
              initial={reducedMotion ? false : { opacity: 0, x: 7 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, delay: reducedMotion ? 0 : index * 0.045 }}
            >
              <div className={`student-avatar avatar-color-${index % 5}`}>{(student.name || "?").trim().slice(0, 1).toUpperCase()}</div>
              <div className="recent-student-main">
                <strong>{student.name}</strong>
                <span>{student.studentId} <i /> {student.department}</span>
              </div>
              <div className="recent-meta"><span className="semester-tag">SEM {student.semester}</span><small>{relativeDate(student.createdAt)}</small></div>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}

function InsightsPanel({ students, departmentData, total }) {
  const monthAdds = (students || []).filter((student) => {
    if (!student.createdAt) return false;
    const created = new Date(student.createdAt);
    return !Number.isNaN(created.getTime()) && created.getMonth() === CURRENT_MONTH.getMonth() && created.getFullYear() === CURRENT_MONTH.getFullYear();
  }).length;
  const semesterCounts = useMemo(() => {
    const counts = new Map();
    (students || []).forEach((student) => {
      const semester = Number(student.semester);
      if (Number.isFinite(semester)) counts.set(semester, (counts.get(semester) || 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [students]);
  const largestDepartment = [...(departmentData || [])]
    .map((item) => ({ name: item.department || item.name || "Other", count: Number(item.count ?? item.total ?? 0) }))
    .sort((a, b) => b.count - a.count)[0];
  const topSemester = semesterCounts[0];

  return (
    <section className="panel insights-panel">
      <div className="panel-heading">
        <div><h2>Enrollment summary</h2></div>
        <div className="insight-header-icon"><Activity size={16} /></div>
      </div>
      <div className="insight-list">
        <div className="insight-item">
          <div className="insight-icon insight-gold"><Layers3 size={16} /></div>
          <div className="insight-copy"><span>Largest semester</span><strong>{topSemester ? `Semester ${topSemester[0]}` : "No data"}</strong></div>
          <div className="insight-value">{topSemester ? `${topSemester[1]} ${topSemester[1] === 1 ? "student" : "students"}` : "—"}</div>
        </div>
        <div className="insight-item">
          <div className="insight-icon insight-teal"><CalendarDays size={16} /></div>
          <div className="insight-copy"><span>Added this month</span><strong>{monthAdds.toLocaleString()} records</strong></div>
          <div className="insight-value">{total ? `${Math.round((monthAdds / total) * 100)}%` : "—"}</div>
        </div>
        <div className="insight-item">
          <div className="insight-icon insight-sage"><Building2 size={16} /></div>
          <div className="insight-copy"><span>Largest department</span><strong title={largestDepartment?.name}>{largestDepartment?.name || "No data"}</strong></div>
          <div className="insight-value">{largestDepartment ? largestDepartment.count.toLocaleString() : "—"}</div>
        </div>
      </div>
    </section>
  );
}

function DashboardOverview({ stats, allStudents, loading, onAdd, onBrowse }) {
  const reducedMotion = useReducedMotion();
  const total = Number(stats?.totalStudents ?? stats?.total ?? allStudents?.length ?? 0);
  const departments = stats?.departmentStats || stats?.departments || stats?.byDepartment || [];
  const departmentCount = departments.filter((item) => Number(item.count ?? item.total ?? 0) > 0).length;
  const additions = (allStudents || []).filter((student) => {
    if (!student.createdAt) return false;
    const created = new Date(student.createdAt);
    return !Number.isNaN(created.getTime()) && created.getMonth() === CURRENT_MONTH.getMonth() && created.getFullYear() === CURRENT_MONTH.getFullYear();
  }).length;
  const topDepartment = [...departments].sort((a, b) => Number(b.count ?? b.total ?? 0) - Number(a.count ?? a.total ?? 0))[0];
  const topDepartmentCount = Number(topDepartment?.count ?? topDepartment?.total ?? 0);
  return (
    <motion.div
      className="page-content overview-page"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="page-intro">
        <div>
          <h1>Dashboard</h1>
        </div>
        <div className="intro-actions">
          <button type="button" className="button button-quiet" onClick={onBrowse}><UsersRound size={16} /> View students</button>
          <button type="button" className="button button-primary" onClick={onAdd}><Plus size={17} /> Add student</button>
        </div>
      </div>
      <div className="metrics-grid">
        <MetricCard icon={UsersRound} label="Total students" value={total} detail={null} tone="burgundy" index={0} loading={loading} />
        <MetricCard icon={Building2} label="Active departments" value={departmentCount} detail={null} tone="sage" index={1} loading={loading} />
        <MetricCard icon={CalendarDays} label="Added this month" value={additions} detail={null} tone="gold" index={2} loading={loading} />
        <MetricCard icon={Layers3} label="Leading department" value={topDepartment ? (topDepartment.department || topDepartment.name || "Other") : "—"} detail={<><span className="metric-detail-dot" /> {topDepartment ? `${topDepartmentCount} ${topDepartmentCount === 1 ? "student" : "students"}` : "No data"}</>} tone="rose" index={3} loading={loading} />
      </div>
      <Suspense fallback={<div className="analytics-grid"><section className="panel chart-panel"><div className="skeleton chart-skeleton" /></section><section className="panel chart-panel"><div className="skeleton chart-skeleton" /></section></div>}>
        <DashboardCharts departments={departments} total={total} students={allStudents || []} loading={loading} />
      </Suspense>
      <motion.div
        className="overview-lower-grid"
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <RecentStudentsPanel students={allStudents || []} loading={loading} onViewAll={onBrowse} />
        <div className="insight-stack">
          <InsightsPanel students={allStudents || []} departmentData={departments} total={total} />
        </div>
      </motion.div>
    </motion.div>
  );
}

function SortButton({ label, field, sort, onSort }) {
  const active = sort.key === field;
  return (
    <button type="button" className={`sort-button${active ? " sort-active" : ""}`} onClick={() => onSort(field)} aria-label={`Sort by ${label}`}>
      {label}
      {active ? (sort.direction === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ChevronsUpDown size={13} />}
    </button>
  );
}

function StudentDirectory({ students, allStudents, loading, query, setQuery, department, setDepartment, semester, setSemester, sort, setSort, onAdd, onExport, onView, onEdit, onDelete, toast }) {
  const reducedMotion = useReducedMotion();
  const departments = useMemo(() => Array.from(new Set((allStudents || []).map((student) => student.department).filter(Boolean))).sort(), [allStudents]);
  const departmentOptions = [{ value: "", label: "All departments" }, ...departments.map((item) => ({ value: item, label: item }))];
  const semesterOptions = [{ value: "", label: "All semesters" }, ...SEMESTERS.map((item) => ({ value: String(item), label: `Semester ${item}` }))];
  const sortOptions = [
    { value: "", label: "Default order" },
    { value: "name:asc", label: "Name, A to Z" },
    { value: "name:desc", label: "Name, Z to A" },
    { value: "studentId:asc", label: "Student ID, ascending" },
    { value: "studentId:desc", label: "Student ID, descending" },
    { value: "semester:asc", label: "Semester, low to high" },
    { value: "semester:desc", label: "Semester, high to low" },
  ];
  const sortValue = sort.key ? `${sort.key}:${sort.direction}` : "";
  const activeFilters = Boolean(query || department || semester);

  const handleSort = (field) => setSort((current) => ({
    key: field,
    direction: current.key === field && current.direction === "asc" ? "desc" : "asc",
  }));
  const resetFilters = () => {
    setQuery("");
    setDepartment("");
    setSemester("");
  };
  const handleSortSelect = (value) => {
    if (!value) {
      setSort({ key: "", direction: "asc" });
      return;
    }
    const [key, direction] = value.split(":");
    setSort({ key, direction });
  };

  return (
    <motion.div
      className="page-content directory-page"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="page-intro directory-intro">
        <div>
          <h1>Student directory</h1>
          <p>Search and manage student records.</p>
        </div>
        <div className="directory-intro-actions">
          <button
            type="button"
            className="button button-quiet"
            onClick={() => onExport(students)}
            disabled={loading || students.length === 0}
            title={students.length ? `Export ${students.length} matching student records` : "There are no matching records to export"}
          >
            <Download size={16} /> Export students
          </button>
          <button type="button" className="button button-primary" onClick={onAdd}><Plus size={17} /> Add student</button>
        </div>
      </div>
      <section className="panel directory-panel">
        <div className="directory-toolbar">
          <div className="directory-count">
            <div className="directory-count-icon"><UsersRound size={17} /></div>
            <div><strong>{loading ? "Loading records" : `${students.length.toLocaleString()} ${students.length === 1 ? "student" : "students"}`}</strong><span>Student records</span></div>
          </div>
          <div className="directory-controls">
            <label className="search-field">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or student ID" aria-label="Search students" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>}
            </label>
            <AnimatedSelect compact value={department} options={departmentOptions} onChange={setDepartment} placeholder="All departments" />
            <AnimatedSelect compact value={semester} options={semesterOptions} onChange={setSemester} placeholder="All semesters" />
            <AnimatedSelect compact value={sortValue} options={sortOptions} onChange={handleSortSelect} placeholder="Sort by" />
          </div>
        </div>
        {activeFilters && (
          <div className="filter-status">
            <SlidersHorizontal size={14} /><span>Filters applied</span>
            {department && <span className="filter-chip">{department}<button type="button" onClick={() => setDepartment("")} aria-label="Remove department filter"><X size={12} /></button></span>}
            {semester && <span className="filter-chip">Semester {semester}<button type="button" onClick={() => setSemester("")} aria-label="Remove semester filter"><X size={12} /></button></span>}
            {query && <span className="filter-chip">“{query}”<button type="button" onClick={() => setQuery("")} aria-label="Remove search filter"><X size={12} /></button></span>}
            <button type="button" className="clear-filters" onClick={resetFilters}>Clear all</button>
          </div>
        )}
        {toast && <div className={`inline-message inline-${toast.type || "success"}`}>{toast.message}</div>}
        <div className="table-scroll">
          <table className="student-table">
            <thead>
              <tr>
                <th><SortButton label="Student" field="name" sort={sort} onSort={handleSort} /></th>
                <th><SortButton label="Student ID" field="studentId" sort={sort} onSort={handleSort} /></th>
                <th>Department</th>
                <th><SortButton label="Semester" field="semester" sort={sort} onSort={handleSort} /></th>
                <th className="actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }, (_, index) => <tr key={`loading-${index}`} className="loading-row"><td><span className="skeleton table-skeleton-wide" /></td><td><span className="skeleton table-skeleton-mid" /></td><td><span className="skeleton table-skeleton-mid" /></td><td><span className="skeleton table-skeleton-short" /></td><td /></tr>)
              ) : students.length === 0 ? (
                <tr><td colSpan="5"><div className="table-empty"><div className="empty-chart-icon"><Search size={19} /></div><strong>{activeFilters ? "No students match these filters" : "No student records yet"}</strong><span>{activeFilters ? "Try adjusting your search or filters." : "Add a student to start building your directory."}</span>{activeFilters ? <button type="button" className="button button-quiet" onClick={resetFilters}>Clear filters</button> : <button type="button" className="button button-primary button-small" onClick={onAdd}><Plus size={15} /> Add student</button>}</div></td></tr>
              ) : students.map((student, index) => (
                <motion.tr
                  key={student._id || student.studentId}
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: reducedMotion ? 0 : Math.min(index * 0.025, 0.2) }}
                >
                  <td><div className="table-student"><span className={`student-avatar table-avatar avatar-color-${index % 5}`}>{(student.name || "?").trim().slice(0, 1).toUpperCase()}</span><strong>{student.name}</strong></div></td>
                  <td><span className="student-id">{student.studentId}</span></td>
                  <td><span className={`department-badge dept-tone-${index % 5}`}><i />{student.department}</span></td>
                  <td><span className="semester-tag">SEM {student.semester}</span></td>
                  <td><div className="row-actions">
                    <button type="button" className="row-action-button" onClick={() => onView(student)} aria-label={`View ${student.name}`} title="View student details"><Eye size={15} /></button>
                    <button type="button" className="row-action-button" onClick={() => onEdit(student)} aria-label={`Edit ${student.name}`} title="Edit student"><Pencil size={15} /></button>
                    <button type="button" className="row-action-button row-delete" onClick={() => onDelete(student)} aria-label={`Delete ${student.name}`} title="Delete student"><Trash2 size={15} /></button>
                  </div></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && students.length > 0 && <div className="table-footer"><span>Showing <strong>{students.length.toLocaleString()}</strong> matching records</span></div>}
        <div className="mobile-student-list">
          {loading ? Array.from({ length: 4 }, (_, index) => <div className="mobile-student-skeleton" key={index}><span className="skeleton avatar-skeleton" /><div><span className="skeleton line-skeleton" /><span className="skeleton short-skeleton" /></div></div>) :
            students.length === 0 ? (
              <div className="mobile-empty-state">
                <div className="empty-chart-icon"><Search size={19} /></div>
                <strong>{activeFilters ? "No students match these filters" : "No student records yet"}</strong>
                <span>{activeFilters ? "Try adjusting your search or filters." : "Add a student to start building your directory."}</span>
                {activeFilters && <button type="button" className="button button-quiet button-small" onClick={resetFilters}>Clear filters</button>}
              </div>
            ) : students.map((student, index) => (
              <article className="mobile-student-card" key={student._id || student.studentId}>
                <div className="mobile-student-head">
                  <div className="table-student"><span className={`student-avatar table-avatar avatar-color-${index % 5}`}>{(student.name || "?").trim().slice(0, 1).toUpperCase()}</span><div><strong>{student.name}</strong><span className="student-id">{student.studentId}</span></div></div>
                  <span className="semester-tag">SEM {student.semester}</span>
                </div>
                <span className={`department-badge dept-tone-${index % 5}`}><i />{student.department}</span>
                <div className="mobile-card-actions"><button type="button" onClick={() => onView(student)}><Eye size={14} /> Details</button><button type="button" onClick={() => onEdit(student)}><Pencil size={14} /> Edit</button><button type="button" className="mobile-delete" onClick={() => onDelete(student)}><Trash2 size={14} /> Delete</button></div>
              </article>
            ))}
        </div>
      </section>
    </motion.div>
  );
}

function CollectionState({ icon: Icon, title, description, loading = false }) {
  return (
    <section className="panel collection-empty" role={loading ? "status" : undefined} aria-busy={loading}>
      <div className="empty-chart-icon">{loading ? <span className="button-spinner" /> : <Icon size={19} />}</div>
      <strong>{title}</strong>
      <span>{description}</span>
    </section>
  );
}

function DepartmentsPage({ students, dataStatus, onSelectDepartment }) {
  const departments = useMemo(() => countDepartments(students), [students]);

  return (
    <section className="page-content collection-page">
      <div className="page-intro">
        <h1>Departments</h1>
        <p>Select a department to view its students.</p>
      </div>
      {dataStatus === "loading" ? (
        <CollectionState icon={Building2} title="Loading departments" description="Department counts are based on student records." loading />
      ) : dataStatus === "error" ? (
        <CollectionState icon={Building2} title="Departments unavailable" description="Student records could not be loaded." />
      ) : departments.length === 0 ? (
        <CollectionState icon={Building2} title="No departments yet" description="Departments appear here when student records include department information." />
      ) : (
        <div className="collection-grid department-grid">
          {departments.map(({ name, count }) => (
            <button
              type="button"
              className="collection-card department-card"
              key={name}
              onClick={() => onSelectDepartment(name)}
              aria-label={`View ${count} ${count === 1 ? "student" : "students"} in ${name}`}
            >
              <span className="collection-card-icon"><Building2 size={19} /></span>
              <span className="collection-card-copy">
                <strong title={name}>{name}</strong>
                <span>Department</span>
              </span>
              <span className="collection-card-count">
                <strong>{count.toLocaleString()}</strong>
                <span>{count === 1 ? "student" : "students"}</span>
              </span>
              <ArrowRight className="collection-card-arrow" size={16} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function SemestersPage({ students, dataStatus, onSelectSemester }) {
  const semesterCounts = useMemo(() => countSemesters(students), [students]);

  return (
    <section className="page-content collection-page">
      <div className="page-intro">
        <h1>Semesters</h1>
        <p>Select a semester to view enrolled students.</p>
      </div>
      {dataStatus === "loading" ? (
        <CollectionState icon={Layers3} title="Loading semesters" description="Semester counts are based on student records." loading />
      ) : dataStatus === "error" ? (
        <CollectionState icon={Layers3} title="Semesters unavailable" description="Student records could not be loaded." />
      ) : (
        <>
          <div className="collection-grid semester-grid">
            {semesterCounts.map(({ semester, count }) => {
              return (
                <button
                  type="button"
                  className="collection-card semester-card"
                  key={semester}
                  onClick={() => onSelectSemester(semester)}
                  aria-label={`View ${count} ${count === 1 ? "student" : "students"} in Semester ${semester}`}
                >
                  <span className="semester-card-top">
                    <span className="collection-card-icon"><Layers3 size={19} /></span>
                    <ArrowRight className="collection-card-arrow" size={16} />
                  </span>
                  <span className="semester-card-info">
                    <strong>Semester {semester}</strong>
                    <span><b>{count.toLocaleString()}</b> {count === 1 ? "student" : "students"}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {students.length === 0 && (
            <div className="collection-note"><UsersRound size={16} /><span>No student records yet. Semester counts will update as records are added.</span></div>
          )}
        </>
      )}
    </section>
  );
}

function StudentDetailsDialog({ student, onClose }) {
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const fields = [
    ["Student ID", student.studentId || "—"],
    ["Full name", student.name || "—"],
    ["Department", student.department || "—"],
    ["Semester", student.semester ? `Semester ${student.semester}` : "—"],
    ["Created", student.createdAt ? formatDate(student.createdAt) : "Not available"],
    ["Last updated", student.updatedAt ? formatDate(student.updatedAt) : "Not available"],
  ];

  return (
    <AnimatePresence>
      <motion.div
        className="dialog-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <motion.section
          className="student-dialog student-details-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-details-title"
          initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.985 }}
          transition={{ duration: 0.2 }}
        >
          <div className="dialog-heading">
            <div className="dialog-icon"><GraduationCap size={20} /></div>
            <div>
              <span className="eyebrow">STUDENT RECORD</span>
              <h2 id="student-details-title">Student details</h2>
              <p>Academic and record information.</p>
            </div>
            <button type="button" className="icon-button dialog-close" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
          </div>
          <dl className="student-detail-list">
            {fields.map(([label, value]) => (
              <div className="student-detail-item" key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Close</button>
          </div>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

function StudentDialog({ student, onClose, onSave, saving }) {
  const isEditing = Boolean(student?._id);
  const [form, setForm] = useState(() => student || EMPTY_FORM);
  const [error, setError] = useState("");
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape" && !saving) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.department || !form.semester) {
      setError("Choose a department and semester before saving.");
      return;
    }
    const result = await onSave({ ...form, semester: Number(form.semester) });
    if (result?.error) setError(result.error);
  };

  return (
    <AnimatePresence>
      <motion.div className="dialog-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
        <motion.section
          className="student-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-dialog-title"
          initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          <div className="dialog-heading">
            <div className="dialog-icon"><GraduationCap size={20} /></div>
            <div><span className="eyebrow">{isEditing ? "EDIT RECORD" : "NEW RECORD"}</span><h2 id="student-dialog-title">{isEditing ? "Update student" : "Add a student"}</h2><p>{isEditing ? "Update this student's academic details." : "Create a new student record in your directory."}</p></div>
            <button type="button" className="icon-button dialog-close" onClick={onClose} aria-label="Close dialog" disabled={saving}><X size={18} /></button>
          </div>
          <form onSubmit={submit} className="student-form">
            <label className="form-field"><span className="field-label">Full name</span><input autoFocus required value={form.name || ""} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Alex Morgan" /></label>
            <label className="form-field"><span className="field-label">Student ID</span><input required value={form.studentId || ""} onChange={(event) => update("studentId", event.target.value)} placeholder="e.g. STU-2025-041" /></label>
            <label className="form-field"><span className="field-label">Department</span><input required value={form.department || ""} onChange={(event) => update("department", event.target.value)} placeholder="e.g. Computer Science" /></label>
            <AnimatedSelect label="Semester" value={form.semester || ""} options={SEMESTERS.map((item) => ({ value: String(item), label: `Semester ${item}` }))} onChange={(value) => update("semester", value)} placeholder="Choose a semester" />
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="dialog-actions">
              <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="button button-primary" disabled={saving}>
                {saving ? <><span className="button-spinner" /> Saving…</> : <>{isEditing ? "Save changes" : "Create student"} <ArrowRight size={15} /></>}
              </button>
            </div>
          </form>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

function DeleteDialog({ student, onClose, onConfirm, deleting }) {
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape" && !deleting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, deleting]);
  return (
    <AnimatePresence>
      <motion.div className="dialog-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) onClose(); }}>
        <motion.section
          className="student-dialog delete-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          <div className="delete-icon"><Trash2 size={20} /></div>
          <h2 id="delete-title">Delete student record?</h2>
          <p>This will permanently remove <strong>{student.name}</strong> ({student.studentId}) from the directory. This action cannot be undone.</p>
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={deleting}>Cancel</button>
            <button type="button" className="button button-danger" onClick={onConfirm} disabled={deleting}>{deleting ? <><span className="button-spinner" /> Deleting…</> : <><Trash2 size={15} /> Delete record</>}</button>
          </div>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

function LoginPage({ onLogin, error, loading }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = (event) => {
    event.preventDefault();
    onLogin(email, password);
  };
  return (
    <main className="login-screen">
      <div className="login-visual">
        <div className="login-visual-content">
          <div className="brand-lockup login-brand">
            <div className="brand-mark"><GraduationCap size={21} strokeWidth={2.2} /></div>
            <div className="brand-type"><strong>Campus<span>Desk</span></strong><small>Student Management System</small></div>
          </div>
          <section className="login-manifesto" aria-labelledby="login-panel-title">
            <h1 id="login-panel-title">Student Management System</h1>
            <p>Organized student information, made easy to manage.</p>
          </section>
          <footer className="login-attribution" aria-label="Project attribution">
            <span className="login-attribution-label">A PROJECT BY</span>
            <strong>Pradyumna Acharya</strong>
            <span>Web Development – Final Project</span>
            <span>NMAM Institute of Technology</span>
          </footer>
        </div>
      </div>
      <div className="login-form-panel">
        <div className="login-form-wrap">
          <div className="login-form-heading">
            <h2>Administrator Login</h2>
          </div>
          <form className="login-form" onSubmit={submit}>
            <label className="form-field"><span className="field-label">Email Address</span><span className="input-with-icon"><UserRound size={16} /><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" /></span></label>
            <label className="form-field"><span className="field-label">Password</span><span className="input-with-icon"><LockKeyhole size={16} /><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /></span></label>
            {error && <div className="login-error" role="alert"><X size={15} /><span>{error}</span></div>}
            <button className="button button-primary login-submit" type="submit" disabled={loading}>
              {loading ? <><span className="button-spinner" /> Logging in…</> : "Login"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const reducedMotion = useReducedMotion();
  const [admin, setAdmin] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [activeView, setActiveView] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [students, setStudents] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [allStudentsStatus, setAllStudentsStatus] = useState("loading");
  const [stats, setStats] = useState(null);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [sort, setSort] = useState({ key: "", direction: "asc" });
  const [dialogStudent, setDialogStudent] = useState(null);
  const [detailStudent, setDetailStudent] = useState(null);
  const [deleteStudentTarget, setDeleteStudentTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);
  const [notice, setNotice] = useState(null);
  const searchTimer = useRef(null);
  const studentRequestId = useRef(0);

  const announce = useCallback((message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    let mounted = true;
    const hadToken = Boolean(getAuthToken());
    if (!hadToken) {
      const timer = window.setTimeout(() => {
        if (mounted) setAuthLoading(false);
      }, 0);
      return () => {
        mounted = false;
        window.clearTimeout(timer);
      };
    }
    getCurrentAdmin()
      .then((currentAdmin) => { if (mounted) setAdmin(currentAdmin?.admin || null); })
      .catch(() => {
        if (mounted) {
          setAdmin(null);
          setLoginError("Your session expired. Please sign in again.");
        }
      })
      .finally(() => { if (mounted) setAuthLoading(false); });
    return () => { mounted = false; };
  }, []);

  const loadStudents = useCallback(async (filters = {}) => {
    const requestId = ++studentRequestId.current;
    setStudentsLoading(true);
    try {
      const records = await fetchStudents(filters);
      if (requestId === studentRequestId.current) {
        setStudents(Array.isArray(records) ? records : []);
      }
      return Array.isArray(records) ? records : [];
    } catch (error) {
      if (requestId === studentRequestId.current) {
        announce(error.message || "Could not load student records.", "error");
      }
      throw error;
    } finally {
      if (requestId === studentRequestId.current) {
        setStudentsLoading(false);
      }
    }
  }, [announce]);

  const loadDashboardData = useCallback(async () => {
    const requestId = ++studentRequestId.current;
    setStatsLoading(true);
    setStudentsLoading(true);
    setAllStudentsStatus("loading");
    setNotice(null);
    const results = await Promise.allSettled([fetchStats(), fetchStudents()]);
    if (results[0].status === "fulfilled") setStats(results[0].value);
    else setNotice({ message: results[0].reason?.message || "Student summary could not be loaded.", type: "error" });
    if (results[1].status === "fulfilled") {
      const records = Array.isArray(results[1].value) ? results[1].value : [];
      setAllStudents(records);
      setAllStudentsStatus("ready");
      if (requestId === studentRequestId.current) {
        setStudents(records);
      }
    } else {
      setAllStudentsStatus("error");
      setNotice({ message: results[1].reason?.message || "Student records could not be loaded.", type: "error" });
    }
    setStatsLoading(false);
    if (requestId === studentRequestId.current) {
      setStudentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!admin) return undefined;
    const timer = window.setTimeout(() => loadDashboardData(), 0);
    return () => window.clearTimeout(timer);
  }, [admin, loadDashboardData]);

  useEffect(() => {
    if (!admin) return undefined;
    window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => {
      loadStudents(buildStudentFilters(search, department, semester, sort)).catch(() => {});
    }, search ? 180 : 0);
    return () => window.clearTimeout(searchTimer.current);
  }, [admin, search, department, semester, sort, loadStudents]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setAdmin(null);
      setStudents([]);
      setAllStudents([]);
      setAllStudentsStatus("loading");
      setStats(null);
      if (admin) setLoginError("Your session expired. Please sign in again.");
    };
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [admin]);

  const handleLogin = async (email, password) => {
    setLoginLoading(true);
    setLoginError("");
    try {
      const result = await login(email, password);
      setAuthToken(result?.token);
      setAdmin(result?.admin || result?.user || null);
    } catch (error) {
      setLoginError(error.message || "Unable to sign in. Check your credentials and try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      announce(error.message || "Could not complete sign out.", "error");
      return;
    }
    setAdmin(null);
    setStudents([]);
    setAllStudents([]);
    setAllStudentsStatus("loading");
    setStats(null);
    setActiveView("overview");
    setSidebarOpen(false);
  };

  const openAdd = () => setDialogStudent({ ...EMPTY_FORM });
  const handleExportStudents = (records) => {
    try {
      if (downloadStudentsCsv(records)) {
        announce(`Exported ${records.length.toLocaleString()} matching student records.`);
      } else {
        announce("There are no matching student records to export.", "error");
      }
    } catch (error) {
      announce(error.message || "Could not export student records.", "error");
    }
  };
  const handleSaveStudent = async (form) => {
    setSaving(true);
    try {
      if (dialogStudent?._id) {
        await updateStudent(dialogStudent.studentId, form);
        announce("Student record updated.");
      } else {
        await createStudent(form);
        announce("Student added to the directory.");
      }
      setDialogStudent(null);
      await loadDashboardData();
      if (activeView === "students") {
        await loadStudents(buildStudentFilters(search, department, semester, sort));
      }
      return {};
    } catch (error) {
      return { error: error.message || "Could not save this student record." };
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteStudentTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(deleteStudentTarget.studentId);
      setDeleteStudentTarget(null);
      announce("Student record deleted.");
      await loadDashboardData();
      if (activeView === "students") {
        await loadStudents(buildStudentFilters(search, department, semester, sort));
      }
    } catch (error) {
      announce(error.message || "Could not delete this student record.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const navigate = (view, filters = {}) => {
    setActiveView(view);
    if (view === "students") {
      setSearch("");
      setDepartment(filters.department || "");
      setSemester(filters.semester ? String(filters.semester) : "");
      setSort({ key: "", direction: "asc" });
    }
  };

  if (authLoading) {
    return <main className="auth-loading"><div className="auth-loader-mark"><GraduationCap size={21} /></div><div className="auth-loader-line" /><span>Loading...</span></main>;
  }
  if (!admin) return <LoginPage onLogin={handleLogin} error={loginError} loading={loginLoading} />;

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} onNavigate={navigate} onLogout={handleLogout} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="main-shell">
        <DashboardHeader admin={admin} onMenuClick={() => setSidebarOpen(true)} />
        {notice && <div className="notice-banner" role="status"><span>{notice.message}</span><button type="button" onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15} /></button></div>}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeView === "overview" ? (
              <DashboardOverview
                stats={stats}
                allStudents={allStudents}
                loading={statsLoading || studentsLoading}
                onAdd={openAdd}
                onBrowse={() => navigate("students")}
              />
            ) : activeView === "students" ? (
              <StudentDirectory
                students={students}
                allStudents={allStudents}
                loading={studentsLoading}
                query={search}
                setQuery={setSearch}
                department={department}
                setDepartment={setDepartment}
                semester={semester}
                setSemester={setSemester}
                sort={sort}
                setSort={setSort}
                onAdd={openAdd}
                onExport={handleExportStudents}
                onView={(student) => setDetailStudent(student)}
                onEdit={(student) => setDialogStudent({ ...student })}
                onDelete={(student) => setDeleteStudentTarget(student)}
                toast={null}
              />
            ) : activeView === "departments" ? (
              <DepartmentsPage
                students={allStudents}
                dataStatus={allStudentsStatus}
                onSelectDepartment={(name) => navigate("students", { department: name })}
              />
            ) : (
              <SemestersPage
                students={allStudents}
                dataStatus={allStudentsStatus}
                onSelectSemester={(value) => navigate("students", { semester: value })}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      {dialogStudent && <StudentDialog student={dialogStudent} onClose={() => !saving && setDialogStudent(null)} onSave={handleSaveStudent} saving={saving} />}
      {detailStudent && <StudentDetailsDialog student={detailStudent} onClose={() => setDetailStudent(null)} />}
      {deleteStudentTarget && <DeleteDialog student={deleteStudentTarget} onClose={() => !deleting && setDeleteStudentTarget(null)} onConfirm={handleDeleteStudent} deleting={deleting} />}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
