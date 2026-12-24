// src/components/TrainerProgress.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  fetchTrainerLessonProgress,   // progress rows for touched lessons
  fetchTrainerCourseProgress,   // per-course summary (codes, sanity)
  updateTrainerLessonProgress,  // POST: { lesson: <int>, action: "start"|"complete" }
  fetchLessons,                 // FULL lesson catalog
  fetchCourses,                 // course meta (id, course_code, course_name)
} from "../../api/trainerAPIservice";
import "../../utils/css/Trainer CSS/TrainerProgress.css";
import { Play, CheckCheck, CheckCircle2 } from "lucide-react";
import { PageHeader, Panel, Badge as UiBadge, Button as UiButton, ProgressBar, InlineError, EmptyState } from "../../components/ui";
import { DataTable, TableLoading, tdClass } from "../../components/ui/DataTable";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");
const fmtDate = (v) => (v ? new Date(v).toLocaleString() : "—");

/* ---------------- helpers ---------------- */

const toArray = (d) =>
  Array.isArray(d)
    ? d
    : Array.isArray(d?.results)
    ? d.results
    : Array.isArray(d?.data)
    ? d.data
    : [];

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

const pick = (...vals) =>
  vals.find((v) => v !== undefined && v !== null && v !== "") ?? "—";

const Badge = ({ status }) => {
  const s = (status || "").toLowerCase();
  const map = {
    completed: "success",
    in_progress: "warning",
    "in progress": "warning",
    not_started: "secondary",
    "not started": "secondary",
  };
  const tone = map[s] || "secondary";
  const label =
    s === "in_progress"
      ? "In Progress"
      : (s || "—").replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return <UiBadge tone={tone === "secondary" ? "neutral" : tone}>{label}</UiBadge>;
};

/* --------------- main ---------------- */

