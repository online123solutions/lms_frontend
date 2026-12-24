import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, BookOpen, PlayCircle, FileText, CircleHelp, CheckCircle2, Check, ChevronLeft, ChevronRight, FileWarning,
} from "lucide-react";
import { curriculum1, markLessonCompleted } from "./api/apiservice";
import * as traineeService from "./api/traineeAPIservice";
import * as employeeService from "./api/employeeAPIservice";
import "./utils/css/learn.css";
import { Panel, Button as UiButton, ProgressBar, EmptyState, Skeleton, InlineError } from "./components/ui";
import { ThemeMenu } from "./components/layout/AppShell";
import { useTheme } from "./theme/theme";
import DocumentViewer from "./hint";
import Popup from "./popup";

const TABS = [
  { label: "Content", icon: BookOpen, value: "content" },
  { label: "Video", icon: PlayCircle, value: "video" },
  // { label: "Simulator", value: "simulator" },
  { label: "PDFs", icon: FileText, value: "pdfs" },
  { label: "Quiz", icon: CircleHelp, value: "quiz" },
  // { label: "Hint", value: "hint" },
];

/* Step styles keyed by getCircleColor(): green = completed, orange = current, white = other. */
const STEP_STYLES = {
  green: "ui:bg-success ui:text-white ui:border-transparent",
  orange: "ui:bg-primary ui:text-on-primary ui:border-transparent ui:ring-[3px] ui:ring-primary/25",
  white: "ui:bg-surface ui:text-fg ui:border-line-strong ui:hover:border-primary",
};

const isSharePoint = (url) => /sharepoint\.com\/|1drv\.ms\//i.test(url) || /my\.sharepoint\.com/i.test(url);


/** Build SharePoint WOPI embed view (works if tenant allows embedding) */
const buildSharePointWopiEmbed = (rawUrl) => {
  try {
    // If already a WOPI frame embed, return as-is
    if (/WopiFrame\.aspx/i.test(rawUrl) && /action=embedview/i.test(rawUrl)) return rawUrl;

    // Use the same host and add the WOPI path; pass the file link in `sourcedoc`
    const u = new URL(rawUrl);
    const host = `${u.protocol}//${u.host}`;
    return `${host}/_layouts/15/WopiFrame.aspx?sourcedoc=${encodeURIComponent(rawUrl)}&action=embedview`;
  } catch {
    return rawUrl;
  }
};

/** Office Online viewer (requires publicly accessible file) */
const buildOfficeOnlineEmbed = (rawUrl) =>
  `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(rawUrl)}`;


