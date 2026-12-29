import { useState, useEffect } from "react";
import { fetchLessons, fetchCourses, fetchAdminDashboard } from "../../api/adminAPIservice";
import "../../utils/css/Trainer CSS/Curriculum.css";
import { Panel, PageHeader, Select, Skeleton, InlineError } from "../../components/ui";
import { LessonMaterials, LessonViewer } from "../../components/course/CurriculumParts";
import TraineeCurriculum from "./TraineeCurriculum";

const IS_DEV = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const DEV_API = `${window.location.protocol}//${window.location.hostname}:8000`;

const toAbsolute = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) {
    const base = IS_DEV ? DEV_API : `${window.location.protocol}//${window.location.host}`;
    return `${base}${url}`;
  }
  return url;
};

const makeOfficeViewer = (u) =>
  `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(u)}`;
const makeGooglePDFViewer = (u) =>
  `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(u)}`;

const makeYouTubeEmbed = (u) => {
  if (u.includes("youtube.com/watch?v=")) {
    const id = u.split("watch?v=")[1].split("&")[0];
    return `https://www.youtube.com/embed/${id}?rel=0&showinfo=0&fs=1`;
  }
  if (u.includes("youtu.be/")) {
    const id = u.split("youtu.be/")[1].split("?")[0];
    return `https://www.youtube.com/embed/${id}?rel=0&showinfo=0&fs=1`;
  }
  return null;
};

