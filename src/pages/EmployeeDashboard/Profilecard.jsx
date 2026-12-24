import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import {
  fetchEmployeeDashboard,
  getEmployeeProgress,
} from "../../api/employeeAPIservice";
import { mediaUrl, fetchBanners } from "../../api/traineeAPIservice"; // <-- reuse helpers
import "../../UIcomponents/dashboard/profilecard.css"; // legacy global styles other screens rely on
import PerformanceChart from "./PerformanceChart";
import "bootstrap-icons/font/bootstrap-icons.css";
import {
  BookOpen, Layers, CheckCircle2, ChevronLeft, ChevronRight, Target, Clock, Megaphone,
} from "lucide-react";
import { Panel, Badge, IconButton, ProgressBar, EmptyState, Skeleton, InlineError, Stat } from "../../components/ui";

/* ---------------- small helpers ---------------- */
const formatDate = (iso) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return iso;
  }
};

const formatDuration = (seconds) => {
  if (typeof seconds !== "number" || seconds <= 0) return "ended";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

const toImageUrl = (maybeUrl) => {
  if (!maybeUrl) return "";
  return mediaUrl(maybeUrl);
};

/* ---------------- BannerSlider ----------------- */
const BannerSlider = ({ banners = [], fallbackSlides = [] }) => {
  const apiSlides =
    Array.isArray(banners) && banners.length
      ? banners.map((b) => ({
          title: b.title || "—",
          content: b.text || "",
          image: toImageUrl(b.image_url || b.image || ""),
        }))
      : [];

  const defaults = [
    {
      title: "Welcome aboard!",
      content: "Check your tasks, updates, and assessments right here.",
      image:
        "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?q=80&w=1971&auto=format&fit=crop",
    },
  ];

  const slides = apiSlides.length
    ? apiSlides
    : (Array.isArray(fallbackSlides) && fallbackSlides.length ? fallbackSlides : defaults);

  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((p) => (p + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  const go = (next) => setI((p) => (p + (next ? 1 : -1) + slides.length) % slides.length);

  return (
    <Panel
      title="Announcements"
      actions={
        <div className="ui:flex ui:items-center ui:gap-1.5">
          <span className="ui-num ui:mr-1 ui:text-[12px] ui:text-on-brand/80">
            {i + 1} / {slides.length}
          </span>
          <IconButton label="Previous" onClick={() => go(false)}>
            <ChevronLeft size={16} aria-hidden="true" />
          </IconButton>
          <IconButton label="Next" onClick={() => go(true)}>
            <ChevronRight size={16} aria-hidden="true" />
          </IconButton>
        </div>
      }
    >
      <div className="ui:grid ui:gap-5 ui:p-5 ui:md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] ui:md:items-center">
        <div className="ui:relative ui:aspect-[16/9] ui:overflow-hidden ui:rounded-control ui:bg-subtle">
          {slides.map((s, idx) => (
            <div
              key={idx}
              className={`ui:absolute ui:inset-0 ui:bg-cover ui:bg-center ui:transition-opacity ui:duration-500 ${idx === i ? "ui:opacity-100" : "ui:opacity-0"}`}
              style={{ backgroundImage: s.image ? `url(${s.image})` : "none" }}
              aria-label={s.title}
              role="img"
            />
          ))}
        </div>
        <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-2">
          <h3 className="ui:text-[17px] ui:font-semibold ui:leading-snug ui:text-fg">{slides[i]?.title || ""}</h3>
          {slides[i]?.content ? <p className="ui:text-[14px] ui:leading-relaxed ui:text-muted">{slides[i].content}</p> : null}
          <div className="ui:mt-2 ui:flex ui:items-center ui:gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                className={`ui:h-1.5 ui:rounded-full ui:transition-all ui:duration-300 ${idx === i ? "ui:w-5 ui:bg-primary" : "ui:w-1.5 ui:bg-line-strong ui:hover:bg-muted"}`}
                onClick={() => setI(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
};

BannerSlider.propTypes = {
  banners: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number,
      title: PropTypes.string,
      text: PropTypes.string,
      image: PropTypes.string,
      image_url: PropTypes.string,
    })
  ),
  fallbackSlides: PropTypes.arrayOf(
    PropTypes.shape({
      title: PropTypes.string,
      content: PropTypes.string,
      image: PropTypes.string,
    })
  ),
};

/* ---------------- ProfileCard ----------------- */
const ProfileCard = ({ username }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const isAuthenticated = localStorage.getItem("isAuthenticated");

  useEffect(() => {
    const loadDashboardData = async () => {
      if (isAuthenticated !== "true") {
        setError("User not authenticated.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetchEmployeeDashboard(username);
        if (response.success) {
          setData(response.data);
        } else {
          setError("Failed to fetch dashboard data.");
        }
      } catch {
        setError("An error occurred while fetching dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    if (username) loadDashboardData();
  }, [username, isAuthenticated]);

  if (loading) {
    return (
      <Panel bodyClassName="ui:flex ui:items-center ui:gap-4 ui:p-5">
        <Skeleton className="ui:size-14 ui:rounded-full" />
        <div className="ui:flex ui:flex-1 ui:flex-col ui:gap-2">
          <Skeleton className="ui:h-4 ui:w-32" />
          <Skeleton className="ui:h-3 ui:w-24" />
        </div>
      </Panel>
    );
  }
  if (error) return <Panel><InlineError>{error}</InlineError></Panel>;

  const profilePicRaw =
    data?.profile?.profile_picture ||
    data?.profile_picture ||
    data?.profile?.profile_pic ||
    data?.profile?.user?.profile_picture ||
    "";

  const profilePic = toImageUrl(profilePicRaw);
  const courseCount = data?.subjects_count || 0;
  const certCount = data?.certifications?.length || 0;
  const userName = data?.profile?.name || "Trainee";
  const firstLetter = userName.charAt(0).toUpperCase();

  return (
    <Panel bodyClassName="ui:p-5">
      <div className="ui:flex ui:items-center ui:gap-4">
        {profilePic && !imageError ? (
          <img
            src={profilePic}
            alt="Profile"
            className="ui:size-14 ui:shrink-0 ui:rounded-full ui:object-cover ui:ring-1 ui:ring-line"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="ui:grid ui:size-14 ui:shrink-0 ui:place-items-center ui:rounded-full ui:bg-primary-soft ui:text-[20px] ui:font-semibold ui:text-primary-text" aria-hidden="true">
            {firstLetter}
          </div>
        )}
        <div className="ui:min-w-0">
          <h2 className="ui:truncate ui:text-[16px] ui:font-semibold ui:text-fg">{userName}</h2>
          <p className="ui:truncate ui:text-[13px] ui:text-muted">{data?.profile?.designation || "-"}</p>
        </div>
      </div>
      <dl className="ui:mt-4 ui:grid ui:grid-cols-2 ui:gap-x-4 ui:gap-y-3 ui:border-t ui:border-line ui:pt-4 ui:text-[13px]">
        <div className="ui:col-span-2">
          <dt className="ui:text-muted">Department</dt>
          <dd className="ui:font-medium ui:text-fg">{data?.profile?.department || "-"}</dd>
        </div>
        <div>
          <dt className="ui:text-muted">Course</dt>
          <dd className="ui-num ui:text-[18px] ui:font-semibold ui:text-fg">{courseCount}</dd>
        </div>
        <div>
          <dt className="ui:text-muted">Certification</dt>
          <dd className="ui-num ui:text-[18px] ui:font-semibold ui:text-fg">{certCount}</dd>
        </div>
      </dl>
    </Panel>
  );
};

ProfileCard.propTypes = {
  username: PropTypes.string.isRequired,
};

/* ---------------- ActionCards ----------------- */
const ActionCards = ({ activeQuizzes }) => {
  const quizzes = Array.isArray(activeQuizzes) ? activeQuizzes : [];

  return (
    <>
      {/* Active Quizzes card */}
      <Panel title="Active Quizzes" actions={quizzes.length ? <Badge>{quizzes.length}</Badge> : null}>
        {quizzes.length > 0 ? (
          <ul className="ui:divide-y ui:divide-line">
            {quizzes.map((q) => (
              <li key={q.quiz_id} className="ui:flex ui:items-start ui:gap-3 ui:px-5 ui:py-3.5">
                <span className="ui:mt-0.5 ui:grid ui:size-8 ui:shrink-0 ui:place-items-center ui:rounded-control ui:bg-primary-soft ui:text-primary-text">
                  <Target size={15} aria-hidden="true" />
                </span>
                <div className="ui:min-w-0 ui:flex-1">
                  <div className="ui:flex ui:items-baseline ui:gap-2">
                    <strong className="ui:truncate ui:text-[13.5px] ui:font-semibold ui:text-fg">{q.quiz_name}</strong>
                    <span className="ui:shrink-0 ui:text-[12px] ui:text-muted">({q.quiz_type})</span>
                  </div>
                  <div className="ui:mt-1 ui:flex ui:flex-wrap ui:items-center ui:gap-2 ui:text-[12px] ui:text-muted">
                    <Badge tone={q.has_attempted ? "success" : "warning"}>{q.has_attempted ? "Attempted" : "Not attempted"}</Badge>
                    <span className="ui:inline-flex ui:items-center ui:gap-1">
                      <Clock size={12} aria-hidden="true" /> ends in {formatDuration(q.ends_in_seconds)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Target} title="No active quizzes available." />
        )}
      </Panel>

    </>
  );
};

ActionCards.propTypes = {
  activeQuizzes: PropTypes.arrayOf(
    PropTypes.shape({
      quiz_id: PropTypes.number.isRequired,
      quiz_name: PropTypes.string.isRequired,
      quiz_type: PropTypes.string.isRequired,
      start_date: PropTypes.string,
      end_date: PropTypes.string,
      has_attempted: PropTypes.bool,
      ends_in_seconds: PropTypes.number,
    })
  ),
};

/* ---------------- Newsletter (kept) ----------------- */
// const Newsletter = ({ data }) => {
//   const newsItem = data?.admin_news || {
//     title: "New Training Module Available!",
//     content:
//       "We are excited to announce a new training module on advanced techniques. Start learning today!",
//     image:
//       "https://images.unsplash.com/photo-1723384747376-90f201a3bd55?q=80&w=1971&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
//   };

//   return (
//     <div
//       className="newsletter-card"
//       style={{
//         backgroundColor: "#fff",
//         padding: "20px",
//         borderRadius: "8px",
//         boxShadow: "0 2px 10px rgba(0, 0, 0, 0.1)",
//         marginBottom: "20px",
//       }}
//     >
//       <h2 style={{ color: "#333", marginBottom: "10px" }}>{newsItem.title}</h2>
//       <img
//         src={newsItem.image}
//         alt={newsItem.title}
//         style={{
//           width: "100%",
//           height: "200px",
//           objectFit: "cover",
//           borderRadius: "4px",
//           marginBottom: "15px",
//         }}
//       />
//       <p style={{ color: "#666", marginBottom: "15px" }}>{newsItem.content}</p>
//     </div>
//   );
// };

// Newsletter.propTypes = {
//   data: PropTypes.shape({
//     admin_news: PropTypes.shape({
//       title: PropTypes.string,
//       content: PropTypes.string,
//       image: PropTypes.string,
//     }),
//   }),
// };

/* ---------------- UpdatesCard ----------------- */
const UpdatesCard = ({ data }) => {
  const updates = data?.admin_updates || [
    {
      type: "Module",
      message: "New module 'Advanced Techniques' is now available.",
      endDate: "2025-10-01",
    },
    {
      type: "Planner",
      message: "Updated weekly planner for September is live.",
      endDate: "2025-09-30",
    },
    {
      type: "Assessment",
      message: "New assessment 'Mid-Term Review' is live.",
      endDate: "2025-09-15",
    },
  ];

  return (
    <Panel title="Latest Updates">
      {updates.length > 0 ? (
        <ul className="ui:divide-y ui:divide-line">
          {updates.map((update, index) => (
            <li key={index} className="ui:px-5 ui:py-3.5">
              <div className="ui:flex ui:items-start ui:gap-2">
                <Badge tone="primary" className="ui:mt-px">{update.type}</Badge>
                <p className="ui:min-w-0 ui:text-[13.5px] ui:leading-snug ui:text-fg">{update.message}</p>
              </div>
              <span className="ui:mt-1.5 ui:block ui:text-[12px] ui:text-muted">
                Ends on: {formatDate(update.endDate)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={Megaphone} title="No updates" />
      )}
    </Panel>
  );
};

UpdatesCard.propTypes = {
  data: PropTypes.shape({
    admin_updates: PropTypes.arrayOf(
      PropTypes.shape({
        type: PropTypes.string,
        message: PropTypes.string,
        endDate: PropTypes.string,
      })
    ),
  }),
};

/* ---------------- LeftContainer ----------------- */
const LeftContainer = ({ data, banners }) => {
  return (
    <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5">
      <ProgressMiniCard />
      <Panel title="Your Performance">
        <PerformanceChart />
      </Panel>
      {/* Backend banners slider */}
      <BannerSlider banners={banners} />
    </div>
  );
};

LeftContainer.propTypes = {
  data: PropTypes.shape({
    profile: PropTypes.shape({
      name: PropTypes.string,
      profile_pic: PropTypes.string,
      grade: PropTypes.string,
    }),
    courses: PropTypes.arrayOf(PropTypes.object),
    certifications: PropTypes.arrayOf(PropTypes.object),
  }),
  banners: PropTypes.array,
};

/* --- My Progress (summary only) --- */
const ProgressMiniCard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await getEmployeeProgress();
        setData(res);
      } catch (e) {
        setErr("Failed to load progress.");
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading)
    return (
      <Panel title="My Progress" bodyClassName="ui:flex ui:flex-col ui:gap-4 ui:p-5">
        <Skeleton className="ui:h-8 ui:w-40" />
        <Skeleton className="ui:h-2 ui:w-full" />
        <Skeleton className="ui:h-12 ui:w-full" />
      </Panel>
    );
  if (err) return <Panel title="My Progress"><InlineError>{err}</InlineError></Panel>;
  if (!data) return null;

  const t = data.totals || {
    subjects_total: 0,
    lessons_total: 0,
    lessons_completed: 0,
    progress_pct: 0,
  };

  return (
    <Panel title="My Progress" bodyClassName="ui:p-5">
      <div className="ui:flex ui:flex-wrap ui:items-end ui:justify-between ui:gap-x-6 ui:gap-y-1">
        <div>
          <div className="ui:text-[12.5px] ui:font-medium ui:text-muted">Overall Progress</div>
          <div className="ui-num ui:text-[32px] ui:font-semibold ui:leading-tight ui:tracking-[-0.02em] ui:text-fg">{t.progress_pct}%</div>
        </div>
        <p className="ui:pb-1.5 ui:text-[13px] ui:text-muted">
          Keep going! <b className="ui:text-fg">{t.lessons_completed}</b> of <b className="ui:text-fg">{t.lessons_total}</b> lessons done.
        </p>
      </div>
      <ProgressBar value={Number(t.progress_pct) || 0} label="Overall progress" className="ui:mt-3" />
      <div className="ui:mt-5 ui:grid ui:grid-cols-3 ui:gap-4 ui:border-t ui:border-line ui:pt-5">
        <Stat icon={BookOpen} tone="primary" label="Subjects" value={t.subjects_total} />
        <Stat icon={Layers} tone="warning" label="Lessons" value={t.lessons_total} />
        <Stat icon={CheckCircle2} tone="success" label="Completed" value={t.lessons_completed} />
      </div>
    </Panel>
  );
};

/* ---------------- DashboardCard ----------------- */
const DashboardCard = () => {
  const username = localStorage.getItem("username") || "";
  const [data, setData] = useState(null);
  const [banners, setBanners] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        if (username) {
          const response = await fetchEmployeeDashboard(username);
          if (response.success) setData(response.data);
        }
      } catch (e) {
        console.error("Failed to load employee dashboard", e);
      }

      // Load global/active banners from the same endpoint we used for trainees
      try {
        const list = await fetchBanners({ is_active: true });
        setBanners(list);
      } catch (e) {
        console.error("Failed to load banners", e);
        setBanners([]);
      }
    };

    load();
  }, [username]);

  const activeQuizzes = data?.active_quizzes || [];

  return (
    <div className="ui-scope">
      <div className="ui:mb-6">
        <h1 className="ui:text-[22px] ui:font-semibold ui:leading-tight ui:tracking-[-0.015em] ui:text-fg ui:md:text-[24px]">
          Hello, {data?.profile?.name || "Trainee"}
        </h1>
        <p className="ui:mt-1 ui:text-[14px] ui:text-muted">Get ready and continue your lessons today.</p>
      </div>

      <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[minmax(0,1fr)_380px]">
        <LeftContainer data={data} banners={banners} />
        <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5">
          <ProfileCard username={username} />
          <ActionCards activeQuizzes={activeQuizzes} />
          <UpdatesCard data={data} />
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;
