import { useEffect, useState } from "react";
import { BookOpen, PlayCircle, FileText, CircleHelp, ExternalLink, ChevronRight } from "lucide-react";
import { fetchDepartments, fetchAdminSubjects, fetchAdminSubjectLessons } from "../../api/adminAPIservice";
import { Panel, Select, Skeleton, InlineError, EmptyState } from "../../components/ui";
import { getEmbedUrl, getPdfEmbedUrl } from "../../utils/lessonEmbeds";

// What a trainee of the chosen department sees: Subject -> Lessons -> materials.
const materialsOf = (lesson) => [
  { key: "content", label: "Content", icon: BookOpen, url: lesson.content, embed: getEmbedUrl },
  { key: "video", label: "Tutorial Video", icon: PlayCircle, url: lesson.tutorial_video, embed: getEmbedUrl },
  ...(lesson.lesson_pdfs_urls || []).map((u, i, all) => ({
    key: `pdf-${i}`, label: all.length > 1 ? `PDF ${i + 1}` : "PDF", icon: FileText, url: u, embed: getPdfEmbedUrl,
  })),
  { key: "quiz", label: "Quiz", icon: CircleHelp, url: lesson.quiz, embed: getEmbedUrl },
].filter((m) => m.url);

export default function TraineeCurriculum() {
  const [departments, setDepartments] = useState([]);
  const [department, setDepartment] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [lessons, setLessons] = useState([]);
  const [lessonId, setLessonId] = useState("");
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState({ subjects: false, lessons: false });
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDepartments().then((r) => { if (r.success) setDepartments(r.data || []); });
  }, []);

  // Subjects for the department
  useEffect(() => {
    setSubjects([]); setSubjectId(""); setError(null);
    if (!department) return;
    let stale = false;
    setLoading((l) => ({ ...l, subjects: true }));
    fetchAdminSubjects(department).then((r) => {
      if (stale) return;
      if (r.success) setSubjects(r.data || []); else setError(r.error);
      setLoading((l) => ({ ...l, subjects: false }));
    });
    return () => { stale = true; };
  }, [department]);

  // Lessons of the subject, as that department's trainees see them
  useEffect(() => {
    setLessons([]); setLessonId(""); setMaterial(null);
    if (!subjectId) return;
    let stale = false;
    setLoading((l) => ({ ...l, lessons: true }));
    fetchAdminSubjectLessons(subjectId, department).then((r) => {
      if (stale) return;
      if (r.success) setLessons(r.data || []); else setError(r.error);
      setLoading((l) => ({ ...l, lessons: false }));
    });
    return () => { stale = true; };
  }, [subjectId, department]);

  const lesson = lessons.find((l) => String(l.id) === String(lessonId)) || null;
  const materials = lesson ? materialsOf(lesson) : [];

  // Open the first material when a lesson is picked
  useEffect(() => { setMaterial(materials[0] || null); }, [lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[340px_minmax(0,1fr)]">
      <Panel title="Select a lesson" bodyClassName="ui:flex ui:flex-col ui:gap-4 ui:p-5" className="ui:xl:sticky ui:xl:top-20">
        {error && <InlineError>{error}</InlineError>}
        <Select id="tc-department" label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="">Select a Department</option>
          {departments.map((d) => <option key={d.value ?? d} value={d.value ?? d}>{d.label ?? d}</option>)}
        </Select>

        {department && (loading.subjects ? <Skeleton className="ui:h-10 ui:w-full" /> : (
          <Select id="tc-subject" label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}
            hint={subjects.length ? `${subjects.length} ${subjects.length === 1 ? "subject" : "subjects"} for ${department}` : `No subjects for ${department} yet.`}>
            <option value="">Select a Subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        ))}

        {subjectId && (loading.lessons ? <Skeleton className="ui:h-10 ui:w-full" /> : (
          <Select id="tc-lesson" label="Lesson" value={lessonId} onChange={(e) => setLessonId(e.target.value)}
            hint={lessons.length ? null : `No lessons in this subject for ${department} yet.`}>
            <option value="">Select a Lesson</option>
            {lessons.map((l) => <option key={l.id} value={l.id}>{l.position ? `${l.position}. ` : ""}{l.name}</option>)}
          </Select>
        ))}

        {lesson && (
          <div className="ui:border-t ui:border-line ui:pt-4">
            <div className="ui:mb-2 ui:text-[12px] ui:font-semibold ui:uppercase ui:tracking-[0.04em] ui:text-muted">Materials</div>
            {materials.length === 0 ? (
              <p className="ui:text-[13px] ui:text-muted">No materials attached to this lesson.</p>
            ) : (
              <div className="ui:flex ui:flex-col ui:gap-2">
                {materials.map((m) => {
                  const active = material?.key === m.key;
                  const Icon = m.icon;
                  return (
                    <button key={m.key} type="button" onClick={() => setMaterial(m)} aria-pressed={active}
                      className={`ui:flex ui:items-center ui:gap-3 ui:rounded-control ui:border ui:px-3 ui:py-2.5 ui:text-left ui:text-[13.5px] ui:font-medium ui:transition-colors ${
                        active ? "ui:border-primary ui:bg-primary-soft ui:text-primary-text" : "ui:border-line ui:text-fg ui:hover:border-line-strong ui:hover:bg-hover"}`}>
                      <span className={`ui:grid ui:size-8 ui:shrink-0 ui:place-items-center ui:rounded-control ${active ? "ui:bg-primary ui:text-on-primary" : "ui:bg-brand-soft ui:text-brand-text"}`}>
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="ui:flex-1">{m.label}</span>
                      <ChevronRight size={15} className="ui:text-muted" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Panel>

      <Panel
        title={lesson ? lesson.name : "Lesson content"}
        actions={material ? (
          <a href={material.url} target="_blank" rel="noreferrer" className="ui:inline-flex ui:items-center ui:gap-1 ui:text-[13px] ui:font-medium ui:text-on-brand ui:no-underline ui:hover:underline">
            Open in new tab <ExternalLink size={14} aria-hidden="true" />
          </a>
        ) : null}
      >
        {material ? (
          <iframe key={material.key + lessonId} src={material.embed(material.url)} title={`${lesson.name}: ${material.label}`}
            className="ui:block ui:h-[70vh] ui:w-full ui:border-0" allow="autoplay; fullscreen" allowFullScreen />
        ) : (
          <div className="ui:p-8">
            <EmptyState title={lesson ? "No materials attached to this lesson." : "Select a lesson to view content"}
              description={lesson ? null : "Pick a department, subject and lesson to see exactly what that department's trainees see."} />
          </div>
        )}
      </Panel>
    </div>
  );
}
