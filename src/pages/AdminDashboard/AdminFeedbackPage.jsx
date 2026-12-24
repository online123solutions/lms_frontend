import React, { useEffect, useMemo, useState } from "react";
import { fetchTraineeFeedback } from "../../api/adminAPIservice";
import "../../utils/css/Admin CSS/admin-feedback.css";
import { Download, Filter, GraduationCap, HeartHandshake, MessageCircle } from "lucide-react";
import { PageHeader, Panel, Button as UiButton, InlineError, KpiStrip, KpiCell, fieldClass } from "../../components/ui";
import { DataTable, EmptyRow, TableLoading, SearchField, tdClass } from "../../components/ui/DataTable";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");

const AdminFeedbackPage = () => {
  const role = (localStorage.getItem("role") || "").toLowerCase();
  const [filters, setFilters] = useState({
    username: "",
    search: "",
    date_from: "",
    date_to: "",
    min_comm: "",
    max_comm: "",
    min_subj: "",
    max_subj: "",
    min_ment: "",
    max_ment: "",
  });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState(null);

  const isAdmin = role === "admin";

  const load = async () => {
    setLoading(true);
    setError(null);
    const clean = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== "" && v !== null && v !== undefined)
    );
    const res = await fetchTraineeFeedback(clean);
    if (res.success) setRows(res.data || []);
    else setError("Failed to load feedback. Check permissions or try again.");
    setLoading(false);
  };

  useEffect(() => { if (isAdmin) load(); }, []); // eslint-disable-line

  const averages = useMemo(() => {
    if (!rows.length) return { comm: 0, subj: 0, ment: 0 };
    const sum = rows.reduce((acc, r) => {
      acc.comm += Number(r.communication || 0);
      acc.subj += Number(r.subject_knowledge || 0);
      acc.ment += Number(r.mentorship || 0);
      return acc;
    }, { comm: 0, subj: 0, ment: 0 });
    const n = rows.length;
    const fix = (x) => (n ? (x / n).toFixed(2) : "0.00");
    return { comm: fix(sum.comm), subj: fix(sum.subj), ment: fix(sum.ment) };
  }, [rows]);

  const onChange = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  const exportCSV = () => {
    const header = [
      "Trainee",
      "Trainer",
      "Communication",
      "SubjectKnowledge",
      "Mentorship",
      "Comment",
      "CreatedAt",
    ];
    const lines = rows.map(r => {
      const trainerName = 
        r.trainer?.name || 
        r.trainer_name || 
        r.trainer?.username || 
        r.trainer_username ||
        r.trainer?.user?.name ||
        r.trainer?.user?.username ||
        "";
      return [
        r.trainee_username,
        trainerName,
        r.communication,
        r.subject_knowledge,
        r.mentorship,
        (r.custom_feedback || "").replace(/\n/g, " ").replace(/"/g, '""'),
        new Date(r.created_at).toLocaleString(),
      ];
    });
    const csv = [header, ...lines]
      .map(arr => arr.map(x => `"${x ?? ""}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url;
    a.download = `trainee_feedback_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div className="ui-scope">
        <Panel title="Access Denied">
          <p className="ui:px-5 ui:py-5 ui:text-[14px] ui:text-fg">You must be an <b>admin</b> to view trainee feedback.</p>
        </Panel>
      </div>
    );
  }

  const num = (id, label, key) => (
    <div>
      <label htmlFor={id} className="ui:mb-1 ui:block ui:text-[12px] ui:font-medium ui:text-muted">{label}</label>
      <input
        id={id}
        type="number"
        placeholder={label}
        className={`${fieldClass} ui:h-9 ui:text-[13.5px]`}
        value={filters[key]}
        onChange={(e) => onChange(key, e.target.value)}
      />
    </div>
  );

  return (
    <div className="ui-scope">
      <PageHeader
        title="All Trainee Feedback"
        description="Ratings trainees gave their trainers. Set filters and choose Apply."
        actions={
          <UiButton onClick={exportCSV}>
            <Download size={15} aria-hidden="true" /> Export CSV
          </UiButton>
        }
      />

      <KpiStrip className="ui:mb-4 ui:md:grid-cols-3">
        <KpiCell icon={MessageCircle} label="Avg Comm" value={averages.comm} />
        <KpiCell icon={GraduationCap} label="Avg Subject" value={averages.subj} />
        <KpiCell icon={HeartHandshake} label="Avg Mentorship" value={averages.ment} />
      </KpiStrip>

      <Panel>
        <div className="ui:border-b ui:border-line ui:p-4" role="group" aria-label="Feedback filters">
          <div className="ui:grid ui:gap-3 ui:sm:grid-cols-2 ui:lg:grid-cols-4">
            <SearchField id="afp-username" label="Username" className="ui:sm:w-full" placeholder="Username"
              value={filters.username} onChange={(e) => onChange("username", e.target.value)} />
            <SearchField id="afp-search" label="Search" className="ui:sm:w-full" placeholder="Search comments/username"
              value={filters.search} onChange={(e) => onChange("search", e.target.value)} />
            <div>
              <label htmlFor="afp-from" className="ui:mb-1 ui:block ui:text-[12px] ui:font-medium ui:text-muted">Date From</label>
              <input id="afp-from" type="date" className={`${fieldClass} ui:h-9 ui:text-[13.5px]`} value={filters.date_from}
                onChange={(e) => onChange("date_from", e.target.value)} title="Date From" />
            </div>
            <div>
              <label htmlFor="afp-to" className="ui:mb-1 ui:block ui:text-[12px] ui:font-medium ui:text-muted">Date To</label>
              <input id="afp-to" type="date" className={`${fieldClass} ui:h-9 ui:text-[13.5px]`} value={filters.date_to}
                onChange={(e) => onChange("date_to", e.target.value)} title="Date To" />
            </div>
          </div>
          <div className="ui:mt-3 ui:grid ui:grid-cols-2 ui:gap-3 ui:sm:grid-cols-3 ui:lg:grid-cols-6">
            {num("afp-min-comm", "Min Comm", "min_comm")}
            {num("afp-max-comm", "Max Comm", "max_comm")}
            {num("afp-min-subj", "Min Subject", "min_subj")}
            {num("afp-max-subj", "Max Subject", "max_subj")}
            {num("afp-min-ment", "Min Mentorship", "min_ment")}
            {num("afp-max-ment", "Max Mentorship", "max_ment")}
          </div>
          <div className="ui:mt-3 ui:flex ui:justify-end">
            <UiButton variant="primary" onClick={load}>
              <Filter size={14} aria-hidden="true" /> Apply
            </UiButton>
          </div>
        </div>

        {loading ? (
          <TableLoading />
        ) : error ? (
          <InlineError>{String(error)}</InlineError>
        ) : (
          <DataTable
            label="Trainee feedback"
            minWidth={900}
            headers={["Trainee", "Trainer", "Communication", "Subject Knowledge", "Mentorship", "Comment", "Created"]}
          >
            {rows.length === 0 ? (
              <EmptyRow colSpan={7}>No feedback found.</EmptyRow>
            ) : rows.map(r => {
              // Extract trainer name from various possible field structures
              const trainerName =
                r.trainer?.name ||
                r.trainer_name ||
                r.trainer?.username ||
                r.trainer_username ||
                r.trainer?.user?.name ||
                r.trainer?.user?.username ||
                "-";
              return (
                <tr key={r.id}>
                  <td className={`${tdMid} ui:font-medium`}>{r.trainee_username}</td>
                  <td className={tdMid}>{trainerName}</td>
                  <td className={`${tdMid} ui-num`}>{r.communication}</td>
                  <td className={`${tdMid} ui-num`}>{r.subject_knowledge}</td>
                  <td className={`${tdMid} ui-num`}>{r.mentorship}</td>
                  <td className={`${tdMid} ui:max-w-[320px] ui:truncate ui:text-muted`} title={r.custom_feedback || ""}>
                    {r.custom_feedback || "-"}
                  </td>
                  <td className={`${tdMid} ui:whitespace-nowrap ui:text-muted`}>{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </Panel>
    </div>
  );
};

export default AdminFeedbackPage;
