import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AppShell from "../../components/layout/AppShell";
import SopLibrary from "../../components/sop/SopLibrary";
import PropTypes from "prop-types";
import "../../utils/css/cards.css"; // legacy global styles other screens rely on
import SubjectGrid from "../../components/course/SubjectGrid";
import {
  fetchTraineeDashboard,
  mediaUrl,
  fetchTraineeNotifications,
  fetchSOP,
  fetchStandardLibrary,
} from "../../api/traineeAPIservice";
import { logout, changePassword } from "../../api/apiservice";
import "../../utils/css/sidebar.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import QuizComponent from "../../UIcomponents/dashboard/QuizComponent";
import QueryChat from "./TraineeChat";
import ProfileCard from "../../UIcomponents/dashboard/Profilecard";
import TraineeLoginActivity from "./TraineeLoginActivity";
import AssessmentReport from "../../UIcomponents/dashboard/AssessmentReport";
import MacroPlanner from "./MacroPlanner";
import MicroPlanner from "./MicroPlanner";
import TraineeNotificationPage from "./TraineeNotification";
import { Dropdown, Form, Button, Modal, InputGroup } from "react-bootstrap";
import TraineeProgress from "./TraineeProgress";
import TraineeTasks from "./TraineeTasks";
import TraineeProfileEdit from "./TraineeProfileEdit";

/* ---------------- MENU to mirror Trainer ---------------- */
const MENU = [
  { label: "Dashboard", key: "dashboard", icon: "bi-house" },
  { label: "Subjects", key: "subjects", icon: "bi-book" },
  { label: "Road Map", key: "macroplanner", icon: "bi-calendar" },
  { label: "Planner", key: "microplanner", icon: "bi-calendar-check" },
  { label: "Assessments", key: "quizzes", icon: "bi-question-circle" },
  { label: "Assessment Report", key: "assessment", icon: "bi-graph-up" },
  { label: "Notifications", key: "notifications", icon: "bi-bell" },
  { label: "Queries", key: "queries", icon: "bi-chat-left-text" },
  { label: "Login Activity", key: "loginActivity", icon: "bi-clock-history" },
  { label: "SOP", key: "sops", icon: "bi-file-earmark-text" },
  { label: "Progress", key: "progress", icon: "bi-bar-chart" },
  { label: "Tasks", key: "tasks", icon: "bi-list-check" },
];

