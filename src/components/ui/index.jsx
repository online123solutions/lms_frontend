/* Shared UI primitives for redesigned screens. All render inside `.ui-scope`
   (scoped reset) and use the design tokens via the "ui:" Tailwind prefix. */
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Inbox, ChevronRight } from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");

/* True inside a brand-coloured header, so controls switch to their on-brand look. */
const OnBrandContext = createContext(false);

/* Page heading with optional description and actions. */
export function PageHeader({ title, description, actions, actionsClassName, className }) {
  return (
    <div className={cx("ui:mb-6 ui:flex ui:flex-wrap ui:items-end ui:justify-between ui:gap-4", className)}>
      <div className="ui:min-w-0">
        <h1 className="ui:text-[22px] ui:font-semibold ui:leading-tight ui:tracking-[-0.015em] ui:text-fg ui:md:text-[24px]">{title}</h1>
        {description && <p className="ui:mt-1 ui:text-[14px] ui:text-muted">{description}</p>}
      </div>
      {actions && <div className={cx("ui:flex ui:flex-wrap ui:items-center ui:gap-2", actionsClassName)}>{actions}</div>}
    </div>
  );
}

/* Bordered surface with an optional header row. */
export function Panel({ title, description, actions, children, className, bodyClassName, as: Tag = "section", ...rest }) {
  return (
    <Tag className={cx("ui:flex ui:min-w-0 ui:flex-col ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:shadow-card", className)} {...rest}>
      {(title || actions) && (
        <header className="ui:-m-px ui:mb-0 ui:flex ui:min-h-[52px] ui:items-center ui:gap-3 ui:rounded-t-panel ui:bg-brand ui:px-5 ui:py-3 ui:text-on-brand">
          <div className="ui:min-w-0 ui:flex-1">
            {title && <h2 className="ui:text-[15px] ui:font-semibold ui:leading-snug ui:text-on-brand">{title}</h2>}
            {description && <p className="ui:text-[12.5px] ui:text-on-brand/80">{description}</p>}
          </div>
          <OnBrandContext.Provider value={true}>{actions}</OnBrandContext.Provider>
        </header>
      )}
      <div className={cx("ui:min-w-0 ui:flex-1", bodyClassName)}>{children}</div>
    </Tag>
  );
}

/* Compact metric: label, value, optional hint/icon. */
export function Stat({ label, value, hint, icon: Icon, tone = "default", className }) {
  const tones = {
    default: "ui:bg-subtle ui:text-muted",
    primary: "ui:bg-primary-soft ui:text-primary-text",
    success: "ui:bg-success-soft ui:text-success-text",
    warning: "ui:bg-warning-soft ui:text-warning-text",
    danger: "ui:bg-danger-soft ui:text-danger-text",
  };
  return (
    <div className={cx("ui:flex ui:items-start ui:gap-3", className)}>
      {Icon && (
        <span className={cx("ui:hidden ui:size-9 ui:shrink-0 ui:place-items-center ui:rounded-control ui:sm:grid", tones[tone])}>
          <Icon size={17} aria-hidden="true" />
        </span>
      )}
      <div className="ui:min-w-0">
        <div className="ui:text-[12.5px] ui:font-medium ui:text-muted">{label}</div>
        <div className="ui-num ui:mt-0.5 ui:text-[22px] ui:font-semibold ui:leading-tight ui:tracking-[-0.01em] ui:text-fg">{value}</div>
        {hint && <div className="ui:mt-0.5 ui:text-[12px] ui:text-muted">{hint}</div>}
      </div>
    </div>
  );
}

/* A row of stats inside one bordered strip (instead of one oversized card each). */
export function StatStrip({ children, className }) {
  return (
    <div className={cx("ui:grid ui:grid-cols-2 ui:gap-px ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-line ui:shadow-card ui:lg:grid-flow-col ui:lg:auto-cols-fr ui:lg:grid-cols-none", className)}>
      {children}
    </div>
  );
}
export function StatCell({ children, className }) {
  return <div className={cx("ui:bg-surface ui:px-5 ui:py-4", className)}>{children}</div>;
}

const BADGE_TONES = {
  neutral: "ui:bg-subtle ui:text-muted ui:border-line",
  primary: "ui:bg-primary-soft ui:text-primary-text ui:border-transparent",
  success: "ui:bg-success-soft ui:text-success-text ui:border-transparent",
  warning: "ui:bg-warning-soft ui:text-warning-text ui:border-transparent",
  danger: "ui:bg-danger-soft ui:text-danger-text ui:border-transparent",
};
const BADGE_ON_BRAND = "ui:bg-white/20 ui:text-on-brand ui:border-transparent";
export function Badge({ tone = "neutral", children, className }) {
  const onBrand = useContext(OnBrandContext);
  return (
    <span className={cx("ui:inline-flex ui:items-center ui:gap-1 ui:whitespace-nowrap ui:rounded-full ui:border ui:px-2 ui:py-px ui:text-[11.5px] ui:font-medium", onBrand ? BADGE_ON_BRAND : BADGE_TONES[tone], className)}>
      {children}
    </span>
  );
}