const TrainerProgress = () => {
  // catalogs
  const [lessonCatalog, setLessonCatalog] = useState([]); // all lessons
  const [courseCatalog, setCourseCatalog] = useState([]); // course meta

  // progress + summary
  const [lessonProgress, setLessonProgress] = useState([]); // touched lessons only
  const [courseSummary, setCourseSummary] = useState([]);   // backend per-course summary

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [updatingKey, setUpdatingKey] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [lc, lp, cs, cc] = await Promise.all([
          fetchLessons(),
          fetchTrainerLessonProgress(),
          fetchTrainerCourseProgress(),
          fetchCourses(),
        ]);

        if (!lc.success) throw lc.error;
        setLessonCatalog(toArray(lc.data));

        setLessonProgress(lp.success ? toArray(lp.data) : []);
        setCourseSummary(cs.success ? toArray(cs.data) : []);
        setCourseCatalog(cc.success ? toArray(cc.data) : []);
      } catch (e) {
        console.error(e);
        setErr("Failed to load trainer progress. Please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /* ---------- build maps ---------- */

  // lessonId -> progress row
  const progressByLessonId = useMemo(() => {
    const m = new Map();
    for (const p of toArray(lessonProgress)) {
      const lid = getLessonPk(p);
      if (lid != null) m.set(lid, p);
    }
    return m;
  }, [lessonProgress]);

  // courseId -> { code, name }
  const courseMetaById = useMemo(() => {
    const m = new Map();

    // from /courses/
    for (const c of toArray(courseCatalog)) {
      const cid = toInt(c.id) ?? toInt(c.course_id) ?? toInt(c.pk);
      if (cid != null) {
        m.set(cid, {
          id: cid,
          code: pick(c.course_code, c.course_id, c.code, c.slug),
          name: pick(c.course_name, c.name, c.title),
        });
      }
    }

    // backfill from course summary
    for (const c of toArray(courseSummary)) {
      const cid = toInt(c.course_id) ?? toInt(c.id);
      if (cid == null) continue;
      const prev = m.get(cid) || {};
      m.set(cid, {
        id: cid,
        code: prev.code ?? pick(c.course_code),
        name: prev.name ?? pick(c.course_name),
      });
    }

    // last resort: derive from lessons
    for (const l of toArray(lessonCatalog)) {
      const cid = getCourseIdFromLesson(l);
      if (cid == null) continue;
      const prev = m.get(cid) || {};
      m.set(cid, {
        id: cid,
        code: prev.code ?? pick(l.course_code),
        name: prev.name ?? pick(l.courseName, l.course_name),
      });
    }

    return m;
  }, [courseCatalog, courseSummary, lessonCatalog]);

  // group FULL lesson catalog by course
  const lessonsByCourse = useMemo(() => {
    const m = new Map();
    for (const l of toArray(lessonCatalog)) {
      const cid = getCourseIdFromLesson(l);
      if (cid == null) continue;
      if (!m.has(cid)) m.set(cid, []);
      m.get(cid).push(l);
    }
    return m;
  }, [lessonCatalog]);

  // build render sections from catalog + merged progress
  const sections = useMemo(() => {
    const out = [];
    for (const [courseId, courseLessons] of lessonsByCourse.entries()) {
      const meta = courseMetaById.get(courseId) || {
        id: courseId,
        code: "",
        name: "—",
      };

      // merge per-lesson progress (default to not_started)
      const mergedLessons = courseLessons.map((L) => {
        const lid = getLessonPk(L) ?? toInt(L.id);
        const p = lid != null ? progressByLessonId.get(lid) : null;
        return {
          lessonId: lid,
          lessonName: pick(L.name, L.lesson_name, L.title),
          status: (p?.status || "not_started"),
          percent: p?.percent ?? 0,
          started_at: p?.started_at ?? null,
          completed_at: p?.completed_at ?? null,
          last_accessed_at: p?.last_accessed_at ?? null,
        };
      });

      // compute counts from merged data (truth is catalog, not progress list)
      const total = mergedLessons.length;
      const done = mergedLessons.filter(
        (r) => (r.status || "").toLowerCase() === "completed"
      ).length;
      const percent = total ? Math.round((done / total) * 100) : 0;

      out.push({
        id: courseId,
        code: meta.code,
        name: meta.name,
        totalLessons: total,
        completedLessons: done,
        percent,                // derive from catalog to avoid mismatches
        lessons: mergedLessons,
      });
    }

    // sort by percent desc, then by name
    out.sort(
      (a, b) =>
        (b.percent - a.percent) ||
        String(a.name).localeCompare(String(b.name))
    );
    return out;
  }, [lessonsByCourse, courseMetaById, progressByLessonId]);

  // overall
  const overall = useMemo(() => {
    const total = sections.reduce((a, s) => a + s.totalLessons, 0);
    const done = sections.reduce((a, s) => a + s.completedLessons, 0);
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [sections]);

  /* ---------- update ---------- */

  const handleUpdate = async (_courseId, lessonRow, action) => {
    const lessonId = getLessonPk(lessonRow);
    if (!lessonId) return;

    const key = `${lessonId}:${action}`;
    setUpdatingKey(key);
    try {
      const res = await updateTrainerLessonProgress(lessonId, action);
      if (!res.success) {
        alert("Failed to update progress");
        return;
      }

      // optimistic local merge
      setLessonProgress((prev) => {
        const next = toArray(prev).slice();
        const idx = next.findIndex((p) => getLessonPk(p) === lessonId);
        const nowISO = new Date().toISOString();
        const base =
          idx >= 0
            ? { ...next[idx] }
            : { lesson: lessonId, percent: 0, status: "not_started" };

        if (action === "start") {
          base.status = "in_progress";
          base.started_at = base.started_at || nowISO;
        } else if (action === "complete") {
          base.status = "completed";
          base.percent = 100;
          base.started_at = base.started_at || nowISO;
          base.completed_at = nowISO;
        }

        if (idx >= 0) next[idx] = base;
        else next.push(base);
        return next;
      });

      // refresh server summary (optional, our header already derives)
      const cs = await fetchTrainerCourseProgress();
      if (cs.success) setCourseSummary(toArray(cs.data));
    } catch (e) {
      console.error(e);
      alert("Error updating progress");
    } finally {
      setUpdatingKey(null);
    }
  };

  /* ---------- render ---------- */

  if (loading) return <div className="ui-scope"><PageHeader title="Trainer Progress" /><Panel><TableLoading /></Panel></div>;
  if (err) return <div className="ui-scope"><PageHeader title="Trainer Progress" /><InlineError>{err}</InlineError></div>;

  return (
    <div className="ui-scope">
      <PageHeader
        title="Trainer Progress"
        description="Mark lessons as started or completed as you teach them."
        actions={
          <div className="ui:w-60">
            <div className="ui:flex ui:items-baseline ui:justify-between ui:text-[12.5px]">
              <span className="ui:font-medium ui:text-muted">Overall · {overall.done} / {overall.total} lessons</span>
              <span className="ui-num ui:text-[15px] ui:font-semibold ui:text-fg">{overall.pct}%</span>
            </div>
            <ProgressBar value={overall.pct} label="Overall progress" className="ui:mt-1.5" />
          </div>
        }
      />

      {sections.length === 0 ? (
        <Panel><EmptyState title="No courses found." /></Panel>
      ) : (
        <div className="ui:flex ui:flex-col ui:gap-4">
          {sections.map((course) => (
            <Panel
              key={course.id}
              as="section"
              title={
                <span className="ui:flex ui:flex-wrap ui:items-baseline ui:gap-x-2">
                  <span className="ui-num">{course.code || "—"}</span>
                  <span>{course.name}</span>
                </span>
              }
              description={`${course.completedLessons} / ${course.totalLessons} lessons`}
              actions={
                <span className="ui-num ui:rounded-full ui:bg-white/15 ui:px-3 ui:py-1 ui:text-[14px] ui:font-semibold ui:text-on-brand" aria-label={`Course completion ${course.percent || 0}%`}>
                  {course.percent || 0}%
                </span>
              }
            >
              <DataTable label={`Lessons in ${course.name}`} minWidth={980} headers={["Lesson", "Status", "Percent", "Started", "Completed", "Last Accessed", "Actions"]}>
                {course.lessons.map((l) => {
                  const lid = getLessonPk(l);
                  const updatingStart = updatingKey === `${lid}:start`;
                  const updatingComplete = updatingKey === `${lid}:complete`;
                  return (
                    <tr key={lid ?? `${course.id}-${l.lessonName}`}>
                      <td className={`${tdMid} ui:font-medium`}>{l.lessonName}</td>
                      <td className={tdMid}><Badge status={l.status} /></td>
                      <td className={`${tdMid} ui-num`}>{l.percent}%</td>
                      <td className={`${tdMid} ui:whitespace-nowrap ui:text-muted`}>{fmtDate(l.started_at)}</td>
                      <td className={`${tdMid} ui:whitespace-nowrap ui:text-muted`}>{fmtDate(l.completed_at)}</td>
                      <td className={`${tdMid} ui:whitespace-nowrap ui:text-muted`}>{fmtDate(l.last_accessed_at)}</td>
                      <td className={tdMid}>
                        {l.status !== "completed" ? (
                          <div className="ui:flex ui:gap-2">
                            <UiButton
                              size="sm"
                              disabled={updatingStart}
                              onClick={() => handleUpdate(course.id, l, "start")}
                            >
                              <Play size={13} aria-hidden="true" /> {updatingStart ? "..." : "Mark Started"}
                            </UiButton>
                            <UiButton
                              size="sm"
                              variant="primary"
                              disabled={updatingComplete}
                              onClick={() => handleUpdate(course.id, l, "complete")}
                            >
                              <CheckCheck size={14} aria-hidden="true" /> {updatingComplete ? "..." : "Mark Completed"}
                            </UiButton>
                          </div>
                        ) : (
                          <span className="ui:inline-flex ui:items-center ui:gap-1.5 ui:font-semibold ui:text-success-text">
                            <CheckCircle2 size={15} aria-hidden="true" /> Done
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </DataTable>
              <p className="ui:border-t ui:border-line ui:px-5 ui:py-2.5 ui:text-[12px] ui:text-muted">
                Showing {course.lessons.length} record
                {course.lessons.length !== 1 ? "s" : ""}
              </p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
};

export default TrainerProgress;
