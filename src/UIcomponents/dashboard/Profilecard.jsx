// src/components/Trainee/DashboardCard.jsx
import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import {
  fetchTraineeDashboard,
  mediaUrl,
  getTraineeProgress,
  fetchBanners,        // <-- added
} from "../../api/traineeAPIservice";
import "../../UIcomponents/dashboard/profilecard.css"; // legacy global styles other screens rely on
import PerformanceChart from "./PerformanceChart";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../index.css";
import UpdatesCard from "../../pages/TraineeDashboard/UpdatesCard";
import {
  BookOpen, Layers, CheckCircle2, ChevronLeft, ChevronRight, Target, Clock,
} from "lucide-react";
import { Panel, Badge, IconButton, ProgressBar, EmptyState, Skeleton, InlineError, Stat } from "../../components/ui";

/* ---------------- small helpers ---------------- */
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
  // mediaUrl already handles absolute/relative in your codebase
  return mediaUrl(maybeUrl);
};

/* ---------------- BannerSlider ----------------- */
const BannerSlider = ({ data, banners = [] }) => {
  // Prefer backend banners -> fallback to admin_news_list -> static
  const apiSlides =
    Array.isArray(banners) && banners.length
      ? banners.map((b) => ({
          title: b.title || "—",
          content: b.text || "",
          image: toImageUrl(b.image_url || b.image || ""),
        }))
      : [];

  const fallbackSlidesFromData =
    Array.isArray(data?.admin_news_list) && data.admin_news_list.length
      ? data.admin_news_list
      : [];

  const defaultSlides = [
    {
      title: "New Training Module Available!",
      content:
        "We are excited to announce a new training module on advanced techniques. Start learning today!",
      image:
        "https://images.unsplash.com/photo-1723384747376-90f201a3bd55?q=80&w=1971&auto=format&fit=crop",
    },
    {
      title: "Planner Updated",
      content:
        "Your weekly planner has been refreshed. Check the new tasks and timelines.",
      image:
        "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1971&auto=format&fit=crop",
    },
    {
      title: "Assessments Live",
      content:
        "Mid-term assessments are live. Attempt them before the deadline.",
      image:
        "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?q=80&w=1971&auto=format&fit=crop",
    },
  ];

  const slides =
    apiSlides.length > 0
      ? apiSlides
      : fallbackSlidesFromData.length > 0
      ? fallbackSlidesFromData
      : defaultSlides;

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
      <div className="ui:flex ui:flex-col ui:gap-4 ui:p-5">
        <div className="ui:relative ui:aspect-[16/9] ui:max-h-[460px] ui:w-full ui:overflow-hidden ui:rounded-control ui:bg-subtle">
          {slides.map((s, idx) => (
            <div
              key={idx}
              className={`ui:absolute ui:inset-0 ui:bg-contain ui:bg-center ui:bg-no-repeat ui:transition-opacity ui:duration-500 ${idx === i ? "ui:opacity-100" : "ui:opacity-0"}`}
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
  data: PropTypes.shape({
    admin_news_list: PropTypes.arrayOf(
      PropTypes.shape({
        title: PropTypes.string,
        content: PropTypes.string,
        image: PropTypes.string,
      })
    ),
  }),
  banners: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number,
      title: PropTypes.string,
      text: PropTypes.string,
      image: PropTypes.string,
      image_url: PropTypes.string,
    })
  ),
};

/* ---------------- Active Quizzes ----------------- */
const ActiveQuizzesCard = ({ activeQuizzes }) => {
  const list = Array.isArray(activeQuizzes) ? activeQuizzes : [];
  return (
    <Panel title="Active Quizzes" actions={list.length ? <Badge>{list.length}</Badge> : null}>
      {list.length > 0 ? (
        <ul className="ui:divide-y ui:divide-line">
          {list.map((q) => (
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
  );
};

ActiveQuizzesCard.propTypes = {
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

/* --- My Progress (summary only) --- */
const ProgressMiniCard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await getTraineeProgress(); // /trainee-progress/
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

  const t = data.totals || { subjects_total:0, lessons_total:0, lessons_completed:0, progress_pct:0 };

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
          const response = await fetchTraineeDashboard(username);
          if (response.success) setData(response.data);
        }
      } catch (e) {
        console.error("Failed to load trainee dashboard", e);
      }

      // Load banners (active ones)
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
    <div className="ui-scope ui:w-full ui:min-w-0">
      <div className="ui:mb-6">
        <h1 className="ui:text-[22px] ui:font-semibold ui:leading-tight ui:tracking-[-0.015em] ui:text-fg ui:md:text-[24px]">
          Hello, {data?.profile?.name || "Trainee"}
        </h1>
        <p className="ui:mt-1 ui:text-[14px] ui:text-muted">Nice to have you back, what an exciting day!</p>
      </div>

      <div className="ui:grid ui:grid-cols-1 ui:items-start ui:gap-5 ui:xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5">
          <ProgressMiniCard />
          <Panel title="Your Performance">
            <PerformanceChart />
          </Panel>
          {/* Announcements card hidden on request; restore by uncommenting:
          <BannerSlider data={data} banners={banners} /> */}
        </div>
        <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-5">
          <ActiveQuizzesCard activeQuizzes={activeQuizzes} />
          <UpdatesCard data={data} />
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;
