import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppShell from "../../components/layout/AppShell";
import SopLibrary from "../../components/sop/SopLibrary";
import PropTypes from 'prop-types';
import { fetchAdminDashboard,fetchSOP,mediaUrl,fetchStandardLibrary } from '../../api/adminAPIservice';
import { logout, changePassword } from '../../api/apiservice';
import 'bootstrap-icons/font/bootstrap-icons.css';
import logoS from '../../assets/logo4.png';
import AdminDashboardContent from './AdminDashboardContent';
import Curriculum from './Curriculum';
import MacroPlanner from './MacroPlanner';
import MicroPlanner from './MicroPlanner';
import TrainingReport from './TrainingReport';
import AdminAssessmentReports from './AssessmentReport';
import QuizManager from './QuizManager/QuizManager';
import { Dropdown,Button, Modal, Form, InputGroup  } from "react-bootstrap";
import AdminNotification from './AdminNotification';
import AdminFeedbackPage from './AdminFeedbackPage';
import CourseProgress from './CourseProgress';
import AdminUserImportCard from './AdminUserImportCard';
import TrainerBranchAssignment from './TrainerBranchAssignment';
import TraineeManager from './TraineeManager';
// import AdminConcernBoard from './AdminConcernBoard';

const MENU = [
  { label: 'Dashboard', key: 'dashboard', icon: 'bi-house' },
  { label: 'Curriculum', key: 'curriculum', icon: 'bi-book' },
  { label: 'Road Map', key: 'macroPlanner', icon: 'bi-calendar' },
  { label: 'Planner', key: 'microPlanner', icon: 'bi-calendar-check' },
  { label: 'Training Report', key: 'report', icon: 'bi-file-earmark-bar-graph' },
  { label: 'Quizzes', key: 'quizzes', icon: 'bi-ui-checks' },
  { label: 'Assessment Report', key: 'assessmentReport', icon: 'bi-graph-up' },
  { label: 'Notifications', key: 'notifications', icon: 'bi-bell' },
  { label: 'SOP', key: 'sops', icon: 'bi-file-earmark-text' },
  { label: 'Feedback', key: 'feedback', icon: 'bi-chat-dots' },
  { label: 'Course Progress', key: 'courseProgress', icon: 'bi-bar-chart' },
  { label: 'Trainees', key: 'trainees', icon: 'bi-people' },
  { label: 'User Import', key: 'userImport', icon: 'bi-upload', component: AdminUserImportCard },
  { label: 'Trainer Branches', key: 'trainerBranches', icon: 'bi-diagram-3' },
  // { label: 'Concerns', key: 'concerns', icon: 'bi-exclamation-circle', component: AdminConcernBoard },
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const [data, setData] = useState(null);
  const [activeContent, setActiveContent] = useState(
    () => localStorage.getItem('activeContent') || 'dashboard'
  );
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // SOPs + Standard Library
  const [sops, setSops] = useState([]);
  const [sopsLoading, setSopsLoading] = useState(false);
  const [sopsError, setSopsError] = useState("");
  const [library, setLibrary] = useState([]);                 // ✅ NEW
  const [libraryLoading, setLibraryLoading] = useState(false); // ✅ NEW
  const [libraryError, setLibraryError] = useState("");        // ✅ NEW
  const [sopsTab, setSopsTab] = useState(() => localStorage.getItem("sopsTab") || "sops"); // ✅ NEW

  const isAuthenticated = localStorage.getItem('isAuthenticated');
  const name = data?.profile?.name || (username ? username : 'Admin');
  const initial = useMemo(() => (username ? username[0].toUpperCase() : 'A'), [username]);

  // Change Password States
    const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [changePasswordMessage, setChangePasswordMessage] = useState("");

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

  useEffect(() => {
    localStorage.setItem('activeContent', activeContent);
  }, [activeContent]);

  useEffect(() => {
  const html = document.documentElement;
  const body = document.body;
  if (isSidebarOpen) {
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
  } else {
    html.style.overflow = '';
    body.style.overflow = '';
  }
  return () => {
    html.style.overflow = '';
    body.style.overflow = '';
  };
}, [isSidebarOpen]);


  useEffect(() => {
    if (isAuthenticated !== 'true') {
      navigate('/login');
      return;
    }
    const load = async () => {
      try {
        const result = await fetchAdminDashboard(username);
        if (result.success) {
          setData(result.data);
        } else {
          setError(result.error || 'Failed to load admin dashboard data.');
        }
      } catch (err) {
        setError(err.message || 'Failed to load admin dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    if (username) load();
  }, [username, isAuthenticated, navigate]);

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

  // Load Standard Library when Library tab opens
  useEffect(() => {
    const loadLibrary = async () => {
      setLibraryLoading(true);
      setLibraryError("");
      const res = await fetchStandardLibrary(); // backend should filter by user role
      if (res.success) setLibrary(res.data || []);
      else setLibraryError(res.error || "Failed to load Standard Library.");
      setLibraryLoading(false);
    };
    if (activeContent === "sops" && sopsTab === "library") loadLibrary();
  }, [activeContent, sopsTab]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setIsSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = useCallback(async () => {
    const result = await logout();
    if (result.success) {
      localStorage.clear();
      localStorage.setItem('activeContent', 'dashboard');
      navigate('/login');
    } else {
      setError('Logout failed.');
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


  const renderContent = () => {
    switch (activeContent) {
      case 'dashboard':
        return <AdminDashboardContent data={data} />;
      case 'curriculum':
        return <Curriculum />;
      case 'macroPlanner':
        return <MacroPlanner />;
      case 'microPlanner':
        return <MicroPlanner />;
      case 'report': 
        return <TrainingReport />;
      case 'quizzes':
        return <QuizManager />;
      case 'assessmentReport':
        return <AdminAssessmentReports />;
      case 'notifications':
        return <AdminNotification />;
      case 'feedback':
        return <AdminFeedbackPage />;
      case 'courseProgress':
        return <CourseProgress />;
      case 'trainees':
        return <TraineeManager />;
      case 'userImport':
        return <AdminUserImportCard />;
      case 'trainerBranches':
        return <TrainerBranchAssignment />;
      // case 'concerns':
      //   return <AdminConcernBoard />;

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
        return <div style={{ padding: 20 }}>Select an option</div>;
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

  const handleProfile = () => navigate("/profile");

  return (
    <>
      <AppShell
        roleLabel="Admin"
        menu={MENU}
        activeKey={activeContent}
        onSelect={handleMenuSelect}
        user={{ name, subtitle: "Admin" }}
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
        error={error ? `Error: ${error}` : null}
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
          }}>Close</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

AdminDashboard.propTypes = {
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

export default AdminDashboard;