const TraineeDashboard = () => {
  const navigate = useNavigate();

  // ---------- core state ----------
  const [data, setData] = useState(null);
  const [activeContent, setActiveContent] = useState(
    () => localStorage.getItem("activeContent") || "dashboard"
  );
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  // sidebar layout (mirror Trainer)
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // mobile

  // unread badge (kept)
  const [unreadCount, setUnreadCount] = useState(0);

  // SOP + Library
  const [sops, setSops] = useState([]);
  const [sopsLoading, setSopsLoading] = useState(false);
  const [sopsError, setSopsError] = useState("");
  const [library, setLibrary] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [sopsTab, setSopsTab] = useState(() => localStorage.getItem("sopsTab") || "sops");

  // Change password modal
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changePasswordMessage, setChangePasswordMessage] = useState("");

  const username = localStorage.getItem("username") || "";
  const isAuthenticated = localStorage.getItem("isAuthenticated");
  const name = data?.profile?.name || (username || "Trainee");
  const initial = useMemo(() => (username ? username[0].toUpperCase() : "T"), [username]);

  // Mobile detection (reactive)
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Force no collapse in mobile (overlay mode)
  useEffect(() => {
    if (isMobile) setIsCollapsed(false);
  }, [isMobile]);

  // persist active tab + sopsTab
  useEffect(() => {
    localStorage.setItem("activeContent", activeContent);
  }, [activeContent]);
  useEffect(() => {
    localStorage.setItem("sopsTab", sopsTab);
  }, [sopsTab]);

  // lock body scroll when mobile sidebar open (mirror Trainer)
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    if (isSidebarOpen) {
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
    } else {
      html.style.overflow = "";
      body.style.overflow = "";
    }
    return () => {
      html.style.overflow = "";
      body.style.overflow = "";
    };
  }, [isSidebarOpen]);

  // ESC to close mobile sidebar
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setIsSidebarOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // unread badge loader (kept)
  const reloadBadge = useCallback(async () => {
    try {
      const res = await fetchTraineeNotifications({ unread: true });
      if (res.success) setUnreadCount(Array.isArray(res.data) ? res.data.length : 0);
    } catch { /* silent */ }
  }, []);

  // auth + profile load
  useEffect(() => {
    if (isAuthenticated !== "true") {
      navigate("/login");
      return;
    }
    const fetchData = async () => {
      try {
        const result = await fetchTraineeDashboard(username);
        if (result.success) setData(result.data);
        else setError("An error occurred while fetching dashboard data.");
      } catch {
        setError("An error occurred while fetching data.");
      } finally {
        setLoading(false);
      }
    };
    if (username) {
      fetchData();
      reloadBadge();
    }
  }, [username, navigate, isAuthenticated, reloadBadge]);

  // SOPs load when SOP tab visible and tab is "sops"
  useEffect(() => {
    const loadSOPs = async () => {
      setSopsLoading(true);
      setSopsError("");
      const res = await fetchSOP();
      if (res.success) setSops(res.data || []);
      else setSopsError(res.error || "Failed to load SOPs.");
      setSopsLoading(false);
    };
    if (activeContent === "sops" && sopsTab === "sops") loadSOPs();
  }, [activeContent, sopsTab]);

  // Library load when "library" tab visible
  useEffect(() => {
    const loadLibrary = async () => {
      setLibraryLoading(true);
      setLibraryError("");
      const res = await fetchStandardLibrary(); // role-filtered backend
      if (res.success) setLibrary(res.data || []);
      else setLibraryError(res.error || "Failed to load Standard Library.");
      setLibraryLoading(false);
    };
    if (activeContent === "sops" && sopsTab === "library") loadLibrary();
  }, [activeContent, sopsTab]);



  // handlers
  const handleLogout = useCallback(async () => {
    const result = await logout();
    if (result.success) {
      localStorage.clear();
      localStorage.setItem("activeContent", "dashboard");
      navigate("/login");
    } else {
      setError("Logout failed.");
    }
  }, [navigate]);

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

  // ---- renderers -------------------------------------------------
  const renderContent = () => {
    switch (activeContent) {
      case "dashboard":
        return (
          <div className="maindash">
            <ProfileCard
              name={data?.profile?.name}
              department={data?.profile?.department}
              loginCount={data?.login_count}
            />
          </div>
        );
      case "subjects":
        {
          console.log("Subjects data before filtering:", data.subjects);
          const filteredSubjects = data.subjects?.filter(subject => subject.display_on_frontend !== false) || [];
          console.log("Subjects after filtering:", filteredSubjects);
        }
        return (
          <SubjectGrid
            subjects={(data?.subjects || []).filter(subject => subject.display_on_frontend !== false)}
            imageFor={(subject) => mediaUrl(subject.image)}
            onMissingSlug={() => setError("Subject slug is missing.")}
          />
        );
      case "quizzes":
        return <QuizComponent setActiveContent={setActiveContent} />;
      case "assessment":
        return <AssessmentReport />;
      case "macroplanner":
        return <MacroPlanner />;
      case "microplanner":
        return <MicroPlanner />;
      case "events":
        return <div>Upcoming Events Will be here...</div>;
      case "queries":
        return <QueryChat />;
      case "loginActivity":
        return <TraineeLoginActivity />;
      case "notifications":
        return <TraineeNotificationPage onRefreshBadge={reloadBadge} />;
      case "progress":
        return <TraineeProgress />;
      case "tasks":
        return <TraineeTasks />;
      case "profile":
        return (
          <TraineeProfileEdit 
            username={username}
            dashboardData={data}
            onCancel={() => setActiveContent("dashboard")}
            onUpdate={(updatedData) => {
              // Refresh dashboard data when profile is updated
              if (data?.profile) {
                setData({
                  ...data,
                  profile: {
                    ...data.profile,
                    ...updatedData,
                  },
                });
              }
              // Reload dashboard to get fresh data
              const fetchData = async () => {
                try {
                  const result = await fetchTraineeDashboard(username);
                  if (result.success) setData(result.data);
                } catch (err) {
                  console.error("Failed to refresh dashboard:", err);
                }
              };
              if (username) fetchData();
            }}
          />
        );
      case "sops":
        return (
          <SopLibrary
            sopsTab={sopsTab}
            onTabChange={(tab) => { setSopsTab(tab); localStorage.setItem("sopsTab", tab); }}
            sops={sops}
            sopsLoading={sopsLoading}
            sopsError={sopsError}
            library={library}
            libraryLoading={libraryLoading}
            libraryError={libraryError}
            mediaUrl={mediaUrl}
          />
        );
      default:
        return <div>Select an option</div>;
    }
  };


  const handleMenuSelect = (key) => {
    if (key === "sops") setSopsTab("sops");
    setActiveContent(key);
    localStorage.setItem("activeContent", key);
    if (isMobile && isSidebarOpen) {
      setTimeout(() => setIsSidebarOpen(false), 150);
    }
  };

  const handleProfile = () => {
    setActiveContent("profile");
    if (isMobile && isSidebarOpen) {
      setTimeout(() => setIsSidebarOpen(false), 150);
    }
  };

  return (
    <>
      <AppShell
        roleLabel="Trainee"
        menu={MENU}
        activeKey={activeContent}
        onSelect={handleMenuSelect}
        badges={{ notifications: unreadCount }}
        user={{ name, subtitle: "Trainee" }}
        onProfile={handleProfile}
        onChangePassword={() => setShowChangePasswordModal(true)}
        onLogout={handleLogout}
        collapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((v) => !v)}
        mobileOpen={isSidebarOpen}
        onMobileOpenChange={setIsSidebarOpen}
        isMobile={isMobile}
        helpKey="sops"
        extraTitles={{ profile: "Profile" }}
        loading={loading}
        error={error}
      >
        {!loading && (data || !error) ? renderContent() : null}
      </AppShell>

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
          }}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

TraineeDashboard.propTypes = {
  data: PropTypes.shape({
    profile: PropTypes.shape({
      grade: PropTypes.string,
      name: PropTypes.string,
      profile_pic: PropTypes.string,
      user: PropTypes.shape({
        username: PropTypes.string,
      }),
    }),
    subjects: PropTypes.arrayOf(
      PropTypes.shape({
        name: PropTypes.string,
        image: PropTypes.string,
        description: PropTypes.string,
        slug: PropTypes.string,
      })
    ),
  }),
};

export default TraineeDashboard;