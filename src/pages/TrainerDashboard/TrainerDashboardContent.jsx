import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Dropdown, Button, Modal, Form, Alert } from "react-bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainer CSS/TDContent.css";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import {
  fetchTrainerDashboard,
  fetchRecentActivity,
  fetchLMSEngagement,
  sendTrainerNotification,
  fetchTrainerCourseProgress,
  fetchLessons,
  fetchTrainerLessonProgress
} from "../../api/trainerAPIservice";
import { logout } from "../../api/apiservice";
import { API_BASE } from "../../api/config";
import logoSO from "../../assets/logo1.png";
import "../../index.css";
import { mediaUrl } from "../../api/traineeAPIservice";
import {
  Megaphone, FilePlus2, Users, Library, GraduationCap, ArrowLeft, LogIn, ClipboardCheck, CheckCircle2,
  MessageCircleQuestion, Activity, ChevronRight,
} from "lucide-react";
import {
  PageHeader, Panel, Badge, Button as UiButton, EmptyState, InlineError, KpiStrip, KpiCell, ActivitySection, ProgressBar, Skeleton,
} from "../../components/ui";
import { useChartColors, baseChartOptions } from "../../theme/chartColors";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// ---- helpers ---------------------------------------------------
const getISO = (row) => row?.login_datetime || row?.login_date || "";
const toYyyyMm = (iso) => (iso ? (iso.split("T")[0] || "").slice(0, 7) : "");
const toYyyyMmDd = (iso) => (iso ? (iso.split("T")[0] || iso).slice(0, 10) : "");


const normalizeRows = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

// ---- small modal for courses ----
const CourseModal = ({ show, handleClose, courses }) => (
  <Modal show={show} onHide={handleClose}>
    <Modal.Header closeButton>
      <Modal.Title>Courses</Modal.Title>
    </Modal.Header>
    <Modal.Body>
      {courses.length > 0 ? (
        <ul>
          {courses.map((course) => (
            <li key={course.course_id}>
              {course.course_name} ({course.department}, {course.is_approved ? "Approved" : "Pending"})
            </li>
          ))}
        </ul>
      ) : (
        <p>No courses found.</p>
      )}
    </Modal.Body>
    <Modal.Footer>
      <Button variant="secondary" onClick={handleClose}>Close</Button>
    </Modal.Footer>
  </Modal>
);

