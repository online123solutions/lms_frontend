/* Generic data-table pieces for redesigned list screens (planners, people, reports).
   Presentation only; screens keep their own state, filtering and API calls. */
import PropTypes from "prop-types";
import { Search } from "lucide-react";
import { Skeleton, InlineError } from "./index";

const cx = (...c) => c.filter(Boolean).join(" ");

export const thClass = "ui:px-4 ui:py-3 ui:text-left ui:text-[12.5px] ui:font-semibold ui:whitespace-nowrap";
export const tdClass = "ui:px-4 ui:py-3 ui:align-top ui:text-[13.5px] ui:text-fg";

/* Filters on the left, optional entry count on the right. */
export function TableToolbar({ children, count, countLabel }) {
  return (
    <div className="ui:flex ui:flex-wrap ui:items-end ui:gap-3 ui:border-b ui:border-line ui:px-4 ui:py-3 ui:md:px-5">
      {children}
      {(typeof count === "number" || countLabel) && (
        <span className="ui-num ui:ml-auto ui:pb-2 ui:text-[12.5px] ui:text-muted">
          {countLabel || `${count} ${count === 1 ? "entry" : "entries"}`}
        </span>
      )}
    </div>
  );
}

const controlClass =
  "ui:h-9 ui:w-full ui:rounded-control ui:border ui:border-line-strong ui:bg-surface ui:px-2.5 ui:text-[13.5px] ui:text-fg ui:outline-none ui:focus:border-primary ui:focus:ring-[3px] ui:focus:ring-primary/20";

/* Compact labelled filter select for a toolbar. */
export function FilterSelect({ id, label, children, className, ...rest }) {
  return (
    <div className={cx("ui:w-full ui:sm:w-48", className)}>
      <label htmlFor={id} className="ui:mb-1 ui:block ui:text-[12px] ui:font-medium ui:text-muted">{label}</label>
      <select id={id} className={controlClass} {...rest}>{children}</select>
    </div>
  );
}

/* Labelled search input with a leading icon; all props go to the <input>. */
export function SearchField({ id, label, className, ...rest }) {
  return (
    <div className={cx("ui:w-full ui:sm:w-72", className)}>
      <label htmlFor={id} className="ui:mb-1 ui:block ui:text-[12px] ui:font-medium ui:text-muted">{label}</label>
      <div className="ui:relative">
        <Search size={15} aria-hidden="true" className="ui:pointer-events-none ui:absolute ui:left-2.5 ui:top-1/2 ui:-translate-y-1/2 ui:text-muted" />
        <input id={id} type="text" className={cx(controlClass, "ui:pl-8")} {...rest} />
      </div>
    </div>
  );
}

/* Table shell; headers pick up the brand colour from the global thead rule. */
export function DataTable({ headers, children, label, minWidth = 640 }) {
  return (
    <div className="ui:overflow-x-auto">
      <table className="ui:w-full ui:border-collapse" style={{ minWidth }} aria-label={label}>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={typeof h === "string" ? h : i} scope="col" className={thClass}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="ui:divide-y ui:divide-line ui:[&>tr:hover]:bg-hover">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="ui:px-4 ui:py-10 ui:text-center ui:text-[13.5px] ui:text-muted">{children}</td>
    </tr>
  );
}

export function TableLoading() {
  return (
    <div className="ui:flex ui:flex-col ui:gap-2.5 ui:p-5" aria-label="Loading">
      {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="ui:h-9 ui:w-full" />)}
    </div>
  );
}

export function TableError({ children }) {
  return <div className="ui:p-5"><InlineError>{children}</InlineError></div>;
}

TableToolbar.propTypes = { children: PropTypes.node, count: PropTypes.number, countLabel: PropTypes.node };
FilterSelect.propTypes = { id: PropTypes.string.isRequired, label: PropTypes.node.isRequired, children: PropTypes.node, className: PropTypes.string };
SearchField.propTypes = { id: PropTypes.string.isRequired, label: PropTypes.node.isRequired, className: PropTypes.string };
DataTable.propTypes = { headers: PropTypes.arrayOf(PropTypes.node).isRequired, children: PropTypes.node, label: PropTypes.string, minWidth: PropTypes.number };
EmptyRow.propTypes = { colSpan: PropTypes.number.isRequired, children: PropTypes.node };
TableError.propTypes = { children: PropTypes.node };
