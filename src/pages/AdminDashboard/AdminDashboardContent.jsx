import React, { useState, useEffect, Component } from "react";
import { Dropdown, Button, Modal, Form, InputGroup } from "react-bootstrap";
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
  Filler,
} from "chart.js";
import { fetchAdminDashboard, fetchLMSEngagement, fetchRecentActivity, fetchActiveUsers } from "../../api/adminAPIservice";
import { SearchField } from "../../components/ui/DataTable";
import { NotifyPager } from "../../components/notify/NotifyParts";
import useDebouncedValue from "../../utils/useDebouncedValue";
import { logout, changePassword } from "../../api/apiservice";
import { API_BASE } from "../../api/config";
import logoSO from "../../assets/logo1.png";
import { mediaUrl } from "../../api/traineeAPIservice";
import {
  BookPlus, Megaphone, FilePlus2, UserPlus, FileQuestion, Users, Library, GraduationCap, ArrowLeft,
  LogIn, ClipboardCheck, CheckCircle2, MessageCircleQuestion, Upload, Activity,
} from "lucide-react";
import { PageHeader, Panel, Badge, Button as UiButton, EmptyState, InlineError, KpiStrip, KpiCell, ActivitySection } from "../../components/ui";
import { useChartColors, baseChartOptions } from "../../theme/chartColors";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend,Filler);

// ---- Error Boundary ---------------------------------------------------
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error: error.message };
  }

  render() {
    if (this.state.error) {
      return <div role="alert" className="ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:px-5 ui:py-4 ui:text-[13.5px] ui:text-danger-text">Error: {this.state.error}</div>;
    }
    return this.props.children;
  }
}

// ---- Helpers ---------------------------------------------------
const getISO = (row) => row?.login_datetime || row?.login_date || row?.submission_date || row?.completed_date || row?.created_date || row?.upload_date || "";
const toYyyyMm = (iso) => (iso ? (iso.split("T")[0] || "").slice(0, 7) : "");
const toYyyyMmDd = (iso) => (iso ? (iso.split("T")[0] || iso).slice(0, 10) : "");

const normalizeRows = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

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

