import PropTypes from "prop-types";
import "./Notification.css"; // Assuming you have a CSS file for styling
import { BellOff, Check, ExternalLink } from "lucide-react";
import { Button, EmptyState } from "../components/ui";

const fmt = (iso) => {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso || "";
  }
};

export default function NotificationList({ items, onMarkRead, compact = false }) {
  if (!Array.isArray(items) || items.length === 0) {
    return (
      <EmptyState icon={BellOff} title="You’re all caught up" description="No notifications to show." />
    );
  }

  return (
    <ul className="ui:flex ui:flex-col ui:gap-3" aria-label="Notifications">
      {items.map((rec, idx) => {
        const n = rec.notification ?? rec; // supports both shapes
        const key = rec.id ?? n.id ?? idx;
        const unread = typeof rec.is_read === "boolean" ? !rec.is_read : false;
        const when = fmt(n?.created_at || rec?.delivered_at || rec?.read_at);

        return (
          <li key={key}>
            <article
              className={`ui:relative ui:overflow-hidden ui:rounded-panel ui:border ui:bg-surface ui:px-5 ui:py-4 ui:shadow-card ${
                unread ? "ui:border-primary/40" : "ui:border-line"
              }`}
            >
              {unread && <span aria-hidden="true" className="ui:absolute ui:inset-y-0 ui:left-0 ui:w-1 ui:bg-primary" />}
              <header className="ui:flex ui:flex-wrap ui:items-start ui:justify-between ui:gap-x-4 ui:gap-y-1">
                <h3 className="ui:flex ui:items-center ui:gap-2 ui:text-[14.5px] ui:font-semibold ui:text-fg">
                  <span
                    className={`ui:size-2 ui:shrink-0 ui:rounded-full ${unread ? "ui:bg-primary" : "ui:bg-line-strong"}`}
                    aria-hidden="true"
                  />
                  {n?.subject || "Notification"}
                  {unread && <span className="ui:sr-only"> (unread)</span>}
                </h3>
                <time className="ui:text-[12.5px] ui:text-muted ui-num">{when}</time>
              </header>

              {!compact && n?.message && (
                <p className="ui:mt-2 ui:whitespace-pre-line ui:text-[13.5px] ui:leading-relaxed ui:text-fg/85">{n.message}</p>
              )}

              <footer className="ui:mt-3 ui:flex ui:flex-wrap ui:items-center ui:justify-between ui:gap-3">
                <span className="ui:text-[12.5px] ui:text-muted">From: {n?.sent_by ?? "—"}</span>
                <div className="ui:flex ui:flex-wrap ui:gap-2">
                  {n?.link && (
                    <a
                      className="ui:inline-flex ui:h-8 ui:items-center ui:gap-1.5 ui:rounded-control ui:border ui:border-line ui:bg-surface ui:px-3 ui:text-[13px] ui:font-medium ui:text-primary-text ui:no-underline ui:hover:bg-hover"
                      href={n.link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={14} aria-hidden="true" /> Open link
                    </a>
                  )}
                  {unread && typeof onMarkRead === "function" && n?.id && (
                    <Button size="sm" onClick={() => onMarkRead(n.id)}>
                      <Check size={14} aria-hidden="true" /> Mark as read
                    </Button>
                  )}
                </div>
              </footer>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

NotificationList.propTypes = {
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
  onMarkRead: PropTypes.func,
  compact: PropTypes.bool,
};
