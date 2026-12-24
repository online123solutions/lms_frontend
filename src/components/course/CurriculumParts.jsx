/* Presentational pieces shared by the Admin and Trainer Curriculum screens.
   All state and data loading stays in those screens. */
import PropTypes from "prop-types";
import { ChevronRight, ExternalLink, Download, FileText, Presentation, PlayCircle, MousePointerClick } from "lucide-react";
import { Badge, EmptyState } from "../ui";

/* Lesson Plan / Lesson PPT / Tutorial Video, shown only when the lesson has that file. */
export function LessonMaterials({ topic, activeUrl, toAbsolute, onOpen }) {
  const items = [
    { key: "plan", label: "Lesson Plan", url: topic.lessonPlanUrl, icon: FileText },
    { key: "ppt", label: "Lesson PPT", url: topic.lessonPpt, icon: Presentation },
    { key: "video", label: "Tutorial Video", url: topic.videoUrl, icon: PlayCircle },
  ].filter((i) => i.url);

  if (!items.length) {
    return <p className="ui:text-[13px] ui:text-muted">No materials attached to this lesson.</p>;
  }

  return (
    <div className="ui:flex ui:flex-col ui:gap-2">
      {items.map(({ key, label, url, icon: Icon }) => {
        const active = activeUrl && toAbsolute(url) === activeUrl;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onOpen(url)}
            aria-pressed={active}
            className={`ui:flex ui:items-center ui:gap-3 ui:rounded-control ui:border ui:px-3 ui:py-2.5 ui:text-left ui:text-[13.5px] ui:font-medium ui:transition-colors ${
              active
                ? "ui:border-primary ui:bg-primary-soft ui:text-primary-text"
                : "ui:border-line ui:text-fg ui:hover:border-line-strong ui:hover:bg-hover"
            }`}
          >
            <span className={`ui:grid ui:size-8 ui:shrink-0 ui:place-items-center ui:rounded-control ${active ? "ui:bg-primary ui:text-on-primary" : "ui:bg-brand-soft ui:text-brand-text"}`}>
              <Icon size={16} aria-hidden="true" />
            </span>
            <span className="ui:flex-1">{label}</span>
            <ChevronRight size={15} className="ui:text-muted" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

LessonMaterials.propTypes = {
  topic: PropTypes.object.isRequired,
  activeUrl: PropTypes.string,
  toAbsolute: PropTypes.func.isRequired,
  onOpen: PropTypes.func.isRequired,
};

const linkCls = "ui:inline-flex ui:items-center ui:gap-1 ui:font-medium ui:text-primary-text ui:no-underline ui:hover:underline";

/* The document / video area. Viewer choice is made by the parent screen. */
export function LessonViewer({ topic, isDev, rawUrl, viewerUrl, isPdfNative, devNote, pdfFallbackText, showOpenLink }) {
  if (!topic) {
    return <EmptyState icon={MousePointerClick} title="Select a lesson to view content" />;
  }
  const officeInDev = isDev && rawUrl && /\.(ppt|pptx|doc|docx)$/i.test(rawUrl);
  const nativePdf = isDev && isPdfNative && rawUrl.toLowerCase().endsWith(".pdf");

  return (
    <div className="ui:flex ui:flex-col">
      {officeInDev && (
        <div className="ui:m-4 ui:mb-0 ui:rounded-control ui:border ui:border-warning/30 ui:bg-warning-soft ui:px-4 ui:py-3 ui:text-[13px] ui:text-warning-text">
          <b className="ui:font-semibold">Preview unavailable in development.</b>
          {devNote ? ` ${devNote}` : null}
          <div className="ui:mt-2 ui:flex ui:gap-4">
            <a href={rawUrl} target="_blank" rel="noreferrer" className={linkCls}>
              Open original file <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a href={rawUrl} download className={linkCls}>
              Download <Download size={13} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      <div className="ui:h-[min(72dvh,860px)] ui:min-h-[420px] ui:p-4">
        {nativePdf ? (
          <object key={rawUrl} data={rawUrl} type="application/pdf" className="ui:size-full ui:rounded-control ui:border ui:border-line">
            <p className="ui:p-4 ui:text-[13px] ui:text-muted">
              {pdfFallbackText}{" "}
              <a href={rawUrl} target="_blank" rel="noreferrer" className={linkCls}>Open PDF</a>
            </p>
          </object>
        ) : viewerUrl ? (
          <iframe
            key={viewerUrl}
            src={viewerUrl}
            title="Lesson Content"
            className="ui:size-full ui:rounded-control ui:border ui:border-line ui:bg-white"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="ui:grid ui:size-full ui:place-items-center ui:rounded-control ui:border ui:border-dashed ui:border-line-strong">
            <EmptyState icon={MousePointerClick} title="Select content to view" description="Choose Lesson Plan, Lesson PPT or Tutorial Video." />
          </div>
        )}
      </div>

      {showOpenLink && viewerUrl && !nativePdf && (
        <div className="ui:flex ui:justify-end ui:border-t ui:border-line ui:px-5 ui:py-3 ui:text-[13px]">
          <a href={rawUrl} target="_blank" rel="noreferrer" className={linkCls}>
            Open original file <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}

LessonViewer.propTypes = {
  topic: PropTypes.object,
  isDev: PropTypes.bool,
  rawUrl: PropTypes.string,
  viewerUrl: PropTypes.string,
  isPdfNative: PropTypes.bool,
  devNote: PropTypes.string,
  pdfFallbackText: PropTypes.string,
  showOpenLink: PropTypes.bool,
};

/* Trainer lesson progress status. */
export function ProgressStatusBadge({ status }) {
  const s = (status || "not_started").toLowerCase();
  const text = s === "in_progress" ? "In Progress" : s.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const tone = s === "completed" ? "success" : s === "in_progress" ? "warning" : "neutral";
  return <Badge tone={tone}>{text}</Badge>;
}

ProgressStatusBadge.propTypes = { status: PropTypes.string };
