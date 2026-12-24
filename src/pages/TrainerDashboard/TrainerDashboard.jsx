// src/pages/Trainer/TrainerDashboard.jsx
import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import AppShell from "../../components/layout/AppShell";
import SopLibrary from "../../components/sop/SopLibrary";
import PropTypes from "prop-types";
import { fetchTrainerDashboard, mediaUrl, fetchSOP, fetchStandardLibrary, apiClient } from "../../api/trainerAPIservice";
import { logout, changePassword } from "../../api/apiservice";
import { Dropdown, Button, Modal, Form, InputGroup } from "react-bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";
import TeacherDashboardContent from "./TrainerDashboardContent";
import MacroPlanner from "./MacroPlanner";
import MicroPlanner from "./MicroPlanner";
import AssessmentReport from "./AssessmentReport";
import Curriculum from "./Curriculum";
import TrainerChat from "./TrainerChat";
import TrainerNotification from "./TrainerNotification";
import TrainingReport from "./TrainingReport";
import TrainerProgress from "./TrainerProgress";
import TrainerTaskReviews from "./TrainerTaskReviews";
import TrainerProfileEdit from "./TrainerProfileEdit";
import TraineesList from "./TraineesList";
import "../../utils/css/sidebar.css";
import "../../utils/css/sidebar-fix.css";

const MENU = [
  { label: "Dashboard", key: "dashboard", icon: "bi-house" },
  { label: "Curriculum", key: "curriculum", icon: "bi-book" },
  { label: "Road Map", key: "macroPlanner", icon: "bi-calendar" },
  { label: "Planner", key: "microPlanner", icon: "bi-calendar-check" },
  { label: "Training Report", key: "report", icon: "bi-file-earmark-bar-graph" },
  { label: "Assessment Report", key: "assessmentReport", icon: "bi-graph-up" },
  { label: "Trainees", key: "trainees", icon: "bi-people" },
  { label: "Notifications", key: "notifications", icon: "bi-bell" },
  { label: "Queries", key: "queries", icon: "bi-chat-left-text" },
  { label: "Progress", key: "trainerProgress", icon: "bi-bar-chart" },
  { label: "SOP", key: "sops", icon: "bi-file-earmark-text" },
  { label: "Task Reviews", key: "taskReviews", icon: "bi-journal-check" },
];