const BUTTON_VARIANTS = {
  primary: "ui:bg-primary ui:text-on-primary ui:hover:bg-primary-hover ui:border-transparent",
  secondary: "ui:bg-surface ui:text-fg ui:border-line-strong ui:hover:bg-hover",
  ghost: "ui:bg-transparent ui:text-muted ui:border-transparent ui:hover:bg-hover ui:hover:text-fg",
};
const BUTTON_SIZES = {
  sm: "ui:h-8 ui:px-2.5 ui:text-[12.5px] ui:gap-1.5",
  md: "ui:h-9 ui:px-3.5 ui:text-[13.5px] ui:gap-2",
};
const BUTTON_ON_BRAND = {
  primary: "ui:bg-white ui:text-brand-text ui:hover:bg-white/90 ui:border-transparent",
  secondary: "ui:bg-white ui:text-fg ui:border-transparent ui:hover:bg-white/90",
  ghost: "ui:bg-transparent ui:text-on-brand/90 ui:border-transparent ui:hover:bg-white/15 ui:hover:text-on-brand",
};
export function Button({ variant = "secondary", size = "md", className, children, type = "button", ...rest }) {
  const onBrand = useContext(OnBrandContext);
  return (
    <button
      type={type}
      className={cx(
        "ui:inline-flex ui:shrink-0 ui:items-center ui:justify-center ui:whitespace-nowrap ui:rounded-control ui:border ui:font-medium ui:transition-colors ui:duration-150 ui:disabled:cursor-not-allowed ui:disabled:opacity-50",
        (onBrand ? BUTTON_ON_BRAND : BUTTON_VARIANTS)[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconButton({ label, children, className, ...rest }) {
  const onBrand = useContext(OnBrandContext);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "ui:grid ui:size-8 ui:place-items-center ui:rounded-control ui:border ui:transition-colors",
        onBrand ? "ui:border-white/30 ui:text-on-brand ui:hover:bg-white/15" : "ui:border-line ui:text-muted ui:hover:bg-hover ui:hover:text-fg",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ value = 0, className, label }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className={cx("ui:h-2 ui:w-full ui:overflow-hidden ui:rounded-full ui:bg-subtle", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div className="ui-progress-fill ui:h-full ui:rounded-full ui:bg-primary" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, className }) {
  return (
    <div className={cx("ui:flex ui:flex-col ui:items-center ui:justify-center ui:gap-2 ui:px-6 ui:py-10 ui:text-center", className)}>
      <span className="ui:grid ui:size-10 ui:place-items-center ui:rounded-full ui:bg-subtle ui:text-muted">
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className="ui:text-[13.5px] ui:font-medium ui:text-fg">{title}</div>
      {description && <div className="ui:max-w-xs ui:text-[12.5px] ui:text-muted">{description}</div>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("ui-skeleton", className)} aria-hidden="true" />;
}

export function InlineError({ children }) {
  return (
    <div role="alert" className="ui:px-5 ui:py-6 ui:text-[13.5px] ui:text-danger-text">
      {children}
    </div>
  );
}

/* Bordered strip of KPI cells, 1 column on phones; pass md:grid-cols-N. */
export function KpiStrip({ children, className }) {
  return (
    <div className={cx("ui:grid ui:grid-cols-1 ui:gap-px ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-line ui:shadow-card", className)}>
      {children}
    </div>
  );
}

/* KPI cell: a button when it opens something, plain otherwise. */
export const KpiCell = ({ icon: Icon, label, value, onClick, actionLabel }) => {
  const body = (
    <>
      <span className="ui:grid ui:size-9 ui:shrink-0 ui:place-items-center ui:rounded-control ui:bg-primary-soft ui:text-primary-text">
        <Icon size={17} aria-hidden="true" />
      </span>
      <span className="ui:min-w-0 ui:flex-1">
        <span className="ui:block ui:text-[12.5px] ui:font-medium ui:text-muted">{label}</span>
        <span className="ui-num ui:mt-0.5 ui:block ui:text-[24px] ui:font-semibold ui:leading-tight ui:tracking-[-0.01em] ui:text-fg">{value}</span>
      </span>
      {onClick && (
        <span className="ui:hidden ui:items-center ui:gap-0.5 ui:self-center ui:text-[12px] ui:font-medium ui:text-primary-text ui:sm:inline-flex">
          {actionLabel} <ChevronRight size={14} aria-hidden="true" />
        </span>
      )}
    </>
  );
  const cls = "ui:flex ui:w-full ui:items-start ui:gap-3 ui:bg-surface ui:px-5 ui:py-4 ui:text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} ui:transition-colors ui:hover:bg-hover`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
};

/* One block of the recent-activity board. */
/* Shows the first VISIBLE_ROWS rows; the rest scroll inside the card.
   The height is measured, so rows that wrap onto several lines are never cut. */
const VISIBLE_ROWS = 3;
export const ActivitySection = ({ icon: Icon, title, items, empty, render }) => {
  const listRef = useRef(null);
  const [maxHeight, setMaxHeight] = useState();
  const count = items?.length || 0;

  useLayoutEffect(() => {
    const ul = listRef.current;
    if (!ul) return undefined;
    const measure = () => {
      const rows = ul.children;
      if (rows.length <= VISIBLE_ROWS) { setMaxHeight(undefined); return; }
      const last = rows[VISIBLE_ROWS - 1];
      setMaxHeight(last.offsetTop + last.offsetHeight); // ul is the offsetParent (position: relative)
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ul);
    return () => ro.disconnect();
  }, [count]);

  return (
    <div className="ui:flex ui:min-w-0 ui:flex-col ui:rounded-control ui:border ui:border-line">
      <div className="ui:flex ui:items-center ui:gap-2 ui:rounded-t-control ui:border-b ui:border-line ui:bg-brand-soft ui:px-4 ui:py-2.5">
        <Icon size={15} className="ui:text-brand-text" aria-hidden="true" />
        <h3 className="ui:flex-1 ui:truncate ui:text-[13px] ui:font-semibold ui:text-brand-text">{title}</h3>
        <Badge>{count}</Badge>
      </div>
      <ul
        ref={listRef}
        className="ui-no-scrollbar ui:relative ui:divide-y ui:divide-line ui:overflow-y-auto ui:overscroll-contain"
        style={{ maxHeight }}
        tabIndex={count > VISIBLE_ROWS ? 0 : undefined}
        aria-label={count > VISIBLE_ROWS ? `${title}, scroll for more` : undefined}
      >
        {count ? (
          items.map((it, i) => (
            <li key={i} className="ui:px-4 ui:py-2.5 ui:text-[13px] ui:leading-snug ui:text-fg">
              {render(it)}
            </li>
          ))
        ) : (
          <li className="ui:px-4 ui:py-5 ui:text-center ui:text-[13px] ui:text-muted">{empty}</li>
        )}
      </ul>
    </div>
  );
};

/* Labelled native select; all props go to the <select>. */
export const fieldClass =
  "ui:h-10 ui:w-full ui:rounded-control ui:border ui:border-line-strong ui:bg-surface ui:px-3 ui:text-[14px] ui:text-fg ui:outline-none ui:transition-[border-color,box-shadow] ui:duration-150 ui:focus:border-primary ui:focus:ring-[3px] ui:focus:ring-primary/20 ui:disabled:opacity-60";
export function Select({ id, label, hint, className, children, ...rest }) {
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="ui:mb-1.5 ui:block ui:text-[13px] ui:font-medium ui:text-fg">{label}</label>}
      <select id={id} className={fieldClass} {...rest}>{children}</select>
      {hint && <p className="ui:mt-1.5 ui:text-[12px] ui:text-muted">{hint}</p>}
    </div>
  );
}

const node = PropTypes.node;
PageHeader.propTypes = { title: node.isRequired, description: node, actions: node, actionsClassName: PropTypes.string, className: PropTypes.string };
Panel.propTypes = { title: node, description: node, actions: node, children: node, className: PropTypes.string, bodyClassName: PropTypes.string, as: PropTypes.elementType };
Stat.propTypes = { label: node.isRequired, value: node, hint: node, icon: PropTypes.elementType, tone: PropTypes.string, className: PropTypes.string };
StatStrip.propTypes = { children: node, className: PropTypes.string };
StatCell.propTypes = { children: node, className: PropTypes.string };
Badge.propTypes = { tone: PropTypes.string, children: node, className: PropTypes.string };
Button.propTypes = { variant: PropTypes.string, size: PropTypes.string, className: PropTypes.string, children: node, type: PropTypes.string };
IconButton.propTypes = { label: PropTypes.string.isRequired, children: node, className: PropTypes.string };
ProgressBar.propTypes = { value: PropTypes.number, className: PropTypes.string, label: PropTypes.string };
EmptyState.propTypes = { icon: PropTypes.elementType, title: node.isRequired, description: node, className: PropTypes.string };
Skeleton.propTypes = { className: PropTypes.string };
InlineError.propTypes = { children: node };
KpiStrip.propTypes = { children: node, className: PropTypes.string };
KpiCell.propTypes = { icon: PropTypes.elementType.isRequired, label: node.isRequired, value: node, onClick: PropTypes.func, actionLabel: node };
ActivitySection.propTypes = { icon: PropTypes.elementType.isRequired, title: node.isRequired, items: PropTypes.array, empty: node, render: PropTypes.func.isRequired };
Select.propTypes = { id: PropTypes.string.isRequired, label: node, hint: node, className: PropTypes.string, children: node };
