import PropTypes from "prop-types";
import { ArrowLeft, ChevronRight, Send } from "lucide-react";
import { Button, fieldClass } from "../ui";

/* Shared pieces for the query / feedback / concern screens. */

export const textareaClass = fieldClass.replace("ui:h-10", "ui:min-h-28 ui:py-2.5 ui:leading-relaxed ui:resize-y");

export function Field({ id, label, hint, children, className }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="ui:mb-1.5 ui:block ui:text-[13px] ui:font-medium ui:text-fg">{label}</label>
      {children}
      {hint && <p className="ui:mt-1.5 ui:text-[12px] ui:text-muted">{hint}</p>}
    </div>
  );
}

export function Notice({ tone = "danger", children }) {
  const tones = {
    danger: "ui:border-danger/30 ui:bg-danger-soft ui:text-danger-text",
    success: "ui:border-success/30 ui:bg-success-soft ui:text-success-text",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`ui:mb-4 ui:rounded-control ui:border ui:px-4 ui:py-2.5 ui:text-[13.5px] ui:font-medium ${tones[tone]}`}>
      {children}
    </div>
  );
}

/* Start screen: one large button per section. */
export function SectionHub({ options, onSelect }) {
  return (
    <div className="ui:grid ui:gap-3 ui:md:grid-cols-3">
      {options.map(({ key, label, description, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onSelect(key)}
          className="ui:group ui:flex ui:items-start ui:gap-4 ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:p-5 ui:text-left ui:shadow-card ui:transition-colors ui:hover:border-primary/50 ui:hover:bg-hover"
        >
          <span className="ui:grid ui:size-11 ui:shrink-0 ui:place-items-center ui:rounded-control ui:bg-brand-soft ui:text-brand-text">
            <Icon size={20} aria-hidden="true" />
          </span>
          <span className="ui:min-w-0 ui:flex-1">
            <span className="ui:block ui:text-[15px] ui:font-semibold ui:text-fg">{label}</span>
            {description && <span className="ui:mt-0.5 ui:block ui:text-[13px] ui:text-muted">{description}</span>}
          </span>
          <ChevronRight size={18} aria-hidden="true" className="ui:mt-0.5 ui:text-muted ui:transition-transform ui:group-hover:translate-x-0.5" />
        </button>
      ))}
    </div>
  );
}

/* Two panes: list on the left, conversation on the right. Stacks on phones. */
export function ChatFrame({ list, children }) {
  return (
    <div className="ui:grid ui:gap-4 ui:lg:h-[calc(100dvh-14rem)] ui:lg:min-h-[520px] ui:lg:grid-cols-[minmax(280px,340px)_1fr]">
      <aside className="ui:flex ui:max-h-[420px] ui:min-h-0 ui:flex-col ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:shadow-card ui:lg:max-h-none">
        {list}
      </aside>
      <section className="ui:flex ui:min-h-[460px] ui:min-w-0 ui:flex-col ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:shadow-card ui:lg:min-h-0">
        {children}
      </section>
    </div>
  );
}

export function ListScroll({ children }) {
  return <div className="ui:min-h-0 ui:flex-1 ui:overflow-y-auto">{children}</div>;
}

export function QueryListItem({ active, onClick, title, sub, metaLeft, metaRight }) {
  return (
    <li className="ui:border-b ui:border-line ui:last:border-b-0">
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "true" : undefined}
        className={`ui:relative ui:block ui:w-full ui:px-4 ui:py-3 ui:text-left ui:transition-colors ${
          active ? "ui:bg-primary-soft" : "ui:hover:bg-hover"
        }`}
      >
        {active && <span aria-hidden="true" className="ui:absolute ui:inset-y-0 ui:left-0 ui:w-[3px] ui:bg-primary" />}
        <span className={`ui:block ui:truncate ui:text-[13.5px] ui:font-semibold ${active ? "ui:text-primary-text" : "ui:text-fg"}`}>{title}</span>
        <span className="ui:mt-0.5 ui:line-clamp-2 ui:block ui:text-[13px] ui:text-muted">{sub}</span>
        <span className="ui:mt-1.5 ui:flex ui:items-center ui:justify-between ui:gap-2 ui:text-[12px] ui:text-muted">
          <span className="ui:truncate">{metaLeft}</span>
          <span className="ui:shrink-0">{metaRight}</span>
        </span>
      </button>
    </li>
  );
}