const TrainerDashboard = () => {
  const navigate = useNavigate();

  // --- shared state ---
  const [data, setData] = useState(null);
  const [activeContent, setActiveContent] = useState(
    () => localStorage.getItem("activeContent") || "dashboard"
  );
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // SOP & Library
  const [sops, setSops] = useState([]);
  const [sopsLoading, setSopsLoading] = useState(false);
  const [sopsError, setSopsError] = useState("");
  const [library, setLibrary] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [sopsTab, setSopsTab] = useState(() => localStorage.getItem("sopsTab") || "sops");

  // Notification count state
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const username = localStorage.getItem("username") || "";
  const isAuthenticated = localStorage.getItem("isAuthenticated");
  const name = data?.profile?.name || (username ? username : "Trainer");
  const initial = useMemo(() => (username ? username[0].toUpperCase() : "T"), [username]);

  // Change Password
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changePasswordMessage, setChangePasswordMessage] = useState("");

  // near the top of the component (after hooks)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);


  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);


  // Force no collapse in mobile (overlay mode)
  useEffect(() => {
    if (isMobile) setIsCollapsed(false);
  }, [isMobile]);

  // --- persist the active tab like Admin ---
  useEffect(() => {
    localStorage.setItem("activeContent", activeContent);
  }, [activeContent]);

  // Fetch unread notification count
  const loadNotificationCount = useCallback(async () => {
    try {
      const res = await apiClient.get("/notifications/", {
        params: {
          box: "inbox",
          page: 1,
          page_size: 100, // Get enough to count unread
        },
      });
      const data = res.data || {};
      const results = Array.isArray(data.results) ? data.results : [];
      const unread = results.filter((n) => !n.read_at).length;
      setUnreadNotificationCount(unread);
    } catch (err) {
      console.error("Failed to load notification count:", err);
      setUnreadNotificationCount(0);
    }
  }, []);

  useEffect(() => {
    loadNotificationCount();
    // Refresh count every 30 seconds
    const interval = setInterval(loadNotificationCount, 30000);
    return () => clearInterval(interval);
  }, [loadNotificationCount]);

  // Mark all unread notifications as read when notifications tab is opened
  const markAllNotificationsAsRead = useCallback(async () => {
    try {
      const res = await apiClient.get("/notifications/", {
        params: {
          box: "inbox",
          page: 1,
          page_size: 100,
        },
      });
      const data = res.data || {};
      const results = Array.isArray(data.results) ? data.results : [];
      const unreadNotifications = results.filter((n) => !n.read_at);
      
      // Mark each unread notification as read
      for (const notification of unreadNotifications) {
        try {
          await apiClient.post("/mark-read/", { notification_id: notification.id });
        } catch (err) {
          console.error(`Failed to mark notification ${notification.id} as read:`, err);
        }
      }
      
      // Refresh the count after marking all as read
      await loadNotificationCount();
    } catch (err) {
      console.error("Failed to mark notifications as read:", err);
    }
  }, [loadNotificationCount]);

  // --- lock body scroll when mobile sidebar is open (same as Admin) ---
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

  // --- auth + load profile ---
  useEffect(() => {
    if (isAuthenticated !== "true") {
      navigate("/login");
      return;
    }
    const load = async () => {
      try {
        const result = await fetchTrainerDashboard(username);
        if (result.success) setData(result.data);
        else setError("An error occurred while fetching teacher dashboard data.");
      } catch {
        setError("An error occurred while fetching data.");
      } finally {
        setLoading(false);
      }
    };
    if (username) load();
  }, [username, isAuthenticated, navigate]);

  // --- load SOPs on tab open ---
  useEffect(() => {
    const load = async () => {
      setSopsLoading(true);
      setSopsError("");
      const res = await fetchSOP();
      if (res.success) setSops(res.data || []);
      else setSopsError(res.error || "Failed to load SOPs.");
      setSopsLoading(false);
    };
    if (activeContent === "sops") load();
  }, [activeContent]);

  // --- load Library when library tab visible ---
  useEffect(() => {
    const loadLibrary = async () => {
      setLibraryLoading(true);
      setLibraryError("");
      const res = await fetchStandardLibrary();
      if (res.success) setLibrary(res.data || []);
      else setLibraryError(res.error || "Failed to load Standard Library.");
      setLibraryLoading(false);
    };
    if (activeContent === "sops" && sopsTab === "library") loadLibrary();
  }, [activeContent, sopsTab]);

  // --- close mobile sidebar with ESC ---
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setIsSidebarOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = useCallback(async () => {
    const result = await logout();
    if (result.success) {
      localStorage.clear();
      localStorage.setItem("activeContent", "dashboard");
      navigate("/login");
    } else setError("Logout failed.");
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

  // --- Renderers (unchanged) ---
  const renderContent = () => {
    switch (activeContent) {
      case "dashboard": return <TeacherDashboardContent data={data} onNavigate={(content) => setActiveContent(content)} />;
      case "profile":
        return (
          <TrainerProfileEdit 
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
              // Reload dashboard to get fresh data in background
              const fetchData = async () => {
                try {
                  const result = await fetchTrainerDashboard(username);
                  if (result.success) setData(result.data);
                } catch (err) {
                  console.error("Failed to refresh dashboard:", err);
                }
              };
              fetchData();
              // Stay on profile page - don't redirect to dashboard
            }}
          />
        );
      case "macroPlanner": return <MacroPlanner />;
      case "microPlanner": return <MicroPlanner />;
      case "report": return <TrainingReport />;
      case "assessmentReport": return <AssessmentReport />;
      case "curriculum": return <Curriculum />;
      case "queries": return <TrainerChat />;
      case "notifications": return <TrainerNotification />;
      case "trainerProgress": return <TrainerProgress />;
      case "taskReviews": return <TrainerTaskReviews />;
      case "trainees": return <TraineesList />;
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
      default: return <div style={{ padding: 20 }}>Select an option</div>;
    }
  };

  const handleMenuSelect = (key) => {
    setActiveContent(key);
    localStorage.setItem("activeContent", key);
    // Mark all notifications as read when notifications tab is clicked
    if (key === "notifications") {
      markAllNotificationsAsRead();
    }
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
        roleLabel="Trainer"
        menu={MENU}
        activeKey={activeContent}
        onSelect={handleMenuSelect}
        badges={{ notifications: unreadNotificationCount }}
        user={{ name, subtitle: "Trainer" }}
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

TrainerDashboard.propTypes = {
  data: PropTypes.shape({
    profile: PropTypes.shape({
      user: PropTypes.shape({
        username: PropTypes.string,
        email: PropTypes.string,
        role: PropTypes.string,
        profile_pic: PropTypes.string,
      }),
    }),
  }),
};

export default TrainerDashboard;