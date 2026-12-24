// src/components/Trainer/Curriculum.jsx
import { useEffect, useMemo, useState } from "react";
import {
  fetchCourses,
  fetchLessons,
  fetchTrainerLessonProgress,
  updateTrainerLessonProgress,
} from "../../api/trainerAPIservice";
import "../../utils/css/Trainer CSS/Curriculum.css";
import "../../index.css";
import { CheckCircle2, PlayCircle } from "lucide-react";
import { Panel, PageHeader, Select, Skeleton, InlineError, ProgressBar, Button as UiButton } from "../../components/ui";
import { LessonMaterials, LessonViewer, ProgressStatusBadge } from "../../components/course/CurriculumParts";

/* ------------------- ENV / URL HELPERS ------------------- */
const IS_DEV = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const DEV_API = `${window.location.protocol}//${window.location.hostname}:8000`;

const toAbsolute = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) {
    const base = IS_DEV
      ? DEV_API
      : `${window.location.protocol}//${window.location.host}`;
    return `${base}${url}`;
  }
  return url;
};

const makeOfficeViewer = (u) =>
  `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(u)}`;
const makeGooglePDFViewer = (u) =>
  `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(u)}`;

const makeYouTubeEmbed = (u) => {
  if (!u) return null;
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

/* ------------------- ID HELPERS (robust numeric PKs) ------------------- */
const toInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) ? n : null;
};
const getLessonPk = (obj) =>
  toInt(obj?.db_id) ??
  toInt(obj?.id) ??
  toInt(obj?.lesson_id) ??
  toInt(obj?.lesson);
const getCourseId = (obj) =>
  toInt(obj?.courseId) ?? toInt(obj?.course_id) ?? toInt(obj?.course);

