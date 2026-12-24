/* Shared presentation for the Road Map (macro) and Planner (micro) screens.
   Display only: every screen keeps its own state, API calls and modals. */
import PropTypes from "prop-types";
import { Badge } from "../ui";

export {
  thClass, tdClass, FilterSelect, EmptyRow,
  TableToolbar as PlannerToolbar, DataTable as PlannerTable, TableLoading as PlannerLoading, TableError as PlannerError,
} from "../ui/DataTable";

/* "Monday: Module" pairs, one per line; falls back to the original "N/A". */
export function DayModules({ days, modules }) {
  if (!days.length) return "N/A";
  return (
    <ul className="ui:flex ui:flex-col ui:gap-1">
      {days.map((day, i) => (
        <li key={`${day}-${i}`} className="ui:flex ui:gap-2">
          <span className="ui:w-[84px] ui:shrink-0 ui:font-medium ui:text-muted">{day}:</span>
          <span className="ui:min-w-0">{modules[i] || "N/A"}</span>
        </li>
      ))}
    </ul>
  );
}

export function ModeBadge({ mode }) {
  if (!mode) return "N/A";
  const tone = /practical/i.test(mode) ? "success" : /theor/i.test(mode) ? "primary" : "neutral";
  return <Badge tone={tone}>{mode}</Badge>;
}

export function RoleBadge({ role }) {
  if (!role) return null;
  return <Badge tone="neutral" className="ui:capitalize">{role}</Badge>;
}

DayModules.propTypes = { days: PropTypes.array.isRequired, modules: PropTypes.array.isRequired };
ModeBadge.propTypes = { mode: PropTypes.string };
RoleBadge.propTypes = { role: PropTypes.string };