const Learning = () => {
  const [currentPdfIndex, setCurrentPdfIndex] = useState(0);
  const [totalCircles, setTotalCircles] = useState(0);
  const [currentCircle, setCurrentCircle] = useState(0);
  const [completedCircles, setCompletedCircles] = useState([]);
  const [circleStatus, setCircleStatus] = useState([]);
  const [countdown, setCountdown] = useState(2);
  const [sectionData, setSectionData] = useState(null);
  const [allLessons, setAllLessons] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedButton, setSelectedButton] = useState("content");
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [lessonName, setLessonName] = useState("");
  const [isTrainee, setIsTrainee] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  const { subjectSlug } = useParams();
  const navigate = useNavigate();
  const [themePref, resolvedTheme, setThemePref] = useTheme();

  const getRoleBasedClient = () => {
    const role = localStorage.getItem("role") || "";
    return role.toLowerCase() === "trainee" ? traineeService.apiClient : employeeService.apiClient;
  };

  const fetchDashboardData = async () => {
    setDashboardLoading(true);
    try {
      const username = localStorage.getItem("username");
      if (!username) throw new Error("No username found.");

      const roleClient = getRoleBasedClient();
      const response = await roleClient.get(`/${username}/`);
      console.log("Dashboard Response:", response.data);

      if (response.data) {
        setIsTrainee(response.data.is_trainee || localStorage.getItem("role") === "trainee");
        setCompletedLessonIds(response.data.completed_lesson_ids || []);
      } else {
        throw new Error("No data returned from dashboard API.");
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err.response ? err.response.data : err.message);
      setError(`Failed to load user data: ${err.message}. Please check your login or contact support.`);
      setCompletedLessonIds([]);
      setIsTrainee(localStorage.getItem("role") === "trainee");
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    console.log("subject received:", subjectSlug);
    const fetchContent = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!subjectSlug) {
          setError("No subject slug provided.");
          return;
        }
        const response = await curriculum1(subjectSlug);
        console.log("API response:", response);
        if (response.success) {
          const lessons = Array.isArray(response.data) ? response.data : [];
          lessons.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
          setAllLessons(lessons);
          setTotalCircles(lessons.length);
          const initialStatus = lessons.map((lesson) =>
            completedLessonIds.includes(lesson.id) ? "green" : "white"
          );
          setCircleStatus(initialStatus);
          setCompletedCircles(
            lessons
              .map((lesson, index) => (completedLessonIds.includes(lesson.id) ? index : null))
              .filter((index) => index !== null)
          );
          // Set currentCircle to the first uncompleted lesson or the last completed one
          const nextUncompleted = lessons.findIndex(
            (lesson) => !completedLessonIds.includes(lesson.id)
          );
          setCurrentCircle(nextUncompleted >= 0 ? nextUncompleted : Math.max(0, completedCircles[completedCircles.length - 1] || 0));
          const firstLesson = lessons.find((item) => item.position === 1) || lessons[0];
          if (firstLesson) {
            setSectionData(firstLesson);
            setLessonName(firstLesson.name);
          } else {
            setError("No lessons found for this subject.");
          }
        } else {
          setError(response.error || "Unable to fetch data.");
        }
      } catch (err) {
        console.error("Fetch error:", err.response ? err.response.data : err.message);
        setError("An unexpected error occurred.");
      } finally {
        setLoading(false);
      }
    };

    if (subjectSlug && !dashboardLoading) fetchContent();
  }, [subjectSlug, completedLessonIds, dashboardLoading]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!sectionData || !selectedButton) return;
      const token = localStorage.getItem("authToken");
      if (!token) return;
    }, 30000);

    return () => clearInterval(interval);
  }, [selectedButton, sectionData, subjectSlug]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleMarkAsCompleted = async () => {
    if (!allLessons.length || !sectionData) {
      console.log("Cannot mark: No lessons or section data");
      return;
    }

    try {
      const result = await markLessonCompleted(sectionData.slug);
      console.log("Completion Response:", result);

      if (result.success) {
        const { message, completed_at } = result.data || {};
        console.log("Current Circle:", currentCircle, "Total Circles:", totalCircles);

        // Update completion state
        setCompletedCircles((prev) => [...new Set([...prev, currentCircle])]); // Ensure no duplicates
        setCircleStatus((prev) =>
          prev.map((status, index) => (index === currentCircle ? "green" : status))
        );
        setCompletedLessonIds((prev) => [...new Set([...prev, sectionData.id])]); // Ensure no duplicates
        console.log("Updated completedLessonIds:", [...completedLessonIds, sectionData.id]);

        // Check if it's the last lesson
        if (currentCircle === totalCircles - 1) {
          setPopupMessage("Bravo! You have completed the subject.");
          setShowPopup(true);
          return;
        }

        // Move to the next lesson
        const nextIndex = currentCircle + 1;
        console.log("Next Index:", nextIndex);
        setCurrentCircle(nextIndex);
        setCountdown(2);

        const nextLesson =
          allLessons.find((item) => item.position === nextIndex + 1) || allLessons[nextIndex];
        console.log("Next Lesson:", nextLesson);
        if (nextLesson) {
          setSectionData(nextLesson);
          setLessonName(nextLesson.name);
        } else {
          setSectionData(null);
          setLessonName("");
          console.log("No next lesson found");
        }

        setPopupMessage(message || "Lesson marked as completed.");
        setShowPopup(true);
      } else {
        setPopupMessage(result.error || "Failed to mark lesson as completed.");
        setShowPopup(true);
      }
    } catch (err) {
      console.error("Mark completed error:", err);
      setPopupMessage(`An error occurred while marking the lesson: ${err.message}`);
      setShowPopup(true);
    }
  };

  const getCircleColor = (index) => {
    if (completedCircles.includes(index)) return "green";
    if (index === currentCircle) return "orange";
    return "white";
  };

  const handleButtonClick = (button) => setSelectedButton(button);

  const getEmbedUrl = (url) => {
    if (!url) return "";
    if (url.includes("youtube.com/watch?v=")) {
      const base = url.replace("watch?v=", "embed/");
      return base.split("&")[0];
    }
    if (url.includes("youtu.be/")) {
      const id = url.split("youtu.be/")[1].split("?")[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    // Handle Google Drive video links
    if (url.includes("drive.google.com/file/d/")) {
      const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        const fileId = match[1];
        return `https://drive.google.com/file/d/${fileId}/preview`;
      }
    }
    if (isSharePoint(url)) {
      // Try WOPI first, but fallback to Office Online
      const wopiUrl = buildSharePointWopiEmbed(url);
      return wopiUrl.includes('WopiFrame.aspx') ? wopiUrl : buildOfficeOnlineEmbed(url);
    }
    return url;
  };

  const getPdfEmbedUrl = (url) => {
    if (!url) return "";
    
    // Handle Google Drive links using Google Docs Viewer
    if (url.includes("drive.google.com/file/d/")) {
      const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        const fileId = match[1];
        // Use Google Docs Viewer for a more reliable embed
        return `https://drive.google.com/file/d/${fileId}/preview`;
      }
    }
    
    // For other URLs, try to use Google Docs viewer if it's a direct PDF
    if (url.endsWith('.pdf') || url.includes('pdf')) {
      return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
    }
    
    return url;
  };

  const handleCircleClick = (index) => {
    if (index > currentCircle) return;
    setCurrentCircle(index);

    const lesson =
      allLessons.find((item) => item.position === index + 1) || allLessons[index];
    console.log("Clicked Lesson:", lesson);
    if (lesson) {
      setSectionData(lesson);
      setLessonName(lesson.name);
    } else {
      setSectionData(null);
      setLessonName("");
    }
  };

  const handleBack = () => {
    // Go back if possible; otherwise fall back to a sensible route
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/learning"); // <-- adjust if your subject list lives elsewhere
    }
  };

  const handleNextPdf = () => {
    if (currentPdfIndex < sectionData.lesson_pdfs_urls.length - 1) {
      setCurrentPdfIndex(currentPdfIndex + 1);
    }
  };

  const handlePrevPdf = () => {
    if (currentPdfIndex > 0) {
      setCurrentPdfIndex(currentPdfIndex - 1);
    }
  };

  const activeTab = TABS.find((t) => t.value === selectedButton);
  const pdfs = sectionData?.lesson_pdfs_urls || [];

  const notAvailable = (text) => (
    <div className="ui:grid ui:min-h-[420px] ui:place-items-center">
      <EmptyState icon={FileWarning} title={text} />
    </div>
  );

  return (
    <div className="ui-scope ui:flex ui:min-h-dvh ui:flex-col ui:bg-canvas" key={currentCircle}>
      <header className="ui:sticky ui:top-0 ui:z-30 ui:border-b ui:border-line ui:bg-surface">
        <div className="ui:flex ui:h-14 ui:items-center ui:gap-3 ui:px-3 ui:md:px-6">
          <UiButton variant="ghost" size="sm" onClick={handleBack} aria-label="Back">
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="ui:hidden ui:sm:inline">Back</span>
          </UiButton>
          <span className="ui:h-6 ui:w-px ui:bg-line" aria-hidden="true" />
          <div className="ui:min-w-0 ui:flex-1">
            <h1 className="ui:truncate ui:text-[15px] ui:font-semibold ui:leading-tight ui:text-fg">{lessonName || "Lesson"}</h1>
            {totalCircles > 0 && (
              <p className="ui:text-[12px] ui:text-muted">
                Lesson {currentCircle + 1} of {totalCircles}
              </p>
            )}
          </div>
          <ThemeMenu preference={themePref} resolved={resolvedTheme} onChange={setThemePref} />
          <UiButton variant="primary" onClick={handleMarkAsCompleted} aria-label="Mark as Completed">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span className="ui:hidden ui:sm:inline">Mark as Completed</span>
          </UiButton>
        </div>

        {totalCircles > 0 && (
          <div className="ui:flex ui:items-center ui:gap-4 ui:border-t ui:border-line ui:px-3 ui:py-2.5 ui:md:px-6">
            <div className="ui:hidden ui:w-44 ui:shrink-0 ui:md:block">
              <div className="ui:flex ui:items-baseline ui:justify-between ui:text-[12px]">
                <span className="ui:font-medium ui:text-muted">Progress</span>
                <span className="ui-num ui:font-semibold ui:text-fg">{completedCircles.length}/{totalCircles}</span>
              </div>
              <ProgressBar value={(completedCircles.length / totalCircles) * 100} label="Course progress" className="ui:mt-1.5" />
            </div>
            <ol className="ui-no-scrollbar ui:flex ui:min-w-0 ui:flex-1 ui:items-center ui:gap-1.5 ui:overflow-x-auto ui:py-1" aria-label="Lessons">
              {Array.from({ length: totalCircles }).map((_, index) => {
                const color = getCircleColor(index);
                const locked = index > currentCircle;
                return (
                  <li key={index} className="ui:flex ui:items-center ui:gap-1.5">
                    {index > 0 && <span className={`ui:h-px ui:w-3 ui:shrink-0 ${completedCircles.includes(index - 1) ? "ui:bg-success" : "ui:bg-line-strong"}`} aria-hidden="true" />}
                    <button
                      type="button"
                      onClick={() => handleCircleClick(index)}
                      aria-current={index === currentCircle ? "step" : undefined}
                      aria-disabled={locked || undefined}
                      aria-label={`Lesson ${index + 1}${color === "green" ? ", completed" : ""}${locked ? ", locked" : ""}`}
                      title={`Lesson ${index + 1}`}
                      className={`ui-num ui:grid ui:size-7 ui:shrink-0 ui:place-items-center ui:rounded-full ui:border ui:text-[12px] ui:font-semibold ui:transition-colors ${STEP_STYLES[color]} ${locked ? "ui:cursor-not-allowed ui:opacity-55 ui:hover:border-line-strong" : ""}`}
                    >
                      {color === "green" && index !== currentCircle ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : index + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </header>

      <div className="ui:mx-auto ui:grid ui:w-full ui:max-w-[1600px] ui:flex-1 ui:grid-cols-1 ui:items-start ui:gap-4 ui:p-3 ui:md:grid-cols-[200px_minmax(0,1fr)] ui:md:gap-5 ui:md:p-6">
        <nav aria-label="Lesson sections" className="ui-no-scrollbar ui:flex ui:gap-1 ui:overflow-x-auto ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:p-1.5 ui:md:sticky ui:md:top-[140px] ui:md:flex-col">
          {TABS.map(({ label, icon: Icon, value }) => {
            const active = selectedButton === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => handleButtonClick(value)}
                aria-label={`Navigate to ${label}`}
                aria-current={active ? "page" : undefined}
                className={`ui:flex ui:flex-1 ui:items-center ui:justify-center ui:gap-1.5 ui:rounded-control ui:px-2 ui:py-2 ui:md:flex-none ui:md:justify-start ui:md:gap-2.5 ui:md:px-3 ui:text-[13.5px] ui:font-medium ui:transition-colors ${
                  active ? "ui:bg-primary-soft ui:text-primary-text" : "ui:text-muted ui:hover:bg-hover ui:hover:text-fg"
                }`}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <Panel
          title={activeTab ? activeTab.label : "Lesson"}
          description={lessonName || undefined}
          actions={
            selectedButton === "pdfs" && pdfs.length > 1 && !loading && !dashboardLoading && !error ? (
              <div className="ui:flex ui:items-center ui:gap-1">
                <UiButton size="sm" variant="ghost" onClick={handlePrevPdf} disabled={currentPdfIndex === 0}>
                  <ChevronLeft size={15} aria-hidden="true" /> Previous
                </UiButton>
                <span className="ui-num ui:px-1 ui:text-[12.5px] ui:text-on-brand/85">
                  PDF {currentPdfIndex + 1} of {pdfs.length}
                </span>
                <UiButton size="sm" variant="ghost" onClick={handleNextPdf} disabled={currentPdfIndex === pdfs.length - 1}>
                  Next <ChevronRight size={15} aria-hidden="true" />
                </UiButton>
              </div>
            ) : null
          }
        >
          {loading || dashboardLoading ? (
            <div className="ui:flex ui:flex-col ui:gap-3 ui:p-5" aria-label="Loading">
              <Skeleton className="ui:h-4 ui:w-1/3" />
              <Skeleton className="ui:h-[420px] ui:w-full" />
            </div>
          ) : error ? (
            <InlineError>{error}</InlineError>
          ) : !sectionData ? (
            notAvailable("Content not available")
          ) : (
            <div className="ui:overflow-hidden ui:rounded-b-panel">
              {selectedButton === "content" && sectionData.content ? (
                <iframe
                  src={getEmbedUrl(sectionData.content)}
                  title="Content Frame"
                  className="ui:block ui:h-[calc(100dvh-260px)] ui:min-h-[480px] ui:w-full ui:border-0 ui:bg-white"
                  onError={() => setError("Embed failed—check file permissions or try downloading.")}
                />
              ) : selectedButton === "video" && sectionData.tutorial_video ? (
                <iframe
                  src={getEmbedUrl(sectionData.tutorial_video)}
                  title="Video Frame"
                  className="ui:block ui:h-[calc(100dvh-260px)] ui:min-h-[480px] ui:w-full ui:border-0 ui:bg-black"
                  allowFullScreen
                />
              ) : selectedButton === "simulator" && sectionData.editor ? (
                <iframe
                  src={getEmbedUrl(sectionData.editor)}
                  title="Simulator Frame"
                  className="ui:block ui:h-[calc(100dvh-260px)] ui:min-h-[480px] ui:w-full ui:border-0 ui:bg-white"
                />
              ) : selectedButton === "quiz" && sectionData.quiz ? (
                <iframe
                  src={getEmbedUrl(sectionData.quiz)}
                  title="Quiz Frame"
                  className="ui:block ui:h-[calc(100dvh-260px)] ui:min-h-[480px] ui:w-full ui:border-0 ui:bg-white"
                />
              ) : selectedButton === "pdfs" && sectionData.lesson_pdfs_urls && sectionData.lesson_pdfs_urls.length > 0 ? (
                <div className="ui:flex ui:flex-col">
                  <div className="ui:relative">
                    <iframe
                      src={getPdfEmbedUrl(sectionData.lesson_pdfs_urls[currentPdfIndex])}
                      title={`PDF ${currentPdfIndex + 1}`}
                      className="ui:block ui:h-[calc(100dvh-260px)] ui:min-h-[480px] ui:w-full ui:border-0 ui:bg-white"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        document.getElementById('pdf-fallback').style.display = 'flex';
                      }}
                      onLoad={(e) => {
                        try {
                          const iframeDoc = e.target.contentDocument || e.target.contentWindow.document;
                          if (iframeDoc.title.includes('Sign in') || iframeDoc.title.includes('Google')) {
                            e.target.style.display = 'none';
                            document.getElementById('pdf-fallback').style.display = 'flex';
                          }
                        } catch (error) {
                          // Cross-origin — PDF loaded successfully
                        }
                      }}
                    />
                    {/* Blocks Google Drive's built-in open-in-new-tab icon */}
                    <div className="ui:absolute ui:right-0 ui:top-0 ui:z-10 ui:h-[50px] ui:w-[60px] ui:bg-black" style={{ pointerEvents: "all" }} />
                  </div>
                  {/* Shown by the handlers above (display: flex) when the PDF cannot load. */}
                  <div
                    id="pdf-fallback"
                    style={{ display: "none" }}
                    className="ui:min-h-[420px] ui:flex-col ui:items-center ui:justify-center ui:gap-2 ui:p-6 ui:text-center ui:text-[14px] ui:text-muted"
                  >
                    <FileWarning size={22} aria-hidden="true" />
                    <p>This PDF cannot be displayed at the moment. Please contact your trainer.</p>
                  </div>
                </div>
              ) : selectedButton === "pdfs" && (!sectionData.lesson_pdfs_urls || sectionData.lesson_pdfs_urls.length === 0) ? (
                notAvailable("No PDFs available for this lesson.")
              ) : selectedButton === "hint" && sectionData.hint ? (
                <DocumentViewer url={sectionData.hint} />
              ) : (
                notAvailable(`${selectedButton.charAt(0).toUpperCase() + selectedButton.slice(1)} not available`)
              )}
            </div>
          )}
        </Panel>
      </div>

      {showPopup && (
        <Popup
          isOpen={showPopup}
          message={popupMessage}
          onClose={() => setShowPopup(false)}
        />
      )}
    </div>
  );
};

export default Learning;