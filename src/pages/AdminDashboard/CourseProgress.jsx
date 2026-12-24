// src/components/CourseProgress.jsx  (Admin view)
import React, { useEffect, useMemo, useState } from "react";
import { fetchAdminLessonRows } from "../../api/adminAPIservice";
import "../../utils/css/Trainer CSS/TrainerProgress.css";
import { Gauge, BookOpen, Users } from "lucide-react";
import { PageHeader, Panel, Badge as UiBadge, ProgressBar, InlineError, EmptyState, KpiStrip, KpiCell } from "../../components/ui";
import { DataTable, TableLoading, tdClass } from "../../components/ui/DataTable";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");
const when = (L) =>
  L.completed_at
    ? new Date(L.completed_at).toLocaleString()
    : L.started_at
    ? new Date(L.started_at).toLocaleString()
    : L.last_accessed_at
    ? new Date(L.last_accessed_at).toLocaleString()
    : "—";

const toArray = (d) =>
  Array.isArray(d)
    ? d
    : Array.isArray(d?.results)
    ? d.results
    : Array.isArray(d?.data)
    ? d.data
    : [];

const pct = (done, total) => (total ? Math.round((done / total) * 100) : 0);

const Badge = ({ status }) => {
  const s = (status || "").toLowerCase();
  const tone =
    s === "completed"
      ? "success"
      : s === "in_progress" || s === "in progress"
      ? "warning"
      : "secondary";
  const label =
    s === "in_progress"
      ? "In Progress"
      : (s || "—").replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return <UiBadge tone={tone === "secondary" ? "neutral" : tone}>{label}</UiBadge>;
};