const AdminDashboardContent = () => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [availableMonths, setAvailableMonths] = useState([]);
  const [lmsEngagementData, setLmsEngagementData] = useState([]);
  const [lmsError, setLmsError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [traineeCount, setTraineeCount] = useState(0);
  const [activeLearnerCount, setActiveLearnerCount] = useState(0);
  const [courseCount, setCourseCount] = useState(0);
  const [courses, setCourses] = useState([]);
  const [teacherName, setTeacherName] = useState("");
  const [recentActivityData, setRecentActivityData] = useState({
    recent_logins: [],
    recent_homework_submissions: [],
    recent_completions: [],
    recent_queries: [],
    recent_uploads: [],
  });
  const [recentActivityError, setRecentActivityError] = useState(null);
  const [activeLearners, setActiveLearners] = useState([]);
  const [showActiveLearnersModal, setShowActiveLearnersModal] = useState(false);
  const [showActiveLearnersPage, setShowActiveLearnersPage] = useState(false);
  const [learnersPage, setLearnersPage] = useState(1);
  const [learnersCount, setLearnersCount] = useState(0);
  const [learnersHasNext, setLearnersHasNext] = useState(false);
  const [learnersSearch, setLearnersSearch] = useState("");
  const [learnersError, setLearnersError] = useState("");
  const debouncedLearnersSearch = useDebouncedValue(learnersSearch.trim());
  const [error, setError] = useState(null);

  // Change Password States
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changePasswordMessage, setChangePasswordMessage] = useState("");
  const [profilePic, setProfilePic] = useState(""); 

  const username = localStorage.getItem("username") || "";

  // Dashboard header info
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const result = await fetchAdminDashboard(username);
        if (result.success) {
          const data = result.data;
          setTraineeCount(
            data.departments?.reduce((sum, dept) => sum + (dept.trainee_count || 0), 0) || 0
          );
          setActiveLearnerCount(data.active_users_count || 0);
          setCourseCount(data.total_courses || 0);
          setTeacherName(data.profile?.name || "");
          setCourses(
            data.departments?.flatMap((dept) => dept.courses || []) || []
          );

          // Resolve trainer profile picture -> mediaUrl
          const rawPic =
            data.profile?.profile?.profile_picture ||
            data.profile?.profile_picture ||
            data.profile_picture ||
            "";
          setProfilePic(mediaUrl(rawPic) || "");
        } else {
          setError(result.error || "Failed to load admin dashboard data.");
        }
      } catch (e) {
        setError(e.message || "Failed to load admin dashboard data.");
      }
    };
    if (username) loadDashboard();
  }, [username]);

  // Active learners table: loaded page by page when the Active Learners view is open
  useEffect(() => {
    if (!showActiveLearnersPage) return;
    let stale = false;
    (async () => {
      const res = await fetchActiveUsers({ page: learnersPage, search: debouncedLearnersSearch || undefined });
      if (stale) return;
      setLearnersError(res.success ? "" : res.error || "Failed to load active learners.");
      if (!res.success) return;
      setLearnersCount(res.data.count || 0);
      setLearnersHasNext(Boolean(res.data.next));
      setActiveLearners(
        (res.data.results || []).map((user) => ({
          id: user.id,
          username: user.username,
          full_name: user.full_name || "",
          email: user.email || "",
          profile_type: user.profile_type || "Unknown",
          department: user.department || "",
        }))
      );
    })();
    return () => { stale = true; };
  }, [showActiveLearnersPage, learnersPage, debouncedLearnersSearch]);

  // LMS Engagement
  useEffect(() => {
    const loadAll = async () => {
      try {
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
          setLmsError(res.error || "Failed to fetch LMS engagement data.");
          setAvailableMonths([]);
          setSelectedMonth("");
          setLmsEngagementData([]);
        }
      } catch (e) {
        setLmsError(e.message || "Failed to fetch LMS engagement data.");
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
      try {
        const res = await fetchLMSEngagement({ month: selectedMonth });
        if (res.success) {
          const rows = normalizeRows(res.data);
          setLmsEngagementData(rows);
        } else {
          setLmsError(res.error || "Failed to fetch LMS engagement data for selected month.");
          setLmsEngagementData([]);
        }
      } catch (e) {
        setLmsError(e.message || "Failed to fetch LMS engagement data for selected month.");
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
          setRecentActivityData(result.data.recent_activity || {
            recent_logins: [],
            recent_homework_submissions: [],
            recent_completions: [],
            recent_queries: [],
            recent_uploads: [],
          });
          setRecentActivityError(null);
        } else {
          setRecentActivityError(result.error || "Failed to fetch recent activity data.");
        }
      } catch (e) {
        setRecentActivityError(e.message || "Failed to fetch recent activity data.");
      }
    };
    loadRecent();
  }, []);

  // Change Password Handler
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangePasswordMessage("");
    
    // Validation
    if (!oldPassword || !newPassword || !confirmPassword) {
      setChangePasswordMessage("All fields are required.");
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setChangePasswordMessage("New password and confirm password do not match.");
      return;
    }
    
    if (newPassword.length < 8) {
      setChangePasswordMessage("New password must be at least 8 characters long.");
      return;
    }
    
    // Check if password contains only numbers
    if (/^\d+$/.test(newPassword)) {
      setChangePasswordMessage("Password cannot be only numbers. Please use a combination of numbers and characters.");
      return;
    }
    
    try {
      const result = await changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      
      if (result.success) {
        setChangePasswordMessage("Password changed successfully!");
        // Clear form
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        // Close modal after 2 seconds
        setTimeout(() => {
          setShowChangePasswordModal(false);
          setChangePasswordMessage("");
        }, 2000);
      } else {
        // Check if error message mentions numeric password
        const errorMsg = result.error || "Failed to change password.";
        if (typeof errorMsg === 'string' && (
          errorMsg.toLowerCase().includes('numeric') || 
          errorMsg.toLowerCase().includes('number') ||
          errorMsg.toLowerCase().includes('digit')
        )) {
          setChangePasswordMessage("Password cannot be only numbers. Please use a combination of numbers and characters.");
        } else {
          setChangePasswordMessage(`Error: ${errorMsg}`);
        }
      }
    } catch (error) {
      const errorMsg = error.message || "Failed to change password.";
      // Check if error message mentions numeric password
      if (errorMsg.toLowerCase().includes('numeric') || 
          errorMsg.toLowerCase().includes('number') ||
          errorMsg.toLowerCase().includes('digit')) {
        setChangePasswordMessage("Password cannot be only numbers. Please use a combination of numbers and characters.");
      } else {
        setChangePasswordMessage(`Error: ${errorMsg}`);
      }
    }
  };

  // Handlers
  const handleDropdownToggle = () => setShowDropdown((s) => !s);
  const handleMonthChange = (month) => setSelectedMonth(month);
  const handleActiveLearnersClick = () => {
    setShowActiveLearnersPage(true);
  };
  const handleBackToDashboard = () => setShowActiveLearnersPage(false);

  const handleLogout = async () => {
    try {
      const result = await logout();
      if (result.success) {
        alert("Logged out successfully!");
        localStorage.clear();
        window.location.href = "/login";
      } else {
        alert(result.error);
      }
    } catch {
      alert("An error occurred while logging out.");
    }
  };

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
    plugins: {
      ...baseOpts.plugins,
      title: { display: false, text: "LMS Engagement by Day" },
    },
    scales: {
      x: { ...baseOpts.scales.x, title: axisTitle("Date") },
      y: { ...baseOpts.scales.y, title: axisTitle("Login Count"), beginAtZero: true, ticks: { ...baseOpts.scales.y.ticks, precision: 0 } },
    },
  };

  // Recent activity charts
  const processRecentLoginsData = (loginsData) => {
    try {
      const byDate = (loginsData || []).reduce((acc, login) => {
        const date = login?.login_date || "";
        if (!date) return acc;
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {});
      const labels = Object.keys(byDate).sort().slice(-5);
      return { labels, data: labels.map((d) => byDate[d]) };
    } catch (e) {
      console.error("Error in processRecentLoginsData:", e);
      return { labels: [], data: [] };
    }
  };

  const processRecentHomeworkData = (homeworkData) => {
    try {
      const byDate = (homeworkData || []).reduce((acc, hw) => {
        const date = hw?.submission_date || "";
        if (!date) return acc;
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {});
      const labels = Object.keys(byDate).sort().slice(-5);
      return { labels, data: labels.map((d) => byDate[d]) };
    } catch (e) {
      console.error("Error in processRecentHomeworkData:", e);
      return { labels: [], data: [] };
    }
  };

  const recentLoginsChartData = processRecentLoginsData(recentActivityData?.recent_logins);
  const recentHomeworkChartData = processRecentHomeworkData(recentActivityData?.recent_homework_submissions);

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

  // Sample notices data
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

  const quickActivities = [
    { text: "Add Courses",       icon: BookPlus,     link: `${API_BASE}/admin/` },
    { text: "Push Notification", icon: Megaphone,    link: "#", onClick: () => alert("Open notification modal") },
    { text: "Add Lesson",        icon: FilePlus2,    link: `${API_BASE}/admin/` },
    { text: "Add User",          icon: UserPlus,     link: `${API_BASE}/admin/` },
    { text: "Add Quiz",          icon: FileQuestion, link: `${API_BASE}/admin/` },
  ];

  return (
    <ErrorBoundary>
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
                    {learner.full_name} ({learner.username}, {learner.profile_type}, {learner.department})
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
        <CourseModal
          show={showModal}
          handleClose={() => setShowModal(false)}
          courses={courses}
        />

        {/* Change Password Modal */}
        <Modal 
          show={showChangePasswordModal} 
          onHide={() => {
            setShowChangePasswordModal(false);
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setChangePasswordMessage("");
            setShowOldPassword(false);
            setShowNewPassword(false);
            setShowConfirmPassword(false);
          }}
          centered
          size="md"
          className="change-password-modal"
          style={{ zIndex: 1050 }}
        >
          <Modal.Header closeButton>
            <Modal.Title>Change Password</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form onSubmit={handleChangePassword}>
              <Form.Group controlId="oldPassword">
                <Form.Label>Current Password</Form.Label>
                <InputGroup>
                  <Form.Control
                    type={showOldPassword ? "text" : "password"}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Enter your current password"
                    required
                  />
                  <Button
                    variant="outline-secondary"
                    onClick={() => setShowOldPassword((v) => !v)}
                    tabIndex={-1}
                  >
                    <i className={`bi ${showOldPassword ? "bi-eye-slash" : "bi-eye"}`} />
                  </Button>
                </InputGroup>
              </Form.Group>
              <Form.Group controlId="newPassword" className="mt-3">
                <Form.Label>New Password</Form.Label>
                <InputGroup>
                  <Form.Control
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                    minLength={8}
                  />
                  <Button
                    variant="outline-secondary"
                    onClick={() => setShowNewPassword((v) => !v)}
                    tabIndex={-1}
                  >
                    <i className={`bi ${showNewPassword ? "bi-eye-slash" : "bi-eye"}`} />
                  </Button>
                </InputGroup>
              </Form.Group>
              <Form.Group controlId="confirmPassword" className="mt-3">
                <Form.Label>Confirm New Password</Form.Label>
                <InputGroup>
                  <Form.Control
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    minLength={8}
                  />
                  <Button
                    variant="outline-secondary"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    tabIndex={-1}
                  >
                    <i className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`} />
                  </Button>
                </InputGroup>
              </Form.Group>
              {changePasswordMessage && (
                <div className={`mt-3 ${changePasswordMessage.includes("Error") ? "text-danger" : "text-success"}`}>
                  {changePasswordMessage}
                </div>
              )}
              <Button variant="primary" type="submit" className="mt-3">
                Change Password
              </Button>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => {
              setShowChangePasswordModal(false);
              setOldPassword("");
              setNewPassword("");
              setConfirmPassword("");
              setChangePasswordMessage("");
              setShowOldPassword(false);
              setShowNewPassword(false);
              setShowConfirmPassword(false);
            }}>Close</Button>
          </Modal.Footer>
        </Modal>

        {/* Main cards / chart */}
        {showActiveLearnersPage ? (
          <>
            <PageHeader
              title="Active Learners"
              description={`${learnersCount} active ${learnersCount === 1 ? "learner" : "learners"}`}
              actions={
                <UiButton onClick={handleBackToDashboard}>
                  <ArrowLeft size={15} aria-hidden="true" /> Back
                </UiButton>
              }
            />
            <Panel>
              <div className="ui:mb-3">
                <SearchField
                  id="active-learners-search"
                  label="Search learners"
                  placeholder="Search by name, username or email"
                  value={learnersSearch}
                  onChange={(e) => { setLearnersSearch(e.target.value); setLearnersPage(1); }}
                />
              </div>
              {learnersError && <div className="ui:mb-3"><InlineError>{learnersError}</InlineError></div>}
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
              {learnersCount > 0 && (
                <NotifyPager
                  shown={activeLearners.length}
                  count={learnersCount}
                  page={learnersPage}
                  canPrev={learnersPage > 1}
                  canNext={learnersHasNext}
                  onPrev={() => setLearnersPage((p) => p - 1)}
                  onNext={() => setLearnersPage((p) => p + 1)}
                />
              )}
            </Panel>
          </>
        ) : (
          <>
            <PageHeader
              title={`Hi, ${teacherName}`}
            actionsClassName="ui:hidden ui:md:flex"
              description="Here's an overview of learning activity across the LMS."
              actions={
                profilePic ? (
                  <img
                    src={profilePic}
                    alt="Profile"
                    onError={() => setProfilePic("")} // if 404, show initials
                    className="ui:size-11 ui:rounded-full ui:object-cover ui:ring-1 ui:ring-line"
                  />
                ) : (
                  <div className="ui:hidden ui:size-11 ui:place-items-center ui:rounded-full ui:bg-primary-soft ui:md:grid ui:text-[14px] ui:font-semibold ui:text-primary-text" aria-hidden="true">
                    {getInitials(teacherName)}
                  </div>
                )
              }
            />

            {error && (
              <div role="alert" className="ui:mb-5 ui:rounded-panel ui:border ui:border-danger/30 ui:bg-danger-soft ui:px-4 ui:py-3 ui:text-[13.5px] ui:text-danger-text">
                Error: {error}
              </div>
            )}

            {/* KPIs */}
            <KpiStrip className="ui:mb-5 ui:md:grid-cols-3">
              <KpiCell icon={Users} label="Active Learners" value={activeLearnerCount} onClick={handleActiveLearnersClick} actionLabel="View" />
              <KpiCell icon={Library} label="Courses" value={courseCount} onClick={() => setShowModal(true)} actionLabel="View" />
              <KpiCell icon={GraduationCap} label="Total Trainees" value={traineeCount} />
            </KpiStrip>

            <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[minmax(0,1fr)_340px]">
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
                          <Dropdown.Item key={m} onClick={() => handleMonthChange(m)}>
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
                {lmsError ? (
                  <InlineError>Error: {lmsError}</InlineError>
                ) : lmsEngagementData.length === 0 ? (
                  <EmptyState icon={Activity} title={`No engagement data available for ${selectedMonth || "this period"}.`} />
                ) : (
                  <div className="ui:h-[320px] ui:p-5">
                    <Line data={lineChartData} options={lineChartOptions} />
                  </div>
                )}
              </Panel>

              {/* --- Quick Activities --- */}
              <Panel title="Quick Activities">
                <div className="ui:grid ui:grid-cols-2 ui:gap-2 ui:p-4 ui:sm:grid-cols-3 ui:xl:grid-cols-1">
                  {quickActivities.map((item, i) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={i}
                        type="button"
                        className="ui:group ui:flex ui:items-center ui:gap-3 ui:rounded-control ui:border ui:border-line ui:px-3 ui:py-2.5 ui:text-left ui:text-[13.5px] ui:font-medium ui:text-fg ui:transition-colors ui:hover:border-line-strong ui:hover:bg-hover"
                        onClick={() => (item.onClick ? item.onClick() : (window.location.href = item.link))}
                        aria-label={item.text}
                        title={item.text}
                      >
                        <span className="ui:grid ui:size-8 ui:shrink-0 ui:place-items-center ui:rounded-control ui:bg-primary-soft ui:text-primary-text">
                          <Icon size={16} aria-hidden="true" />
                        </span>
                        <span className="ui:min-w-0 ui:flex-1 ui:truncate">{item.text}</span>
                      </button>
                    );
                  })}
                </div>
              </Panel>
            </div>

            <Panel title="Recent Activities" className="ui:mt-5">
              {recentActivityError ? (
                <InlineError>Error: {recentActivityError}</InlineError>
              ) : (
                <div className="ui:grid ui:grid-cols-1 ui:gap-4 ui:p-5 ui:md:grid-cols-2 ui:2xl:grid-cols-3">
                  <ActivitySection
                    icon={LogIn}
                    title="Logins"
                    items={recentActivityData?.recent_logins}
                    empty="No recent logins"
                    render={(l) => (
                      <>
                        <span className="ui:font-medium">{l.login_username}</span>
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {l.login_date || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={ClipboardCheck}
                    title="Assessment Submissions"
                    items={recentActivityData?.recent_homework_submissions}
                    empty="No recent submissions"
                    render={(h) => (
                      <>
                        <span className="ui:font-medium">{h.username || "Unknown"}</span>: {h.quiz_name || "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {h.submission_date || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={CheckCircle2}
                    title="Lesson Completions"
                    items={recentActivityData?.recent_completions}
                    empty="No recent completions"
                    render={(c) => (
                      <>
                        <span className="ui:font-medium">{c.username || "Unknown"}</span> completed {c.lesson_name || "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {c.completed_date || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={MessageCircleQuestion}
                    title="Queries Raised"
                    items={recentActivityData?.recent_queries}
                    empty="No recent queries"
                    render={(q) => (
                      <>
                        <span className="ui:font-medium">{q.username || "Unknown"}</span>: {q.question ? q.question.slice(0, 30) + "..." : "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {q.created_date || "N/A"}</span>
                      </>
                    )}
                  />
                  <ActivitySection
                    icon={Upload}
                    title="Lesson Plan/PPT Uploads"
                    items={recentActivityData?.recent_uploads}
                    empty="No recent uploads"
                    render={(u) => (
                      <>
                        {u.lesson_name || "N/A"}
                        <span className="ui:block ui:text-[12px] ui:text-muted">Date: {u.upload_date || "N/A"}</span>
                      </>
                    )}
                  />
                </div>
              )}
            </Panel>
          </>
        )}
      </div>
    </ErrorBoundary>
  );
};

export default AdminDashboardContent;