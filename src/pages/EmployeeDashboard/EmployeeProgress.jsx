// src/components/trainee/TraineeProgress.jsx
import { useEffect, useState, useMemo } from "react";
import { getEmployeeProgress } from "../../api/employeeAPIservice";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainer CSS/Macroplanner.css"; // reuse header + table styles
import { BookOpen, Layers, CheckCircle2, Clock } from "lucide-react";
import { PageHeader, Panel, ProgressBar, Skeleton, InlineError, KpiStrip, KpiCell } from "../../components/ui";
import { TableToolbar, FilterSelect, DataTable, EmptyRow, tdClass } from "../../components/ui/DataTable";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");

export default function EmployeeProgress() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await getEmployeeProgress(); // ensure endpoint is correct
        setData(res);
      } catch (e) {
        setErr("Failed to load progress.");
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const subjects = useMemo(() => {
    if (!data?.subjects) return [];
    return subjectFilter
      ? data.subjects.filter((s) => String(s.subject_id) === subjectFilter)
      : data.subjects;
  }, [data, subjectFilter]);

  if (loading) {
    return (
      <div className="ui-scope">
        <PageHeader title="Progress" />
        <div className="ui:flex ui:flex-col ui:gap-4" aria-label="Loading">
          <Skeleton className="ui:h-24" />
          <Skeleton className="ui:h-64" />
        </div>
      </div>
    );
  }
  if (err) return <div className="ui-scope"><PageHeader title="Progress" /><InlineError>{err}</InlineError></div>;
  if (!data) return null;

  const totals = data.totals || {
    subjects_total: 0,
    lessons_total: 0,
    lessons_completed: 0,
    lessons_pending: 0,
    progress_pct: 0,
  };

  return (
    <div className="ui-scope">
      <PageHeader
        title="Progress"
        description="Lessons completed across your subjects."
        actions={
          <div className="ui:w-56">
            <div className="ui:flex ui:items-baseline ui:justify-between ui:text-[12.5px]">
              <span className="ui:font-medium ui:text-muted">Overall Progress</span>
              <span className="ui-num ui:text-[15px] ui:font-semibold ui:text-fg">{totals.progress_pct}%</span>
            </div>
            <ProgressBar value={totals.progress_pct} label="Overall Progress" className="ui:mt-1.5" />
          </div>
        }
      />

      <KpiStrip className="ui:mb-4 ui:grid-cols-2 ui:md:grid-cols-4">
        <KpiCell icon={BookOpen} label="Subjects" value={totals.subjects_total} />
        <KpiCell icon={Layers} label="Lessons" value={totals.lessons_total} />
        <KpiCell icon={CheckCircle2} label="Completed" value={totals.lessons_completed} />
        <KpiCell icon={Clock} label="Pending" value={totals.lessons_total - totals.lessons_completed} />
      </KpiStrip>

      <Panel>
        <TableToolbar count={subjects.length}>
          <FilterSelect id="progress-subject" label="Subject" className="ui:sm:w-72" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All Subjects</option>
            {data.subjects.map((s) => (
              <option key={s.subject_id} value={s.subject_id}>
                {s.subject_name}
              </option>
            ))}
          </FilterSelect>
        </TableToolbar>
        <DataTable label="Subject progress" minWidth={760} headers={["Subject", "Total", "Completed", "Pending", "Progress", "Last Completed"]}>
          {subjects.length ? (
            subjects.map((s) => (
              <tr key={s.subject_id}>
                <td className={`${tdMid} ui:font-medium`}>{s.subject_name}</td>
                <td className={`${tdMid} ui-num`}>{s.total_lessons}</td>
                <td className={`${tdMid} ui-num`}>{s.completed_lessons}</td>
                <td className={`${tdMid} ui-num`}>{s.pending_lessons}</td>
                <td className={`${tdMid} ui:w-[260px]`}>
                  <div className="ui:flex ui:items-center ui:gap-3">
                    <ProgressBar value={s.progress_pct} label={`${s.subject_name} progress`} className="ui:flex-1" />
                    <span className="ui-num ui:w-10 ui:text-right ui:text-[12.5px] ui:font-semibold">{s.progress_pct}%</span>
                  </div>
                </td>
                <td className={`${tdMid} ui:whitespace-nowrap ui:text-muted`}>
                  {s.last_completed_at
                    ? new Date(s.last_completed_at).toLocaleString()
                    : "-"}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={6}>No progress available for the selected subject.</EmptyRow>
          )}
        </DataTable>
      </Panel>
    </div>
  );
}