const TeacherDashboardContent = ({ onNavigate }) => {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState("");
  const [availableMonths, setAvailableMonths] = useState([]);
  const [lmsEngagementData, setLmsEngagementData] = useState([]);

  const [showModal, setShowModal] = useState(false);

  const [traineeCount, setTraineeCount] = useState(0);
  const [activeLearnerCount, setActiveLearnerCount] = useState(0);
  const [courseCount, setCourseCount] = useState(0);
  const [courses, setCourses] = useState([]);
  const [teacherName, setTeacherName] = useState("");
  const [profilePic, setProfilePic] = useState(""); // final resolved URL via mediaUrl

  // --- mini trainer progress state ---
  const [tpLoading, setTpLoading] = useState(true);
  const [tpError, setTpError] = useState("");
  const [tpOverall, setTpOverall] = useState({ total: 0, done: 0, pct: 0 });
  const [tpCourses, setTpCourses] = useState([]); // [{id, code, name, percent, total_lessons, completed_lessons}]


  const [recentActivityData, setRecentActivityData] = useState({
    recent_logins: [],
    recent_homework_submissions: [],
    recent_uploads: [],
  });

  const [activeLearners, setActiveLearners] = useState([]);
  const [showActiveLearnersModal, setShowActiveLearnersModal] = useState(false);
  const [showActiveLearnersPage, setShowActiveLearnersPage] = useState(false);

  const username = localStorage.getItem("username") || "";

  // ---- Send modal state ----
  const initialForm = {
    subject: "",
    message: "",
    link: "",
    notification_type: "info",
    mode: "group",
    audience: "both", // employee+trainee
    department: "",
    usernames: "",
  };

  const [showSendModal, setShowSendModal] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [responseMsg, setResponseMsg] = useState(null);
  const [sending, setSending] = useState(false);

  const toArray = (d) =>
  Array.isArray(d) ? d :
  Array.isArray(d?.results) ? d.results :
  Array.isArray(d?.data) ? d.data : [];

  const toInt = (v) => {
    const n = Number(v);
    return Number.isInteger(n) ? n : null;
  };

  const getLessonPk = (obj) =>
    toInt(obj?.lessonId) ??
    toInt(obj?.lesson_id) ??
    toInt(obj?.lesson) ??
    toInt(obj?.db_id) ??
    toInt(obj?.id);

  const getCourseIdFromLesson = (l) =>
    toInt(l?.courseId) ?? toInt(l?.course) ?? toInt(l?.course_id);

  // Dashboard header info
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const result = await fetchTrainerDashboard(username);
        if (result.success) {
          const data = result.data;

          setTraineeCount(data.trainee_count ?? 0);
          setActiveLearnerCount(data.active_count ?? 0);
          setCourseCount(data.course_count ?? 0);

          setTeacherName(
            data.profile?.profile?.name ||
              data.profile?.name ||
              data.profile?.profile?.full_name ||
              ""
          );
          setCourses(data.courses || []);

          // Resolve trainer profile picture -> mediaUrl
          const rawPic =
            data.profile?.profile?.profile_picture ||
            data.profile?.profile_picture ||
            data.profile_picture ||
            "";
          setProfilePic(mediaUrl(rawPic) || "");

          // Active users
          setActiveLearners(
            (data.active_users || []).map((user) => ({
              id: user.id,
              username: user.username,
              full_name: user.full_name || user.profile?.name || "",
              email: user.email,
              profile_type: user.profile_type || user.profile?.profile_type || "Unknown",
              department: user.department || user.profile?.department || "",
            }))
          );
        } else {
          console.error("fetchTrainerDashboard error:", result.error);
        }
      } catch (e) {
        console.error("fetchTrainerDashboard failed:", e);
      }
    };
    if (username) loadDashboard();
  }, [username]);

  useEffect(() => {
    const loadMiniProgress = async () => {
      try {
        setTpLoading(true);
        setTpError("");

        // Step 1: Try getting the direct per-course summary
        const res = await fetchTrainerCourseProgress();
        const rows = res.success
          ? Array.isArray(res.data?.results)
            ? res.data.results
            : Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data)
            ? res.data
            : []
          : [];

        let mapped = rows
          .map((r) => ({
            id: r.course_id ?? r.id,
            code: r.course_code ?? r.code ?? "",
            name: r.course_name ?? r.name ?? "—",
            percent: Math.round(r.percent ?? r.completion ?? 0),
            total: r.total_lessons ?? r.total ?? 0,
            done: r.completed_lessons ?? r.done ?? 0,
          }))
          .filter((r) => r.id != null);

        // Step 2: Fallback — derive progress if API returned empty or missing data
        if (!mapped.length) {
          const [lessonsRes, progressRes] = await Promise.all([
            fetchLessons(),
            fetchTrainerLessonProgress(),
          ]);

          const toArray = (d) =>
            Array.isArray(d)
              ? d
              : Array.isArray(d?.results)
              ? d.results
              : Array.isArray(d?.data)
              ? d.data
              : [];

          const lessons = lessonsRes.success ? toArray(lessonsRes.data) : [];
          const progress = progressRes.success ? toArray(progressRes.data) : [];

          // Map: lessonId → status
          const getLessonPk = (obj) =>
            Number(obj?.lessonId) ||
            Number(obj?.lesson_id) ||
            Number(obj?.lesson) ||
            Number(obj?.db_id) ||
            Number(obj?.id);
          const getCourseIdFromLesson = (l) =>
            Number(l?.courseId) || Number(l?.course) || Number(l?.course_id);

          const pByLesson = new Map();
          for (const p of progress) {
            const lid = getLessonPk(p);
            if (lid) pByLesson.set(lid, (p.status || "").toLowerCase());
          }

          // Group lessons by course
          const byCourse = new Map();
          for (const L of lessons) {
            const cid = getCourseIdFromLesson(L);
            if (!cid) continue;
            const lid = getLessonPk(L);
            const status = pByLesson.get(lid) || "not_started";

            const rec = byCourse.get(cid) || {
              id: cid,
              code: L.course_code || "",
              name: L.courseName || L.course_name || "—",
              total: 0,
              done: 0,
            };
            rec.total += 1;
            if (status === "completed") rec.done += 1;
            byCourse.set(cid, rec);
          }

          mapped = Array.from(byCourse.values()).map((c) => ({
            ...c,
            percent: c.total ? Math.round((c.done / c.total) * 100) : 0,
          }));
        }

        // Step 3: Compute overall stats
        const total = mapped.reduce((a, c) => a + (c.total || 0), 0);
        const done = mapped.reduce((a, c) => a + (c.done || 0), 0);
        const pct = total ? Math.round((done / total) * 100) : 0;

        mapped.sort(
          (a, b) =>
            b.percent - a.percent ||
            String(a.name).localeCompare(String(b.name))
        );

        setTpOverall({ total, done, pct });
        setTpCourses(mapped);
      } catch (e) {
        console.error(e);
        setTpError("Could not load trainer progress.");
      } finally {
        setTpLoading(false);
      }
    };

    loadMiniProgress();
  }, []);


  const CHART_HEIGHT = 180; // tune: 150–220

  // LMS Engagement
  useEffect(() => {
    const loadAll = async () => {
      const res = await fetchLMSEngagement({});
      if (res.success) {
        const rows = normalizeRows(res.data);
        const months = Array.from(
          new Set(rows.map((r) => toYyyyMm(getISO(r))).filter(Boolean))
        ).sort();
        setAvailableMonths(months);

        const latest = months[months.length - 1] || "";
        setSelectedMonth(latest);
        setLmsEngagementData(rows.filter((r) => toYyyyMm(getISO(r)) === latest));
      } else {
        console.error("fetchLMSEngagement(all) error:", res.error);
        setAvailableMonths([]);
        setSelectedMonth("");
        setLmsEngagementData([]);
      }
    };
    loadAll();
  }, []);

  useEffect(() => {
    const loadMonth = async () => {
      if (!selectedMonth) return;
      const res = await fetchLMSEngagement({ month: selectedMonth });
      if (res.success) {
        setLmsEngagementData(normalizeRows(res.data));
      } else {
        console.error("fetchLMSEngagement(month) error:", res.error);
        setLmsEngagementData([]);
      }
    };
    loadMonth();
  }, [selectedMonth]);

  // Recent activities
  useEffect(() => {
    const loadRecent = async () => {
      try {
        const result = await fetchRecentActivity();
        if (result.success) {
          setRecentActivityData(result.data.recent_activity);
        } else {
          console.error("fetchRecentActivity error:", result.error);
        }
      } catch (e) {
        console.error("fetchRecentActivity failed:", e);
      }
    };
    loadRecent();
  }, []);

  const handleActiveLearnersClick = () => setShowActiveLearnersPage(true);
  const handleBackToDashboard = () => setShowActiveLearnersPage(false);

  const handleLogout = async () => {
    try {
      const result = await logout();
      if (result.success) {
        alert("Logged out successfully!");
        window.location.href = "/login";
      } else {
        alert(result.error);
      }
    } catch {
      alert("An error occurred while logging out.");
    }
  };

  // ---------- Send handlers ----------
  const handleChange = (e) =>
    setFormData((s) => ({ ...s, [e.target.name]: e.target.value }));

  const closeAndReset = () => {
    setShowSendModal(false);
    setFormData(initialForm);
    setResponseMsg(null);
  };

  const buildPayload = () => {
    const payload = {
      subject: formData.subject.trim(),
      message: formData.message.trim(),
      link: formData.link.trim() || undefined,
      notification_type: formData.notification_type,
      mode: formData.mode,
    };

    if (formData.mode === "group") {
      payload.audience = formData.audience; // trainee | employee | trainer | both | all
      // department only if employees are in scope
      const includesEmployees = ["employee", "both", "all"].includes(formData.audience);
      if (includesEmployees) {
        payload.department = formData.department.trim() || undefined;
      }
    } else {
      // individual mode
      payload.usernames = (formData.usernames || "")
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);
    }
    return payload;
  };

  const validate = () => {
    if (!formData.subject.trim()) return "Subject is required.";
    if (!formData.message.trim()) return "Message is required.";
    if (formData.mode === "individual") {
      const list = (formData.usernames || "")
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);
      if (!list.length) return "Provide at least one username for Individual mode.";
    }
    return null;
  };

  const firstError = (errObj) => {
    if (!errObj || typeof errObj === "string") return errObj;
    const parts = [];
    Object.entries(errObj).forEach(([k, v]) => {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(", ")}`);
      else if (typeof v === "string") parts.push(`${k}: ${v}`);
    });
    return parts.join(" • ");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponseMsg(null);
    const v = validate();
    if (v) {
      setResponseMsg({ type: "danger", text: v });
      return;
    }
    setSending(true);
    try {
      const { success, data, error } = await sendTrainerNotification(buildPayload());
      if (success) {
        setResponseMsg({ type: "success", text: data?.message || "Notification sent." });
        setFormData(initialForm);
      } else {
        setResponseMsg({
          type: "danger",
          text: firstError(error) || "Failed to send notification.",
        });
      }
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => window.dispatchEvent(new Event("resize")), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    // reflow once the grid/sidebars finish sizing
    const t1 = setTimeout(() => window.dispatchEvent(new Event("resize")), 50);
    const t2 = setTimeout(() => window.dispatchEvent(new Event("resize")), 300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);


  // department field enabled only if group mode and audience includes employees
  const deptDisabled =
    formData.mode !== "group" || !["employee", "both", "all"].includes(formData.audience);

  // Build chart series for selectedMonth
  const buildEngagementSeries = (rows = [], month = "") => {
    if (!Array.isArray(rows) || !month) return { labels: [], data: [] };
    const byDay = rows.reduce((acc, r) => {
      const day = toYyyyMmDd(getISO(r));
      if (!day || !day.startsWith(month)) return acc;
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {});
    const labels = Object.keys(byDay).sort();
    const data = labels.map((d) => byDay[d]);
    return { labels, data };
  };

  const { labels, data } = buildEngagementSeries(lmsEngagementData, selectedMonth);

  const chartColors = useChartColors();
  const lineChartData = {
    labels,
    datasets: [
      {
        label: `Engagement Count (${selectedMonth || "—"})`,
        data,
        borderColor: chartColors.primary,
        backgroundColor: `${chartColors.primary}1F`,
        pointBackgroundColor: chartColors.primary,
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        cubicInterpolationMode: "monotone",
        pointRadius: 3,
      },
    ],
  };

  const baseOpts = baseChartOptions(chartColors);
  const axisTitle = (text) => ({ display: true, text, color: chartColors.muted, font: { family: "Inter", size: 11, weight: "500" } });
  const lineChartOptions = {
    ...baseOpts,
    layout: { padding: 0 },
    plugins: {
      ...baseOpts.plugins,
      tooltip: { ...baseOpts.plugins.tooltip, mode: "index", intersect: false },
    },
    elements: { line: { tension: 0.35 }, point: { radius: 0 } },
    scales: {
      x: { ...baseOpts.scales.x, ticks: { ...baseOpts.scales.x.ticks, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, title: axisTitle("Date") },
      y: { ...baseOpts.scales.y, beginAtZero: true, ticks: { ...baseOpts.scales.y.ticks, maxTicksLimit: 4 }, title: axisTitle("Count") },
    },
  };

  const processRecentLoginsData = (loginsData) => {
    const byDate = (loginsData || []).reduce((acc, login) => {
      const date = login.login_date;
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});
    const labels = Object.keys(byDate).sort().slice(-5);
    return { labels, data: labels.map((d) => byDate[d]) };
  };

  const processRecentHomeworkData = (homeworkData) => {
    const byDate = (homeworkData || []).reduce((acc, hw) => {
      const date = hw.last_updated.split("T")[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});
    const labels = Object.keys(byDate).sort().slice(-5);
    return { labels, data: labels.map((d) => byDate[d]) };
  };

  const recentLoginsChartData = processRecentLoginsData(recentActivityData?.recent_logins);
  const recentHomeworkChartData = processRecentHomeworkData(
    recentActivityData?.recent_homework_submissions
  );

  const recentLoginsChartConfig = {
    labels: recentLoginsChartData.labels,
    datasets: [
      {
        label: "Recent Logins",
        data: recentLoginsChartData.data,
        borderColor: "rgba(153, 102, 255, 1)",
        backgroundColor: "rgba(153, 102, 255, 0.2)",
        fill: true,
      },
    ],
  };

  const recentHomeworkChartConfig = {
    labels: recentHomeworkChartData.labels,
    datasets: [
      {
        label: "Recent Homework Submissions",
        data: recentHomeworkChartData.data,
        borderColor: "rgba(75, 192, 192, 1)",
        backgroundColor: "rgba(75, 192, 192, 0.2)",
        fill: true,
      },
    ],
  };

  const notices = [
    { id: 1, message: "Upcoming training session on August 30, 2025.", date: "2025-08-27" },
    { id: 2, message: "Deadline for homework submission extended to September 5, 2025.", date: "2025-08-27" },
    { id: 3, message: "New course materials uploaded for review.", date: "2025-08-26" },
  ];

  const getInitials = (name) => {
    if (!name) return "U";
    const names = name.trim().split(" ");
    let initials = names[0][0].toUpperCase();
    if (names.length > 1) initials += names[names.length - 1][0].toUpperCase();
    return initials;
  };

  return (
    <div className="ui-scope">
      {/* Active Learners Modal */}
      <Modal show={showActiveLearnersModal} onHide={() => setShowActiveLearnersModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Active Learners</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {activeLearners.length > 0 ? (
            <ul>
              {activeLearners.map((learner) => (
                <li key={learner.id}>
                  {learner.name} ({learner.username}, {learner.profile_type}, {learner.department})
                </li>
              ))}
            </ul>
          ) : (
            <p>No active learners found.</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowActiveLearnersModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* Course Modal */}
      <CourseModal show={showModal} handleClose={() => setShowModal(false)} courses={courses} />

      {/* Main cards / chart */}
      {showActiveLearnersPage ? (
        <>
          <PageHeader
            title="Active Learners"
            description={`${activeLearners.length} active ${activeLearners.length === 1 ? "learner" : "learners"}`}
            actions={
              <UiButton onClick={handleBackToDashboard}>
                <ArrowLeft size={15} aria-hidden="true" /> Back
              </UiButton>
            }
          />
          <Panel>
            {activeLearners.length > 0 ? (
              <div className="ui-scroll ui:overflow-x-auto">
                <table className="ui:w-full ui:min-w-[720px] ui:border-collapse ui:text-left ui:text-[13.5px]">
                  <thead>
                    <tr className="ui:bg-brand">
                      {["Username", "Full Name", "Email", "Profile Type", "Department"].map((h) => (
                        <th key={h} className="ui:px-5 ui:py-2.5 ui:text-[11.5px] ui:font-semibold ui:uppercase ui:tracking-[0.04em] ui:text-on-brand">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="ui:divide-y ui:divide-line">
                    {activeLearners.map((learner) => (
                      <tr key={learner.id} className="ui:transition-colors ui:hover:bg-hover">
                        <td className="ui:px-5 ui:py-3 ui:font-medium ui:text-fg">{learner.username}</td>
                        <td className="ui:px-5 ui:py-3 ui:text-fg">{learner.full_name}</td>
                        <td className="ui:px-5 ui:py-3 ui:text-muted">{learner.email}</td>
                        <td className="ui:px-5 ui:py-3"><Badge tone="primary">{learner.profile_type}</Badge></td>
                        <td className="ui:px-5 ui:py-3 ui:text-muted">{learner.department}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={Users} title="No active learners found." />
            )}
          </Panel>
        </>
      ) : (
        <>
          <PageHeader
            title={`Hi, ${teacherName}`}
            actionsClassName="ui:hidden ui:md:flex"
            description="Here's how your learners are doing."
            actions={
              profilePic ? (
                <img
                  src={profilePic}
                  alt="Profile"
                  onError={() => setProfilePic("")} // if 404, show initials
                  className="ui:size-11 ui:rounded-full ui:object-cover ui:ring-1 ui:ring-line"
                />
              ) : (
                <div className="ui:grid ui:size-11 ui:place-items-center ui:rounded-full ui:bg-primary-soft ui:text-[14px] ui:font-semibold ui:text-primary-text" aria-hidden="true">
                  {getInitials(teacherName)}
                </div>
              )
            }
          />

          {/* KPIs */}
          <KpiStrip className="ui:mb-5 ui:md:grid-cols-3">
            <KpiCell icon={Users} label="Active Learners" value={activeLearnerCount} onClick={() => setShowActiveLearnersPage(true)} actionLabel="View" />
            <KpiCell icon={Library} label="Courses" value={courseCount} onClick={() => setShowModal(true)} actionLabel="View" />
            <KpiCell icon={GraduationCap} label="Total Trainees" value={traineeCount} onClick={() => onNavigate && onNavigate("trainees")} actionLabel="Open" />
          </KpiStrip>

          <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5">
              <Panel
                title="LMS Engagement"
                description="Logins by day"
                actions={
                  <Dropdown align="end">
                    <Dropdown.Toggle variant="light" size="sm" id="dropdown-basic" className="ui:min-w-[110px]">
                      {selectedMonth || "Select month"}
                    </Dropdown.Toggle>
                    <Dropdown.Menu>
                      {availableMonths.length ? (
                        availableMonths.map((m) => (
                          <Dropdown.Item key={m} onClick={() => setSelectedMonth(m)}>
                            {m}
                          </Dropdown.Item>
                        ))
                      ) : (
                        <Dropdown.Item disabled>No data</Dropdown.Item>
                      )}
                    </Dropdown.Menu>
                  </Dropdown>
                }
              >
                <div className="ui:h-[300px] ui:p-5">
                  <Line data={lineChartData} options={lineChartOptions} />
                </div>
              </Panel>

              {/* --- Recent Activities (same as Admin) --- */}
              <Panel title="Recent Activities">
                <div className="ui:grid ui:grid-cols-1 ui:gap-4 ui:p-5 ui:md:grid-cols-2">
                  <ActivitySection
                    icon={LogIn}
                    title="Logins"
                    items={recentActivityData?.recent_logins || []}
                    empty="No recent logins"
                    render={(l) => (
                      <>
                        <span className="ui:font-medium">{l.login_username || "User"}</span>
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {l.login_date || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={ClipboardCheck}
                    title="Assessment Submissions"
                    items={recentActivityData?.recent_homework_submissions || []}
                    empty="No recent submissions"
                    render={(h) => (
                      <>
                        <span className="ui:font-medium">{h.username || h.user || "Unknown"}</span>: {h.quiz_name || h.quiz__quiz_name || "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {h.submission_date || h.last_updated?.split?.("T")[0] || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={CheckCircle2}
                    title="Lesson Completions"
                    items={recentActivityData?.recent_completions || []}
                    empty="No recent completions"
                    render={(c) => (
                      <>
                        <span className="ui:font-medium">{c.username || c.user || "Unknown"}</span> completed {c.lesson_name || "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {c.completed_date || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={MessageCircleQuestion}
                    title="Queries Raised"
                    items={recentActivityData?.recent_queries || []}
                    empty="No recent queries"
                    render={(q) => (
                      <>
                        <span className="ui:font-medium">{q.username || q.user || "Unknown"}</span>: {q.question ? `${q.question.slice(0, 30)}…` : "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {q.created_date || "N/A"}</span>
                      </>
                    )}
                  />
                </div>
              </Panel>
            </div>

            <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5">
              {/* ------- Quick Activities (two cards) ------- */}
              <Panel title="Quick Activities">
                <div className="ui:grid ui:grid-cols-2 ui:gap-2 ui:p-4">
                  <button
                    type="button"
                    className="ui:flex ui:flex-col ui:items-start ui:gap-2 ui:rounded-control ui:border ui:border-line ui:p-3 ui:text-left ui:text-[13.5px] ui:font-medium ui:text-fg ui:transition-colors ui:hover:border-line-strong ui:hover:bg-hover"
                    onClick={() => setShowSendModal(true)}
                    aria-label="Push Notification"
                  >
                    <span className="ui:grid ui:size-8 ui:place-items-center ui:rounded-control ui:bg-primary-soft ui:text-primary-text">
                      <Megaphone size={16} aria-hidden="true" />
                    </span>
                    <span>Push Notification</span>
                  </button>

                  <button
                    type="button"
                    className="ui:flex ui:flex-col ui:items-start ui:gap-2 ui:rounded-control ui:border ui:border-line ui:p-3 ui:text-left ui:text-[13.5px] ui:font-medium ui:text-fg ui:transition-colors ui:hover:border-line-strong ui:hover:bg-hover"
                    onClick={() => { window.location.href = `${API_BASE}/admin/`; }}
                  >
                    <span className="ui:grid ui:size-8 ui:place-items-center ui:rounded-control ui:bg-primary-soft ui:text-primary-text">
                      <FilePlus2 size={16} aria-hidden="true" />
                    </span>
                    <span>Add Lesson</span>
                  </button>
                </div>
              </Panel>

              {/* ------- Trainer Course Progress (mini card) ------- */}
              <Panel
                title="Trainer Course Progress"
                actions={
                  <span title={`${tpOverall.done} of ${tpOverall.total} lessons`}>
                    <Badge tone="primary">Overall: <strong className="ui-num ui:font-semibold">{tpOverall.pct}%</strong></Badge>
                  </span>
                }
              >
                {tpLoading ? (
                  <div className="ui:flex ui:flex-col ui:gap-3 ui:p-5" aria-label="Loading…">
                    <Skeleton className="ui:h-4 ui:w-2/3" />
                    <Skeleton className="ui:h-2 ui:w-full" />
                    <Skeleton className="ui:h-4 ui:w-1/2" />
                  </div>
                ) : tpError ? (
                  <InlineError>{tpError}</InlineError>
                ) : !tpCourses.length ? (
                  <EmptyState icon={Activity} title="No course progress found." />
                ) : (
                  <ul className="ui:divide-y ui:divide-line">
                    {tpCourses.slice(0, 3).map((c) => (
                      <li key={c.id} className="ui:px-5 ui:py-3.5">
                        <div className="ui:flex ui:items-baseline ui:gap-2 ui:text-[13.5px]">
                          <span className="ui:shrink-0 ui:font-mono ui:text-[12px] ui:text-muted">{c.code || "—"}</span>
                          <span className="ui:truncate ui:font-medium ui:text-fg">{c.name}</span>
                        </div>
                        <ProgressBar value={Number(c.percent) || 0} label={`${c.name} progress`} className="ui:mt-2" />
                        <div className="ui:mt-1.5 ui:flex ui:justify-between ui:text-[12px]">
                          <span className="ui-num ui:font-medium ui:text-fg">{c.percent}%</span>
                          <span className="ui-num ui:text-muted">{c.done}/{c.total} lessons</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="ui:flex ui:justify-end ui:border-t ui:border-line ui:px-5 ui:py-3">
                  <UiButton
                    size="sm"
                    onClick={() => {
                      // open full TrainerProgress tab
                      localStorage.setItem("activeContent", "trainerProgress");
                      window.location.reload(); // simplest way to switch to the tab in your current setup
                    }}
                  >
                    View full progress <ChevronRight size={14} aria-hidden="true" />
                  </UiButton>
                </div>
              </Panel>

            </div>
          </div>
        </>
      )}

      {/* Send Modal */}
      <Modal show={showSendModal} onHide={closeAndReset} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>Trainer Notification</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {responseMsg && <Alert variant={responseMsg.type}>{responseMsg.text}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Subject</Form.Label>
              <Form.Control
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
                placeholder="e.g., Assessment Window"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Message</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="message"
                value={formData.message}
                onChange={handleChange}
                required
                placeholder="Write the notification message…"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Link (optional)</Form.Label>
              <Form.Control
                type="url"
                name="link"
                value={formData.link}
                onChange={handleChange}
                placeholder="https://…"
              />
            </Form.Group>

            <div className="row">
              <div className="col-md-4">
                <Form.Group className="mb-3">
                  <Form.Label>Notification Type</Form.Label>
                  <Form.Select
                    name="notification_type"
                    value={formData.notification_type}
                    onChange={handleChange}
                  >
                    <option value="info">Info</option>
                    <option value="module">Module</option>
                    <option value="assessment">Assessment</option>
                  </Form.Select>
                </Form.Group>
              </div>

              <div className="col-md-4">
                <Form.Group className="mb-3">
                  <Form.Label>Mode</Form.Label>
                  <Form.Select name="mode" value={formData.mode} onChange={handleChange}>
                    <option value="group">Group</option>
                    <option value="individual">Individual</option>
                  </Form.Select>
                </Form.Group>
              </div>

              <div className="col-md-4">
                <Form.Group className="mb-3">
                  <Form.Label>Audience</Form.Label>
                  <Form.Select
                    name="audience"
                    value={formData.audience}
                    onChange={handleChange}
                    disabled={formData.mode !== "group"}
                  >
                    <option value="trainee">Trainee</option>
                    <option value="employee">Employee</option>
                    <option value="trainer">Trainer</option>
                    <option value="both">Both (Emp+Trainee)</option>
                    <option value="all">All (Emp+Trainee+Trainer)</option>
                  </Form.Select>
                </Form.Group>
              </div>
            </div>

            {formData.mode === "group" && (
              <Form.Group className="mb-3">
                <Form.Label>Department (employees only, optional)</Form.Label>
                <Form.Control
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  disabled={deptDisabled}
                  placeholder={
                    deptDisabled
                      ? "Not applicable"
                      : "Leave blank to use trainer's department"
                  }
                />
              </Form.Group>
            )}

            {formData.mode === "individual" && (
              <Form.Group className="mb-3">
                <Form.Label>Usernames (comma-separated)</Form.Label>
                <Form.Control
                  type="text"
                  name="usernames"
                  value={formData.usernames}
                  onChange={handleChange}
                  placeholder="e.g., emp_riya, shahnawaz_786"
                  required
                />
              </Form.Group>
            )}

            <div className="d-flex justify-content-end">
              <Button variant="secondary" onClick={closeAndReset}>
                Cancel
              </Button>
              <Button type="submit" variant="success" className="ms-2" disabled={sending}>
                {sending ? "Sending..." : "Send"}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default TeacherDashboardContent;