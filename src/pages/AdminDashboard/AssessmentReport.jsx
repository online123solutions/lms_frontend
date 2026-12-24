// src/pages/TrainerDashboard/TrainerAssessmentReports.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import "../../utils/css/Trainer CSS/TrainerAssessmentReports.css";
import { getQuizzes, getAssessmentReports, getPeopleBrief } from "../../api/apiservice";
import AttemptAnswers from "../../UIcomponents/common/AttemptAnswers";
import "../../utils/css/AttemptAnswers.css";
import { Download, RefreshCw, ChevronDown, BarChart3 } from "lucide-react";
import { PageHeader, Panel, Button as UiButton, EmptyState, Skeleton, InlineError } from "../../components/ui";
import { TableToolbar, FilterSelect, DataTable, tdClass } from "../../components/ui/DataTable";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");

const AUDIENCES = [
  { value: "trainee", label: "Trainee" },
  { value: "employee", label: "Employee" },
];

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function timeAgo(iso) {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleString();
}

function exportCSV(rows, filename = "assessment-results.csv") {
  if (!rows?.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(",")]
    .concat(rows.map((r) => headers.map((h) => esc(r[h])).join(",")))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const Avatar = ({ name = "", fallback = "U", src }) => {
  const initials =
    name
      ?.split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || fallback.toUpperCase();
  return src ? (
    <img className="av-img" src={src} alt={initials} />
  ) : (
    <div className="av">{initials}</div>
  );
};

export default function AdminAssessmentReports() {
  const [quizzes, setQuizzes] = useState([]);
  const [quizId, setQuizId] = useState("");
  const [audience, setAudience] = useState("trainee");

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [qLoading, setQLoading] = useState(false);
  const [error, setError] = useState("");

  const [showResults, setShowResults] = useState({}); 
  const [peopleMap, setPeopleMap] = useState({}); 
  const [review, setReview] = useState(null); // { reportId, username } whose answers are open
  const closeReview = useCallback(() => setReview(null), []);

  // Keep the table's score in sync after marking answers
  const updateRowScore = (reportId, username, score) =>
    setReports((rs) =>
      rs.map((rep) =>
        rep.id !== reportId
          ? rep
          : { ...rep, results: rep.results.map((row) => (row.username === username ? { ...row, score } : row)) }
      )
    );

  const normalizeQuizzes = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.results)) return data.results;
    if (Array.isArray(data.items)) return data.items;
    return [];
  };

  useEffect(() => {
    (async () => {
      setQLoading(true);
      setError("");
      try {
        const { success, data, error } = await getQuizzes();
        if (!success) throw error;
        const list = normalizeQuizzes(data);
        setQuizzes(list);
        if (list.length && list[0]?.id) setQuizId(String(list[0].id));
      } catch (e) {
        setError(typeof e === "string" ? e : e?.detail || e?.error || "Failed to load quizzes.");
      } finally {
        setQLoading(false);
      }
    })();
  }, []);

  const selectedQuiz = useMemo(
    () => quizzes.find((q) => String(q.id) === String(quizId)),
    [quizzes, quizId]
  );

  const usernameFromRow = (row) =>
    (row.employee_username || row.trainee_username || row.username || row.user || "").toLowerCase();

  const personFromRow = (row) => {
    const u = usernameFromRow(row);
    const p = peopleMap[u] || {};
    const display = p.full_name || p.name || u || "-";
    return {
      username: u,
      full_name: display,
      department: p.department || row.department || "-",
      designation: p.designation || p.title || row.designation || "-",
      avatar_url: p.avatar_url,
    };
  };

  const loadReports = async ({ doRefresh = true, doAutocreate = true } = {}) => {
    if (!quizId) return;
    setLoading(true);
    setError("");
    try {
      const data = await getAssessmentReports({
        quizId,
        audience,
        refresh: doRefresh,
        autocreate: doAutocreate,
      });
      const arr = Array.isArray(data) ? data : [];
      setReports(arr);

      // Get usernames to enrich with people brief (if available)
      const usernames = [
        ...new Set(
          arr.flatMap((r) => r?.results || []).map(usernameFromRow).filter(Boolean)
        ),
      ];
      if (usernames.length) {
        const mp = await getPeopleBrief(usernames);
        setPeopleMap(mp);
      } else {
        setPeopleMap({});
      }

      if (arr[0]?.id) setShowResults((s) => ({ ...s, [arr[0].id]: true }));
    } catch (e) {
      setError(e?.response?.data?.detail || e?.response?.data?.error || "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-load when quiz or audience changes (nice UX)
  useEffect(() => {
    setReview(null);
    if (quizId) loadReports({ doRefresh: true, doAutocreate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId, audience]);

  // Export CSV using enriched data
  const firstReport = reports?.[0];
  const flatResults = useMemo(() => {
    if (!firstReport?.results?.length) return [];
    return firstReport.results.map((r) => ({
        name: r.display_name || r.username || "-",
        username: r.username || "-",
        department: r.department || "-",
        designation: r.designation || "-",
        score: r.score ?? "",
        quiz_id: r.quiz,
        attempted_at: r.date_attempted || "",
    }));
    }, [firstReport]);

  // Helpers for metrics (handle employee/trainee naming)
  const totalOf = (r) => r.total_employee ?? r.total_trainee ?? r.total ?? 0;
  const attemptedOf = (r) => r.employee_attempted ?? r.trainee_attempted ?? r.attempted ?? 0;

  return (
    <div className="ui-scope">
      <PageHeader
        title="Assessment Reports"
        description="Quiz results by audience. Load / Refresh recalculates metrics; Fetch Only reads what is stored."
        actions={
          <UiButton disabled={!flatResults.length} onClick={() => exportCSV(flatResults, "assessment-results.csv")}>
            <Download size={16} aria-hidden="true" /> Export CSV
          </UiButton>
        }
      />

      <Panel>
        <TableToolbar>
          <FilterSelect id="ar-quiz" label="Quiz" className="ui:sm:w-72" value={quizId} onChange={(e) => setQuizId(e.target.value)} disabled={qLoading}>
            {!quizzes.length && <option value="">No quizzes available</option>}
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.quiz_name || q.name || `Quiz-${q.topic}`}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect id="ar-audience" label="Audience" className="ui:sm:w-40" value={audience} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </FilterSelect>
          <div className="ui:flex ui:gap-2">
            <UiButton
              variant="primary"
              onClick={() => loadReports({ doRefresh: true, doAutocreate: true })}
              disabled={loading || !quizId}
              title="Create missing reports and refresh metrics"
            >
              <RefreshCw size={15} aria-hidden="true" className={loading ? "ui:animate-spin" : ""} /> {loading ? "Loading..." : "Load / Refresh"}
            </UiButton>
            <UiButton
              onClick={() => loadReports({ doRefresh: false, doAutocreate: false })}
              disabled={loading || !quizId}
              title="Fetch without recompute"
            >
              Fetch Only
            </UiButton>
          </div>
        </TableToolbar>
        {error && <div className="ui:p-4"><InlineError>{error}</InlineError></div>}
      </Panel>

      <div className="ui:mt-4">
        {!reports.length && !loading ? (
          <Panel>
            <EmptyState icon={BarChart3} title={quizId ? "No reports yet. Click “Load / Refresh”." : "Pick a quiz to begin."} />
          </Panel>
        ) : (
          <div className="ui:flex ui:flex-col ui:gap-4">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="ui:h-40" />)
              : reports.map((r) => (
                  <Panel
                    key={r.id}
                    as="article"
                    title={selectedQuiz?.quiz_name || `Quiz #${r.quiz}`}
                    description={`${cap((r.report_type || "").replace("-", " "))} • ${cap(r.audience)} • ${timeAgo(r.last_updated)}`}
                  >
                    <dl className="ui:grid ui:grid-cols-2 ui:divide-line ui:border-b ui:border-line ui:md:grid-cols-4 ui:md:divide-x">
                      {[
                        ["Total", totalOf(r)],
                        ["Attempted", attemptedOf(r)],
                        ["Avg Score", r.average_score ?? 0],
                        ["Completion", `${(r.completion_rate ?? 0).toFixed(0)}%`],
                      ].map(([k, v]) => (
                        <div key={k} className="ui:px-5 ui:py-4">
                          <dt className="ui:text-[12.5px] ui:font-medium ui:text-muted">{k}</dt>
                          <dd className="ui-num ui:mt-1 ui:text-[22px] ui:font-semibold ui:leading-none ui:text-fg">{v}</dd>
                        </div>
                      ))}
                    </dl>

                    <div className="ui:px-5 ui:py-3">
                      <UiButton
                        variant="ghost"
                        size="sm"
                        aria-expanded={Boolean(showResults[r.id])}
                        onClick={() => setShowResults((s) => ({ ...s, [r.id]: !s[r.id] }))}
                      >
                        <ChevronDown size={15} aria-hidden="true" className={`ui:transition-transform ${showResults[r.id] ? "ui:rotate-180" : ""}`} />
                        {showResults[r.id] ? "Hide" : "Show"} Attempts ({r?.results?.length || 0})
                      </UiButton>
                    </div>

                    {showResults[r.id] && (
                      !r.results?.length ? (
                        <p className="ui:border-t ui:border-line ui:px-5 ui:py-6 ui:text-center ui:text-[13.5px] ui:text-muted">No attempts yet.</p>
                      ) : (
                        <DataTable label="Attempts" minWidth={760} headers={["User", "Department", "Designation", "Score", "Attempted", ""]}>
                          {r.results.map((row) => (
                            <tr key={row.id || `${row.username}-${row.quiz}`}>
                              <td className={tdMid}>
                                <div className="ui:flex ui:items-center ui:gap-3">
                                  <span className="ar-avatar" aria-hidden="true">
                                    {(row.display_name || row.username || "-").slice(0,1).toUpperCase()}
                                  </span>
                                  <div className="ui:min-w-0">
                                    <div className="ui:font-medium">{row.display_name || row.username || "-"}</div>
                                    <div className="ui:text-[12.5px] ui:text-muted">@{row.username}</div>
                                  </div>
                                </div>
                              </td>
                              <td className={tdMid}>{row.department || "-"}</td>
                              <td className={tdMid}>{row.designation || "-"}</td>
                              <td className={`${tdMid} ui-num ui:font-semibold`}>{row.score ?? "-"}</td>
                              <td className={`${tdMid} ui:whitespace-nowrap ui:text-muted`}>
                                {row.date_attempted
                                  ? new Date(row.date_attempted).toLocaleString()
                                  : "-"}
                              </td>
                              <td className={`${tdMid} ui:text-right`}>
                                <UiButton
                                  size="sm"
                                  disabled={!row.username}
                                  onClick={() => setReview({ reportId: r.id, username: row.username })}
                                >
                                  Review answers
                                </UiButton>
                              </td>
                            </tr>
                          ))}
                        </DataTable>
                      )
                    )}
                  </Panel>
                ))}
          </div>
        )}
      </div>

      {review && (
        <AttemptAnswers
          quizId={quizId}
          username={review.username}
          onClose={closeReview}
          onScoreChange={(score) => updateRowScore(review.reportId, review.username, score)}
        />
      )}
    </div>
  );
}