/* =========================================================
   MAIN COMPONENT
========================================================= */
const Curriculum = () => {
  const [subjects, setSubjects] = useState([]);            // [{id, name}]
  const [selectedSubjectId, setSelectedSubjectId] = useState(null); // numeric course id

  const [lessons, setLessons] = useState([]);              // full catalog
  const [topics, setTopics] = useState([]);                // lessons filtered by subject
  const [selectedTopic, setSelectedTopic] = useState(null);// full lesson object

  const [progressMap, setProgressMap] = useState({});      // { [lessonId:number]: {...} }
  const [savingKey, setSavingKey] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [viewerUrl, setViewerUrl] = useState("");
  const [rawUrl, setRawUrl] = useState("");
  const [isPdfNative, setIsPdfNative] = useState(false);

  /* ------------------- LOAD DATA ------------------- */
  useEffect(() => {
    const loadAll = async () => {
      try {
        setLoading(true);
        const [coursesRes, lessonsRes, progressRes] = await Promise.all([
          fetchCourses(),
          fetchLessons(),
          fetchTrainerLessonProgress(),
        ]);

        // Subjects (courses)
        if (coursesRes.success) {
          const arr = Array.isArray(coursesRes.data) ? coursesRes.data : [];
          const uniqueSubjects = arr.map((c) => ({
            id: toInt(c.id) ?? toInt(c.course_id),           // numeric
            name: c.course_name ?? c.name ?? c.title ?? "—",
          })).filter((c) => c.id != null);
          setSubjects(uniqueSubjects);
        } else {
          setError("Failed to load courses.");
          setSubjects([]);
        }

        // Lessons (full catalog) – your API normalizer should already give numeric ids
        if (lessonsRes.success) {
          const arr = Array.isArray(lessonsRes.data) ? lessonsRes.data : [];
          // Ensure numeric fallbacks just in case
          const normalized = arr.map((l) => ({
            ...l,
            db_id: getLessonPk(l),
            courseId: getCourseId(l),
          }));
          setLessons(normalized);
        } else {
          setLessons([]);
        }

        // Progress rows (only touched lessons) → map keyed by numeric PK
        if (progressRes.success && Array.isArray(progressRes.data)) {
          const map = {};
          for (const row of progressRes.data) {
            const pk = getLessonPk(row);
            if (pk == null) continue;
            map[pk] = {
              status: row.status ?? "not_started",
              percent: row.percent ?? 0,
              started_at: row.started_at ?? null,
              completed_at: row.completed_at ?? null,
              last_accessed_at: row.last_accessed_at ?? null,
            };
          }
          setProgressMap(map);
        } else {
          setProgressMap({});
        }
      } catch (e) {
        console.error(e);
        setError("Unexpected error while loading curriculum.");
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, []);

  /* ------------------- FILTER TOPICS ------------------- */
  useEffect(() => {
    if (selectedSubjectId != null && lessons.length > 0) {
      const filtered = lessons.filter((l) => getCourseId(l) === selectedSubjectId);
      setTopics(filtered);
      setSelectedTopic(null);
      setViewerUrl("");
      setRawUrl("");
      setIsPdfNative(false);
    } else {
      setTopics([]);
      setSelectedTopic(null);
    }
  }, [selectedSubjectId, lessons]);

  /* ------------------- SELECT TOPIC ------------------- */
  const handleTopicSelect = (lessonPkStr) => {
    const lessonPk = toInt(lessonPkStr);
    const selectedLesson = topics.find((l) => getLessonPk(l) === lessonPk);
    setSelectedTopic(selectedLesson || null);
    setViewerUrl("");
    setRawUrl("");
    setIsPdfNative(false);
  };

  /* ------------------- VIEWER ------------------- */
  const buildViewerForUrl = (absUrl) => {
    const yt = makeYouTubeEmbed(absUrl);
    if (yt) return { url: yt, kind: "youtube" };

    const lower = absUrl.toLowerCase();

    if (IS_DEV) {
      if (lower.endsWith(".pdf")) return { url: absUrl, kind: "pdf-native" };
      if (/\.(ppt|pptx|doc|docx)$/i.test(lower))
        return { url: "", kind: "office-dev" };
      return { url: absUrl, kind: "direct" };
    }

    if (/\.(ppt|pptx|doc|docx)$/i.test(lower))
      return { url: makeOfficeViewer(absUrl), kind: "office" };
    if (lower.endsWith(".pdf"))
      return { url: makeGooglePDFViewer(absUrl), kind: "pdf" };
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
    } else {
      setViewerUrl(vUrl);
    }
  };

  /* ------------------- PROGRESS ------------------- */
  const selectedProgress = useMemo(() => {
    const pk = getLessonPk(selectedTopic || {});
    if (pk == null) return { status: "not_started", percent: 0 };
    return progressMap[pk] || { status: "not_started", percent: 0 };
  }, [selectedTopic, progressMap]);

  const updateProgress = async (action) => {
    const pk = getLessonPk(selectedTopic || {});
    if (pk == null) {
      alert("Lesson ID missing. Please refresh.");
      console.warn("No numeric PK for selected lesson:", selectedTopic);
      return;
    }

    const key = `${pk}:${action}`;
    setSavingKey(key);

    try {
      const res = await updateTrainerLessonProgress(pk, action); // API coerces to int too
      if (!res.success) {
        alert(
          typeof res.error === "object"
            ? JSON.stringify(res.error)
            : "Failed to update progress"
        );
        return;
      }
      setProgressMap((prev) => {
        const next = { ...prev };
        const now = new Date().toISOString();
        if (!next[pk]) next[pk] = { status: "not_started", percent: 0 };
        if (action === "start") {
          next[pk] = {
            ...next[pk],
            status: "in_progress",
            started_at: next[pk].started_at || now,
          };
        } else if (action === "complete") {
          next[pk] = {
            ...next[pk],
            status: "completed",
            percent: 100,
            started_at: next[pk].started_at || now,
            completed_at: now,
          };
        }
        return next;
      });
    } catch (e) {
      console.error(e);
      alert("Error updating progress.");
    } finally {
      setSavingKey(null);
    }
  };

  /* ------------------- RENDER ------------------- */
  if (loading) {
    return (
      <div className="ui-scope">
        <PageHeader title="Curriculum" />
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

  const lessonPk = getLessonPk(selectedTopic || {});

  return (
    <div className="ui-scope">
      <PageHeader title="Curriculum" description="Open lesson materials and track your delivery progress." />

      <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5 ui:xl:sticky ui:xl:top-20">
          <Panel title="Select a lesson" bodyClassName="ui:flex ui:flex-col ui:gap-4 ui:p-5">
            {/* Subject (course) selector — value is numeric course id */}
            <Select
              id="cur-subject"
              label="Subject"
              value={selectedSubjectId ?? ""}
              onChange={(e) => {
                const id = toInt(e.target.value);
                setSelectedSubjectId(id);
              }}
            >
              <option value="">Select a Subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>

            {/* Topic (lesson) selector — value is numeric lesson pk */}
            {selectedSubjectId != null && (
              <Select
                id="cur-topic"
                label="Topic"
                onChange={(e) => handleTopicSelect(e.target.value)}
                value={getLessonPk(selectedTopic || {}) ?? ""}
              >
                <option value="">Select a Topic</option>
                {topics.map((l) => {
                  const lid = getLessonPk(l);
                  return (
                    <option key={lid ?? l.name} value={lid ?? ""}>
                      {l.name}
                    </option>
                  );
                })}
              </Select>
            )}

            {selectedTopic && (
              <div className="ui:border-t ui:border-line ui:pt-4">
                <div className="ui:mb-2 ui:text-[12px] ui:font-semibold ui:uppercase ui:tracking-[0.04em] ui:text-muted">Materials</div>
                <LessonMaterials topic={selectedTopic} activeUrl={rawUrl} toAbsolute={toAbsolute} onOpen={handleContentDisplay} />
              </div>
            )}
          </Panel>

          {selectedTopic && (
            <Panel title="Lesson progress" bodyClassName="ui:p-5">
              <div className="ui:mb-3 ui:flex ui:items-center ui:justify-between ui:text-[13px]">
                <span className="ui:text-muted">Status</span>
                <ProgressStatusBadge status={selectedProgress.status} />
              </div>
              <div className="ui:flex ui:items-baseline ui:justify-between ui:text-[13px]">
                <span className="ui:text-muted">Percent</span>
                <span className="ui-num ui:text-[18px] ui:font-semibold ui:text-fg">{selectedProgress.percent ?? 0}%</span>
              </div>
              <ProgressBar value={Number(selectedProgress.percent) || 0} label="Lesson progress" className="ui:mt-2" />

              {selectedProgress.status !== "completed" && (
                <div className="ui:mt-4 ui:grid ui:grid-cols-1 ui:gap-2">
                  <UiButton
                    disabled={savingKey === `${lessonPk}:start`}
                    onClick={() => updateProgress("start")}
                  >
                    <PlayCircle size={15} aria-hidden="true" />
                    {savingKey === `${lessonPk}:start` ? "..." : "Mark Started"}
                  </UiButton>
                  <UiButton
                    variant="primary"
                    disabled={savingKey === `${lessonPk}:complete`}
                    onClick={() => updateProgress("complete")}
                  >
                    <CheckCircle2 size={15} aria-hidden="true" />
                    {savingKey === `${lessonPk}:complete` ? "..." : "Mark Completed"}
                  </UiButton>
                </div>
              )}
            </Panel>
          )}
        </div>

        <Panel title={selectedTopic ? selectedTopic.name : "Lesson content"}>
          <LessonViewer
            topic={selectedTopic}
            isDev={IS_DEV}
            rawUrl={rawUrl}
            viewerUrl={viewerUrl}
            isPdfNative={isPdfNative}
            pdfFallbackText="PDF preview not supported."
          />
        </Panel>
      </div>
    </div>
  );
};

export default Curriculum;
