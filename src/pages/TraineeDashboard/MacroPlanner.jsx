// MacroPlanner.jsx (Trainee view — read-only, uses trainee API only)
import React, { useState, useEffect } from "react";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainer CSS/Macroplanner.css";
import { fetchMacroPlanner } from "../../api/traineeAPIservice"; // trainee API
import "../../index.css";
import { PageHeader, Panel } from "../../components/ui";
import {
  PlannerToolbar, FilterSelect, PlannerTable, EmptyRow, PlannerLoading, PlannerError, RoleBadge, tdClass,
} from "../../components/planner/PlannerParts";

const MacroPlanner = () => {
  const [planners, setPlanners] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const monthOptions = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const durationOptions = [
    "1 Month","2 Months","3 Months","4 Months","5 Months","6 Months",
  ];

  const departmentOptions = [
    "HR","IT","Finance","Marketing","Sales",
    "Operations","Support","Training","Development","Design",
  ];

  const weekOptions = ["week 1","week 2","week 3","week 4"];

  // fetch data (trainee endpoint)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await fetchMacroPlanner();
        if (result && result.success) {
          setPlanners(result.data || []);
        } else {
          setError("Failed to fetch macroplanner data.");
        }
      } catch (err) {
        console.error("fetchMacroPlanner error:", err);
        setError("An error occurred while fetching macroplanner data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredPlanners = planners.filter((p) =>
    selectedWeek ? p.week === selectedWeek : true
  );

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
                {weekOptions.map((week) => (
                  <option key={week} value={week}>
                    {week}
                  </option>
                ))}
              </FilterSelect>
            </PlannerToolbar>
            <PlannerTable label="Road Map" headers={["Duration", "Department", "Module", "Role"]}>
              {filteredPlanners.length > 0 ? (
                filteredPlanners.map((planner) => (
                  <tr key={planner.id}>
                    <td className={`${tdClass} ui:whitespace-nowrap`}>{planner.duration}</td>
                    <td className={tdClass}>{planner.department}</td>
                    <td className={`${tdClass} ui:font-medium`}>{planner.module}</td>
                    <td className={tdClass}><RoleBadge role={planner.role} /></td>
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
