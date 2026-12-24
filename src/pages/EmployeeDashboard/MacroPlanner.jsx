import React, { useState, useEffect } from "react";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainer CSS/Macroplanner.css";
import { fetchMacroPlanner } from "../../api/employeeAPIservice";
import { PageHeader, Panel } from "../../components/ui";
import {
  PlannerToolbar, FilterSelect, PlannerTable, EmptyRow, PlannerLoading, PlannerError, ModeBadge, tdClass,
} from "../../components/planner/PlannerParts";

const MacroPlanner = () => {
  const [planners, setPlanners] = useState([]);
  const [weeks, setWeeks] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(""); // "" => All Weeks
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Normalize helper => "week 2"
  const normalizeWeek = (w) =>
    String(w || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await fetchMacroPlanner();
        if (result.success) {
          // normalize week values in data
          const data = result.data.map((p) => ({
            ...p,
            week: normalizeWeek(p.week),
          }));
          setPlanners(data);

          // unique, sorted weeks for dropdown
          const uniqueWeeks = [...new Set(data.map((p) => p.week))].sort(
            (a, b) => {
              const na = parseInt(a.match(/\d+/)?.[0] || "0", 10);
              const nb = parseInt(b.match(/\d+/)?.[0] || "0", 10);
              return na - nb;
            }
          );
          setWeeks(uniqueWeeks);
        } else {
          setError("Failed to fetch macroplanner data.");
        }
      } catch {
        setError("An error occurred while fetching macroplanner data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredPlanners = planners.filter((p) =>
    selectedWeek ? p.week === normalizeWeek(selectedWeek) : true
  );

  const prettyWeek = (w) =>
    w.replace(/^week\s/, (m) => m.charAt(0).toUpperCase() + m.slice(1)); // "Week 2"

  return (
    <div className="ui-scope">
      <PageHeader title="Road Map" description="Your training road map by duration, department and module." />

      <Panel>
        {loading ? (
          <PlannerLoading />
        ) : error ? (
          <PlannerError>{error}</PlannerError>
        ) : (
          <>
            <PlannerToolbar count={filteredPlanners.length}>
              <FilterSelect id="roadmap-week" label="Week" onChange={(e) => setSelectedWeek(e.target.value)} value={selectedWeek}>
                <option value="">All Weeks</option>
                {weeks.map((w) => (
                  <option key={w} value={w}>
                    {prettyWeek(w)}
                  </option>
                ))}
              </FilterSelect>
            </PlannerToolbar>
            <PlannerTable label="Road Map" headers={["Duration", "Department", "Module", "Mode"]}>
              {filteredPlanners.length > 0 ? (
                filteredPlanners.map((planner) => (
                  <tr key={planner.id}>
                    <td className={`${tdClass} ui:whitespace-nowrap`}>{planner.duration}</td>
                    <td className={tdClass}>{planner.department}</td>
                    <td className={`${tdClass} ui:font-medium`}>{planner.module}</td>
                    <td className={tdClass}><ModeBadge mode={planner.mode} /></td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={4}>No Macroplanner found for selected week.</EmptyRow>
              )}
            </PlannerTable>
          </>
        )}
      </Panel>
    </div>
  );
};

export default MacroPlanner;
