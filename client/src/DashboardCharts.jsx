import { useMemo, useState } from "react";
import { Building2, Layers3 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const CHART_COLORS = ["#641E32", "#C5A46D", "#849783", "#B8757C", "#421321", "#AF7B5B", "#A79A78", "#6F806D"];

function formatStudentCount(value) {
  const count = Number(value);
  return `${count.toLocaleString()} ${count === 1 ? "student" : "students"}`;
}

function ChartTooltip({ active, payload, label, prefix = "" }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const value = item.value ?? item.payload?.count ?? 0;
  const name = item.payload?.name || item.payload?.department || (label ? `${prefix}${label}` : item.name);
  return (
    <div className="chart-tooltip">
      <span className="tooltip-name">{name}</span>
      <strong>{formatStudentCount(value)}</strong>
    </div>
  );
}

function DepartmentChart({ departments, total, loading }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const reducedMotion = useReducedMotion();
  const data = useMemo(() => (departments || [])
    .map((item) => ({
      name: item.department || item.name || "Other",
      value: Number(item.count ?? item.total ?? 0),
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value), [departments]);

  return (
    <motion.section
      className="panel chart-panel"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: reducedMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="panel-heading">
        <div><span className="eyebrow">DISTRIBUTION</span><h2>By department</h2></div>
        <span className="panel-chip"><Building2 size={13} /> {data.length} departments</span>
      </div>
      {loading ? <div className="skeleton chart-skeleton" /> : total === 0 || data.length === 0 ? (
        <div className="chart-empty"><div className="empty-chart-icon"><Building2 size={20} /></div><strong>No department data yet</strong><span>Student distribution will appear here.</span></div>
      ) : (
        <div className="department-chart-content" role="group" aria-label="Student distribution by department">
          <div className="pie-wrap">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={69}
                  outerRadius={98}
                  paddingAngle={3}
                  stroke="none"
                  animationDuration={reducedMotion ? 0 : 700}
                  animationEasing="ease-out"
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                      opacity={activeIndex === null || activeIndex === index ? 1 : 0.36}
                      onMouseEnter={() => setActiveIndex(index)}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-center" aria-label={`${formatStudentCount(total)} total`}>
              <span>TOTAL STUDENTS</span><strong>{total.toLocaleString()}</strong>
            </div>
          </div>
          <div className="chart-legend" role="list" aria-label="Department student counts">
            {data.slice(0, 6).map((item, index) => (
              <div
                className="legend-row"
                key={item.name}
                role="listitem"
                tabIndex={0}
                aria-label={`${item.name}: ${formatStudentCount(item.value)}, ${total ? Math.round((item.value / total) * 100) : 0}%`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
              >
                <span className="legend-swatch" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                <span className="legend-name" title={item.name}>{item.name}</span>
                <strong>{item.value.toLocaleString()}</strong>
                <small>{total ? `${Math.round((item.value / total) * 100)}%` : "0%"}</small>
              </div>
            ))}
            {data.length > 6 && <span className="legend-more">+{data.length - 6} more departments</span>}
          </div>
        </div>
      )}
    </motion.section>
  );
}

function SemesterChart({ students, loading }) {
  const reducedMotion = useReducedMotion();
  const data = useMemo(() => {
    const counts = new Map(SEMESTERS.map((semester) => [semester, 0]));
    (students || []).forEach((student) => {
      const semester = Number(student.semester);
      if (counts.has(semester)) counts.set(semester, counts.get(semester) + 1);
    });
    return Array.from(counts, ([semester, count]) => ({ semester, count }));
  }, [students]);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <motion.section
      className="panel chart-panel semester-panel"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: reducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="panel-heading">
        <div><span className="eyebrow">ENROLLMENT</span><h2>By semester</h2></div>
        <span className="panel-chip"><Layers3 size={13} /> {SEMESTERS.length} semesters</span>
      </div>
      {loading ? <div className="skeleton chart-skeleton" /> : total === 0 ? (
        <div className="chart-empty"><div className="empty-chart-icon"><Layers3 size={20} /></div><strong>No enrollment data yet</strong><span>Add student records to see the semester breakdown.</span></div>
      ) : (
        <div
          className="semester-chart-wrap"
          role="group"
          aria-label={`Student enrollment by semester. ${data.map(({ semester, count }) => `Semester ${semester}: ${formatStudentCount(count)}`).join(". ")}`}
        >
          <ResponsiveContainer width="100%" height={232}>
            <BarChart data={data} margin={{ top: 16, right: 7, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="semesterBars" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C5A46D" />
                  <stop offset="100%" stopColor="#9B7748" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(66,19,33,.1)" />
              <XAxis dataKey="semester" tickFormatter={(value) => `S${value}`} axisLine={false} tickLine={false} tick={{ fill: "#817A78", fontSize: 11 }} dy={9} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#817A78", fontSize: 10 }} />
              <Tooltip content={<ChartTooltip prefix="Semester " />} cursor={{ fill: "rgba(197,164,109,.12)" }} />
              <Bar dataKey="count" name="Students" fill="url(#semesterBars)" radius={[5, 5, 1, 1]} maxBarSize={28} animationDuration={reducedMotion ? 0 : 850} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
          <div className="semester-chart-note"><span><i /> Student records by semester</span><strong>{total.toLocaleString()} total</strong></div>
        </div>
      )}
    </motion.section>
  );
}

export default function DashboardCharts({ departments, total, students, loading }) {
  return (
    <div className="analytics-grid">
      <DepartmentChart departments={departments} total={total} loading={loading} />
      <SemesterChart students={students} loading={loading} />
    </div>
  );
}