export function PaneMessage({ icon: Icon, title, children }) {
  return (
    <div className="ui:flex ui:flex-1 ui:flex-col ui:items-center ui:justify-center ui:gap-2 ui:px-6 ui:py-10 ui:text-center">
      {Icon && (
        <span className="ui:grid ui:size-10 ui:place-items-center ui:rounded-full ui:bg-subtle ui:text-muted">
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <p className="ui:text-[14px] ui:font-medium ui:text-fg">{title}</p>
      {children && <div className="ui:text-[13px] ui:text-muted">{children}</div>}
    </div>
  );
}

export function ThreadHeader({ title, sub, onBack, backLabel = "Back", children }) {
  return (
    <header className="ui:border-b ui:border-line ui:px-5 ui:py-3.5">
      <div className="ui:flex ui:items-start ui:gap-3">
        {onBack && (
          <Button size="sm" variant="ghost" onClick={onBack} aria-label={backLabel} className="ui:-ml-2 ui:shrink-0">
            <ArrowLeft size={15} aria-hidden="true" />
          </Button>
        )}
        <div className="ui:min-w-0 ui:flex-1">
          <h3 className="ui:break-words ui:text-[15px] ui:font-semibold ui:text-fg">{title}</h3>
          {sub && <p className="ui:mt-0.5 ui:text-[12.5px] ui:text-muted">{sub}</p>}
        </div>
      </div>
      {children && <div className="ui:mt-3">{children}</div>}
    </header>
  );
}

export function MessageArea({ children }) {
  return (
    <div className="ui:flex ui:min-h-0 ui:flex-1 ui:flex-col ui:gap-3 ui:overflow-y-auto ui:bg-canvas ui:px-4 ui:py-4 ui:sm:px-5" role="log" aria-label="Conversation">
      {children}
    </div>
  );
}

/* `mine` puts the bubble on the right in the primary colour. */
export function Bubble({ mine = false, initials, name, meta, children }) {
  return (
    <div className={`ui:flex ui:items-end ui:gap-2 ${mine ? "ui:flex-row-reverse" : ""}`}>
      {initials && (
        <span
          title={name}
          aria-hidden="true"
          className={`ui:grid ui:size-7 ui:shrink-0 ui:place-items-center ui:rounded-full ui:text-[11.5px] ui:font-semibold ${
            mine ? "ui:bg-primary ui:text-on-primary" : "ui:bg-subtle ui:text-fg ui:ring-1 ui:ring-line"
          }`}
        >
          {initials}
        </span>
      )}
      <div
        className={`ui:max-w-[min(78%,560px)] ui:rounded-[14px] ui:px-3.5 ui:py-2.5 ${
          mine
            ? "ui:rounded-br-[4px] ui:bg-primary ui:text-on-primary"
            : "ui:rounded-bl-[4px] ui:border ui:border-line ui:bg-surface ui:text-fg"
        }`}
      >
        <div className="ui:whitespace-pre-wrap ui:break-words ui:text-[14px] ui:leading-relaxed">{children}</div>
        {meta && <div className={`ui:mt-1 ui:text-[11.5px] ${mine ? "ui:text-on-primary/75" : "ui:text-muted"}`}>{meta}</div>}
      </div>
    </div>
  );
}

export function Composer({ id, value, onChange, onKeyDown, onSend, placeholder, label = "Reply", sendLabel = "Send" }) {
  return (
    <div className="ui:flex ui:items-center ui:gap-2 ui:border-t ui:border-line ui:bg-surface ui:px-4 ui:py-3">
      <label htmlFor={id} className="ui:sr-only">{label}</label>
      <input id={id} type="text" className={fieldClass} value={value} onChange={onChange} onKeyDown={onKeyDown} placeholder={placeholder} />
      <Button variant="primary" onClick={onSend} className="ui:h-10 ui:shrink-0">
        <Send size={15} aria-hidden="true" /> {sendLabel}
      </Button>
    </div>
  );
}

const node = PropTypes.node;
Field.propTypes = { id: PropTypes.string.isRequired, label: node.isRequired, hint: node, children: node, className: PropTypes.string };
Notice.propTypes = { tone: PropTypes.oneOf(["danger", "success"]), children: node };
SectionHub.propTypes = {
  options: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: node, description: node, icon: PropTypes.elementType })).isRequired,
  onSelect: PropTypes.func.isRequired,
};
ChatFrame.propTypes = { list: node, children: node };
ListScroll.propTypes = { children: node };
QueryListItem.propTypes = { active: PropTypes.bool, onClick: PropTypes.func, title: node, sub: node, metaLeft: node, metaRight: node };
PaneMessage.propTypes = { icon: PropTypes.elementType, title: node, children: node };
ThreadHeader.propTypes = { title: node, sub: node, onBack: PropTypes.func, backLabel: PropTypes.string, children: node };
MessageArea.propTypes = { children: node };
Bubble.propTypes = { mine: PropTypes.bool, initials: PropTypes.string, name: PropTypes.string, meta: node, children: node };
Composer.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func,
  onKeyDown: PropTypes.func,
  onSend: PropTypes.func,
  placeholder: PropTypes.string,
  label: PropTypes.string,
  sendLabel: PropTypes.string,
};
