import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight, ExternalLink, Users } from "lucide-react";
import { Badge, Button, EmptyState, Skeleton } from "../ui";

/* Shared pieces for the admin/trainer "sent" and "inbox" notification lists. */

export function NotifyTabs({ tabs, active, onChange }) {
  return (
    <div className="ui:inline-flex ui:gap-1 ui:rounded-control ui:border ui:border-line ui:bg-subtle ui:p-1" role="group" aria-label="Notification box">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={active === t.value}
          onClick={() => onChange(t.value)}
          className={`ui:h-8 ui:rounded-[7px] ui:px-3.5 ui:text-[13px] ui:font-medium ui:transition-colors ${
            active === t.value ? "ui:bg-surface ui:text-fg ui:shadow-card" : "ui:text-muted ui:hover:text-fg"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function NotifyGrid({ children }) {
  return <ul className="ui:grid ui:grid-cols-1 ui:gap-3 ui:md:grid-cols-2 ui:2xl:grid-cols-3">{children}</ul>;
}

export function NotifyLoading() {
  return (
    <div className="ui:grid ui:grid-cols-1 ui:gap-3 ui:md:grid-cols-2 ui:2xl:grid-cols-3" role="status" aria-label="Loading notifications">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="ui:h-36" />
      ))}
    </div>
  );
}

export function NotifyEmpty({ children }) {
  return (
    <div className="ui:rounded-panel ui:border ui:border-line ui:bg-surface">
      <EmptyState title={children} />
    </div>
  );
}

/* One notification card. `meta` holds badges; `unread` adds the accent rail. */
export function NotifyCard({ subject, when, message, link, meta, unread = false, children }) {
  return (
    <li className="ui:min-w-0">
      <article
        className={`ui:relative ui:flex ui:h-full ui:flex-col ui:overflow-hidden ui:rounded-panel ui:border ui:bg-surface ui:px-5 ui:py-4 ui:shadow-card ${
          unread ? "ui:border-primary/40" : "ui:border-line"
        }`}
      >
        {unread && <span aria-hidden="true" className="ui:absolute ui:inset-y-0 ui:left-0 ui:w-1 ui:bg-primary" />}
        <header className="ui:flex ui:items-start ui:justify-between ui:gap-3">
          <h3 className="ui:min-w-0 ui:break-words ui:text-[14.5px] ui:font-semibold ui:text-fg">{subject || "(No subject)"}</h3>
          <time className="ui:shrink-0 ui:text-[12px] ui:text-muted">{when}</time>
        </header>
        {message && (
          <p className="ui:mt-1.5 ui:line-clamp-4 ui:whitespace-pre-line ui:break-words ui:text-[13.5px] ui:leading-relaxed ui:text-muted">{message}</p>
        )}
        <div className="ui:mt-auto ui:flex ui:flex-wrap ui:gap-1.5 ui:pt-3">{meta}</div>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="ui:mt-2.5 ui:inline-flex ui:max-w-full ui:min-w-0 ui:items-center ui:gap-1.5 ui:text-[13px] ui:font-medium ui:text-primary-text ui:no-underline ui:hover:underline"
          >
            <ExternalLink size={13} aria-hidden="true" className="ui:shrink-0" />
            <span className="ui:truncate">{link}</span>
          </a>
        )}
        {children}
      </article>
    </li>
  );
}

export function RecipientsBadge({ count }) {
  return (
    <Badge>
      <Users size={12} aria-hidden="true" /> Recipients: {count}
    </Badge>
  );
}

export function NotifyPager({ shown, count, page, canPrev, canNext, onPrev, onNext }) {
  return (
    <nav className="ui:mt-4 ui:flex ui:flex-wrap ui:items-center ui:justify-between ui:gap-3" aria-label="Pagination">
      <span className="ui:text-[12.5px] ui:text-muted">
        Showing {shown} of {count}
      </span>
      <div className="ui:flex ui:items-center ui:gap-2">
        <Button size="sm" disabled={!canPrev} onClick={onPrev}>
          <ChevronLeft size={14} aria-hidden="true" /> Prev
        </Button>
        <span className="ui:px-1 ui:text-[13px] ui:font-medium ui:text-fg">Page {page}</span>
        <Button size="sm" disabled={!canNext} onClick={onNext}>
          Next <ChevronRight size={14} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

NotifyTabs.propTypes = {
  tabs: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string, label: PropTypes.node })).isRequired,
  active: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};
NotifyGrid.propTypes = { children: PropTypes.node };
NotifyEmpty.propTypes = { children: PropTypes.node };
NotifyCard.propTypes = {
  subject: PropTypes.node,
  when: PropTypes.node,
  message: PropTypes.node,
  link: PropTypes.string,
  meta: PropTypes.node,
  unread: PropTypes.bool,
  children: PropTypes.node,
};
RecipientsBadge.propTypes = { count: PropTypes.oneOfType([PropTypes.number, PropTypes.string]) };
NotifyPager.propTypes = {
  shown: PropTypes.number,
  count: PropTypes.number,
  page: PropTypes.number,
  canPrev: PropTypes.bool,
  canNext: PropTypes.bool,
  onPrev: PropTypes.func,
  onNext: PropTypes.func,
};