export default function CourseProgress() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetchAdminLessonRows();
        if (!res.success) throw new Error(res.error?.message || "Failed");
        setRows(toArray(res.data));
      } catch (e) {
        console.error(e);
        setErr("Failed to load admin lesson progress.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /**
   * Build: courses[] -> {
   *   courseId, courseName, courseCode,
   *   trainers: [{trainerId, trainer, dept, lessons:[{lessonId, lessonName, ...}], total, completed, percent}],
   *   trainerCount, totalLessonsObserved, avgPercent
   * }
   */
  const courses = useMemo(() => {
    const byCourse = new Map();

    for (const r of rows) {
      const courseId  = r.course_id ?? r.course_pk ?? r.course;
      const courseName = r.course_name || "";     // NEW name from API
      const courseCode = r.course_code || "";     // NEW code/slug from API

      if (!byCourse.has(courseId)) {
        byCourse.set(courseId, {
          courseId,
          courseName,               // store name if present
          courseCode,               // store code if present
          trainers: new Map(),      // trainerId -> trainer bucket
          lessonIdsUnique: new Set()
        });
      }
      const bucket = byCourse.get(courseId);
      // backfill if subsequent rows carry names
      if (!bucket.courseName && courseName) bucket.courseName = courseName;
      if (!bucket.courseCode && courseCode) bucket.courseCode = courseCode;

      const trainerId = r.trainer_id ?? r.trainer_user_id ?? r.trainer;
      if (!bucket.trainers.has(trainerId)) {
        bucket.trainers.set(trainerId, {
          trainerId,
          trainer: r.trainer_name || r.trainer_username || `trainer-${trainerId}`,
          dept: r.department || "—",
          lessons: []
        });
      }
      const T = bucket.trainers.get(trainerId);

      // push lesson row with lesson name
      T.lessons.push({
        lessonId: r.lesson_id,
        lessonName: r.lesson_name || `#${r.lesson_id}`, // name if present, else #id
        status: r.status,
        percent: Number(r.percent) || 0,
        started_at: r.started_at,
        completed_at: r.completed_at,
        last_accessed_at: r.last_accessed_at
      });

      if (r.lesson_id != null) bucket.lessonIdsUnique.add(r.lesson_id);
    }

    // finalize array + compute trainer and course percentages
    const out = [];
    for (const [, c] of byCourse.entries()) {
      const trainers = Array.from(c.trainers.values()).map((t) => {
        const total = t.lessons.length;
        const done = t.lessons.filter((L) => (L.status || "").toLowerCase() === "completed").length;
        return {
          ...t,
          total,
          completed: done,
          percent: pct(done, total)
        };
      });

      const trainerCount = trainers.length || 1;
      const avgPercent =
        Math.round(
          trainers.reduce((a, t) => a + (Number(t.percent) || 0), 0) / trainerCount
        ) || 0;

      out.push({
        courseId: c.courseId,
        courseName: c.courseName,      // kept
        courseCode: c.courseCode,      // kept
        trainers,
        trainerCount,
        totalLessonsObserved: c.lessonIdsUnique.size,
        avgPercent
      });
    }

    // sort by course avg desc, then by course name/code/id
    out.sort((a, b) => {
      const p = b.avgPercent - a.avgPercent;
      if (p) return p;
      const aKey = (a.courseName || a.courseCode || String(a.courseId)).toLowerCase();
      const bKey = (b.courseName || b.courseCode || String(b.courseId)).toLowerCase();
      return aKey.localeCompare(bKey);
    });

    return out;
  }, [rows]);

  // Overall header
  const overall = useMemo(() => {
    if (!courses.length) return { avg: 0, courses: 0, trainers: 0 };
    const avg =
      Math.round(
        courses.reduce((a, c) => a + (Number(c.avgPercent) || 0), 0) / courses.length
      ) || 0;
    const trainers = courses.reduce((a, c) => a + c.trainerCount, 0);
    return { avg, courses: courses.length, trainers };
  }, [courses]);

  if (loading) return <div className="ui-scope"><PageHeader title="Course Progress" /><Panel><TableLoading /></Panel></div>;
  if (err) return <div className="ui-scope"><PageHeader title="Course Progress" /><InlineError>{err}</InlineError></div>;

  return (
    <div className="ui-scope">
      <PageHeader title="Course Progress" description="Lesson completion per course, broken down by trainer." />

      <KpiStrip className="ui:mb-4 ui:md:grid-cols-3">
        <KpiCell icon={Gauge} label="Avg Completion" value={`${overall.avg}%`} />
        <KpiCell icon={BookOpen} label="Courses" value={overall.courses} />
        <KpiCell icon={Users} label="Trainers" value={overall.trainers} />
      </KpiStrip>

      {!courses.length ? (
        <Panel><EmptyState title="No data." /></Panel>
      ) : (
        <div className="ui:flex ui:flex-col ui:gap-4">
          {courses.map((course) => (
            <Panel
              key={course.courseId}
              as="section"
              title={
                <span className="ui:flex ui:flex-wrap ui:items-baseline ui:gap-x-2">
                  <span className="ui-num">{course.courseCode || `course_${course.courseId}`}</span>
                  {course.courseName && <span aria-hidden="true" className="ui:opacity-60">·</span>}
                  <span>{course.courseName || "Intro to Course"}</span>
                </span>
              }
              description={`${course.trainerCount} trainer${course.trainerCount !== 1 ? "s" : ""} · ${course.totalLessonsObserved} observed lessons`}
              actions={
                <span className="ui-num ui:rounded-full ui:bg-white/15 ui:px-3 ui:py-1 ui:text-[14px] ui:font-semibold ui:text-on-brand" aria-label={`Average completion ${course.avgPercent}%`}>
                  {course.avgPercent}%
                </span>
              }
            >
              <DataTable label={`Trainers for ${course.courseName || course.courseCode || course.courseId}`} minWidth={640} headers={["Trainer", "Department", "Completed", "Percent"]}>
                {course.trainers
                  .sort(
                    (a, b) =>
                      b.percent - a.percent ||
                      String(a.trainer).localeCompare(String(b.trainer))
                  )
                  .map((t) => (
                    <React.Fragment key={`${course.courseId}-${t.trainerId}`}>
                      <tr>
                        <td className={`${tdMid} ui:font-medium`}>{t.trainer}</td>
                        <td className={tdMid}>{t.dept}</td>
                        <td className={`${tdMid} ui-num`}>{t.completed} / {t.total}</td>
                        <td className={`${tdMid} ui:w-[220px]`}>
                          <div className="ui:flex ui:items-center ui:gap-3">
                            <ProgressBar value={t.percent} label={`${t.trainer} completion`} className="ui:flex-1" />
                            <span className="ui-num ui:w-10 ui:text-right ui:text-[12.5px] ui:font-semibold">{t.percent}%</span>
                          </div>
                        </td>
                      </tr>

                      {/* Lesson rows for this trainer/course */}
                      <tr>
                        <td colSpan={4} className="ui:bg-subtle ui:px-4 ui:py-3">
                          {t.lessons.length ? (
                            <div>
                              <div className="ui:mb-2 ui:text-[12px] ui:font-medium ui:text-muted">Lesson rows:</div>
                              <ul className="ui:grid ui:gap-2 ui:sm:grid-cols-2 ui:xl:grid-cols-3">
                                {t.lessons.map((L) => (
                                  <li key={`${t.trainerId}-${L.lessonId}`} className="ui:flex ui:items-center ui:justify-between ui:gap-3 ui:rounded-control ui:border ui:border-line ui:bg-surface ui:px-3 ui:py-2">
                                    <div className="ui:min-w-0">
                                      <div className="ui:truncate ui:text-[13px] ui:font-medium ui:text-fg">{L.lessonName || `#${L.lessonId}`}</div>
                                      <div className="ui:text-[11.5px] ui:text-muted">{when(L)}</div>
                                    </div>
                                    <Badge status={L.status} />
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : (
                            <em className="ui:text-[12.5px] ui:text-muted">No lesson rows</em>
                          )}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
              </DataTable>
              <p className="ui:border-t ui:border-line ui:px-5 ui:py-2.5 ui:text-[12px] ui:text-muted">
                {course.trainerCount} trainer record
                {course.trainerCount !== 1 ? "s" : ""}
              </p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