// eslint-disable-next-line react/prop-types
const Courses = ({ embedded = false }) => {
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [filteredSubjects, setFilteredSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [viewerUrl, setViewerUrl] = useState("");
  const [rawUrl, setRawUrl] = useState("");
  const [isPdfNative, setIsPdfNative] = useState(false);

  // Load Departments and Courses
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Fetch departments from admin dashboard
        const dashboardResult = await fetchAdminDashboard();
        if (dashboardResult.success && dashboardResult.data.departments) {
          const departmentsData = dashboardResult.data.departments;
          const uniqueDepartments = departmentsData
            .filter(dept => dept.department && typeof dept.department === 'string' && dept.department.trim() !== '')
            .map((dept, index) => ({
              name: dept.department.trim(),
              id: `dept-${index}`
            }));
          
          setDepartments(uniqueDepartments);
        }
        
        // Fetch courses for subjects
        const coursesResult = await fetchCourses();
        if (coursesResult.success) {
          const courses = coursesResult.data || [];
          console.log("Raw courses data:", courses);
          
          const uniqueSubjects = courses.map((course) => ({
            id: course.course_id,
            name: course.course_name,
            // A subject can belong to several departments; keep them all
            departments: (Array.isArray(course.department) ? course.department : [course.department]).filter(Boolean),
          }));
          console.log("Processed subjects with departments:", uniqueSubjects);
          setSubjects(uniqueSubjects);
        }
      } catch (err) {
        console.error("Unexpected error:", err);
        setError("An unexpected error occurred.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Load Lessons
  useEffect(() => {
    const loadLessons = async () => {
      try {
        const result = await fetchLessons();
        if (result.success) {
          setLessons(Array.isArray(result.data) ? result.data : []);
        } else {
          setLessons([]);
        }
      } catch (err) {
        console.error("Unexpected error:", err);
        setLessons([]);
      }
    };
    loadLessons();
  }, []);

  // Filter subjects by department
  useEffect(() => {
    console.log("Selected department:", selectedDepartment);
    console.log("All subjects:", subjects);
    
    if (selectedDepartment) {
      // Show department names from subjects for comparison
      const subjectDepartments = subjects.map(s => s.departments);
      console.log("Department names in subjects:", subjectDepartments);
      
      const filtered = subjects.filter(
        (subject) => subject.departments.includes(selectedDepartment)
      );
      console.log("Filtered subjects for department:", filtered);
      console.log("Filter comparison results:");
      subjects.forEach(subject => {
        console.log(`Subject: ${subject.name}, Depts: "${subject.departments}" includes "${selectedDepartment}" = ${subject.departments.includes(selectedDepartment)}`);
      });
      setFilteredSubjects(filtered);
      setSelectedSubject("");
      setTopics([]);
      setSelectedTopic(null);
      setViewerUrl("");
      setRawUrl("");
      setIsPdfNative(false);
    } else {
      // Reset to all subjects when no department is selected
      setFilteredSubjects(subjects);
      setSelectedSubject("");
      setTopics([]);
      setSelectedTopic(null);
      setViewerUrl("");
      setRawUrl("");
      setIsPdfNative(false);
    }
  }, [selectedDepartment, subjects]);

  // Filter topics by subject
  useEffect(() => {
    if (selectedSubject && lessons.length > 0) {
      const filtered = lessons.filter((lesson) => lesson.courseName === selectedSubject);
      setTopics(filtered);
      setSelectedTopic(null);
      setViewerUrl("");
      setRawUrl("");
      setIsPdfNative(false);
    }
  }, [selectedSubject, lessons]);

  const handleTopicSelect = (topicName) => {
    const selectedLesson = topics.find((lesson) => lesson.name === topicName);
    setSelectedTopic(selectedLesson || null);
    setViewerUrl("");
    setRawUrl("");
    setIsPdfNative(false);
  };

  // Decide best viewer for URL (dev vs prod)
  const buildViewerForUrl = (absUrl) => {
    const yt = makeYouTubeEmbed(absUrl);
    if (yt) return { url: yt, kind: "youtube" };

    const lower = absUrl.toLowerCase();

    if (IS_DEV) {
      if (lower.endsWith(".pdf")) return { url: absUrl, kind: "pdf-native" };
      if (/\.(ppt|pptx|doc|docx)$/.test(lower)) return { url: "", kind: "office-dev" };
      return { url: absUrl, kind: "direct" };
    }

    if (/\.(ppt|pptx|doc|docx)$/.test(lower)) return { url: makeOfficeViewer(absUrl), kind: "office" };
    if (lower.endsWith(".pdf")) return { url: makeGooglePDFViewer(absUrl), kind: "pdf" };
    return { url: absUrl, kind: "direct" };
  };

  const handleContentDisplay = (url) => {
    if (!url) return;
    const abs = toAbsolute(url);
    setRawUrl(abs);
    setIsPdfNative(false);

    const { url: vUrl, kind } = buildViewerForUrl(abs);
    if (kind === "pdf-native") {
      setIsPdfNative(true);
      setViewerUrl(abs);
      return;
    }
    setViewerUrl(vUrl);
  };

  if (loading) {
    return (
      <div className="ui-scope">
        {!embedded && <PageHeader title="Curriculum" />}
        <div className="ui:grid ui:gap-5 ui:xl:grid-cols-[340px_minmax(0,1fr)]">
          <Panel bodyClassName="ui:flex ui:flex-col ui:gap-3 ui:p-5" aria-label="Loading...">
            <Skeleton className="ui:h-4 ui:w-24" />
            <Skeleton className="ui:h-10 ui:w-full" />
            <Skeleton className="ui:h-10 ui:w-full" />
          </Panel>
          <Panel bodyClassName="ui:p-5"><Skeleton className="ui:h-[420px] ui:w-full" /></Panel>
        </div>
      </div>
    );
  }
  if (error) return <div className="ui-scope"><Panel><InlineError>Error: {error}</InlineError></Panel></div>;

  return (
    <div className="ui-scope">
      {!embedded && <PageHeader title="Curriculum" description="Browse lesson plans, slides and tutorial videos by department and subject." />}

      <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[340px_minmax(0,1fr)]">
        <Panel title="Select a lesson" bodyClassName="ui:flex ui:flex-col ui:gap-4 ui:p-5" className="ui:xl:sticky ui:xl:top-20">
          <Select
            id="cur-department"
            label="Department"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            hint={`${departments.length} unique departments found`}
          >
            <option value="">Select a Department</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.name}>
                {dept.name}
              </option>
            ))}
          </Select>

          {selectedDepartment && (
            <Select
              id="cur-subject"
              label="Subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
            >
              <option value="">Select a Subject</option>
              {filteredSubjects.map((subject) => (
                  <option key={subject.id} value={subject.name}>
                    {subject.name}
                  </option>
                ))}
            </Select>
          )}

          {selectedSubject && (
            <Select
              id="cur-topic"
              label="Topic"
              onChange={(e) => handleTopicSelect(e.target.value)}
              value={selectedTopic?.name ?? ""}
            >
              <option value="">Select a Topic</option>
              {topics.map((lesson) => (
                <option key={lesson.id} value={lesson.name}>
                  {lesson.name}
                </option>
              ))}
            </Select>
          )}

          {selectedTopic && (
            <div className="ui:border-t ui:border-line ui:pt-4">
              <div className="ui:mb-2 ui:text-[12px] ui:font-semibold ui:uppercase ui:tracking-[0.04em] ui:text-muted">Materials</div>
              <LessonMaterials topic={selectedTopic} activeUrl={rawUrl} toAbsolute={toAbsolute} onOpen={handleContentDisplay} />
            </div>
          )}
        </Panel>

        <Panel title={selectedTopic ? selectedTopic.name : "Lesson content"}>
          <LessonViewer
            topic={selectedTopic}
            isDev={IS_DEV}
            rawUrl={rawUrl}
            viewerUrl={viewerUrl}
            isPdfNative={isPdfNative}
            devNote="Online viewers can’t access localhost."
            pdfFallbackText="PDF preview not supported by this browser."
            showOpenLink
          />
        </Panel>
      </div>
    </div>
  );
};

const TABS = [
  { value: "trainer", label: "Trainer curriculum" },
  { value: "trainee", label: "Trainee curriculum" },
];
const tabClass = (active) =>
  `ui:h-8 ui:rounded-[7px] ui:px-3.5 ui:text-[13px] ui:font-medium ui:transition-colors ${
    active ? "ui:bg-surface ui:text-fg ui:shadow-card" : "ui:text-muted ui:hover:text-fg"
  }`;

// Trainer curriculum (courses / course lessons) and trainee curriculum (subjects / lessons)
const Curriculum = () => {
  const [tab, setTab] = useState(() => localStorage.getItem("adminCurriculumTab") || "trainer");
  const choose = (t) => { setTab(t); localStorage.setItem("adminCurriculumTab", t); };
  return (
    <div className="ui-scope">
      <PageHeader title="Curriculum" description="Browse lesson plans, slides and videos by department: the trainer curriculum, or the subjects and lessons trainees see." />
      <div className="ui:mb-4 ui:inline-flex ui:gap-1 ui:rounded-control ui:border ui:border-line ui:bg-subtle ui:p-1" role="tablist" aria-label="Curriculum type">
        {TABS.map((t) => (
          <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} className={tabClass(tab === t.value)} onClick={() => choose(t.value)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "trainee" ? <TraineeCurriculum /> : <Courses embedded />}
    </div>
  );
};

export default Curriculum;