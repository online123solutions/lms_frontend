// src/pages/TrainerDashboard/TraineesList.jsx
import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { fetchTrainees } from "../../api/trainerAPIservice";
import "../../utils/css/Trainer CSS/TrainingReport.css";
import { PageHeader, Panel, Button as UiButton } from "../../components/ui";
import {
  TableToolbar, SearchField, FilterSelect, DataTable, EmptyRow, TableLoading, TableError, tdClass,
} from "../../components/ui/DataTable";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");
const AVATAR = "ui:size-9 ui:shrink-0 ui:items-center ui:justify-center ui:rounded-full ui:bg-primary-soft ui:text-[12.5px] ui:font-semibold ui:text-primary-text";

const TraineesList = () => {
  const [trainees, setTrainees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("");

  useEffect(() => {
    const loadTrainees = async () => {
      setLoading(true);
      setError("");
      try {
        const result = await fetchTrainees();
        if (result.success) {
          setTrainees(result.data?.trainees || []);
        } else {
          const errorMsg = typeof result.error === 'string' 
            ? result.error 
            : result.error?.message || result.error?.detail || "Failed to fetch trainees";
          setError(errorMsg);
          setTrainees([]);
        }
      } catch (err) {
        setError(err.message || "Failed to fetch trainees");
        setTrainees([]);
      } finally {
        setLoading(false);
      }
    };
    loadTrainees();
  }, []);

  const uniqueDepts = useMemo(() => {
    return [...new Set(trainees.map(t => t.department).filter(Boolean))].sort();
  }, [trainees]);

  const filteredTrainees = useMemo(() => {
    let rows = trainees;
    if (selectedDept) {
      rows = rows.filter(t => (t.department || "") === selectedDept);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      rows = rows.filter((t) => {
        const name = (t.name || "").toLowerCase();
        const empId = (t.employee_id || "").toLowerCase();
        const email = (t.user?.email || "").toLowerCase();
        const username = (t.user?.username || "").toLowerCase();
        const dept = (t.department || "").toLowerCase();
        return name.includes(q) || empId.includes(q) || email.includes(q) || username.includes(q) || dept.includes(q);
      });
    }
    return rows;
  }, [trainees, query, selectedDept]);

  const getInitials = (name) => {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  };

  const filtersActive = Boolean(query || selectedDept);

  return (
    <div className="ui-scope">
      <PageHeader
        title="Total Trainees"
        description={loading || error ? undefined : `${trainees.length} ${trainees.length === 1 ? "trainee" : "trainees"} assigned to you.`}
      />

      <Panel>
        {loading ? (
          <TableLoading />
        ) : error ? (
          <TableError>{error}</TableError>
        ) : (
          <>
            <TableToolbar
              countLabel={filtersActive && filteredTrainees.length > 0 ? `Showing ${filteredTrainees.length} of ${trainees.length} trainees` : undefined}
            >
              <SearchField
                id="trainees-search"
                label="Search"
                placeholder="Search by Name, ID, Email, or Department"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search trainees"
              />
              <FilterSelect id="trainees-department" label="Department" value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                <option value="">All Departments</option>
                {uniqueDepts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </FilterSelect>
              {filtersActive && (
                <UiButton variant="ghost" onClick={() => { setQuery(""); setSelectedDept(""); }} aria-label="Clear filters">
                  <X size={15} aria-hidden="true" /> Clear
                </UiButton>
              )}
            </TableToolbar>

            <DataTable label="Trainees" minWidth={860} headers={["Trainee", "Employee ID", "Department", "Designation", "Email", "Username"]}>
              {filteredTrainees.length === 0 ? (
                <EmptyRow colSpan={6}>{query ? "No trainees found matching your search." : "No trainees found."}</EmptyRow>
              ) : (
                filteredTrainees.map((trainee, index) => (
                  <tr key={index}>
                    <td className={tdMid}>
                      <div className="ui:flex ui:items-center ui:gap-3">
                        {trainee.profile_picture && !trainee.profile_picture.includes("default_profile") ? (
                          <>
                            <img
                              src={trainee.profile_picture}
                              alt={trainee.name}
                              className="ui:size-9 ui:shrink-0 ui:rounded-full ui:object-cover"
                              onError={(e) => {
                                e.target.style.display = "none";
                                if (e.target.nextSibling) {
                                  e.target.nextSibling.style.display = "flex";
                                }
                              }}
                            />
                            <span style={{ display: "none" }} className={AVATAR} aria-hidden="true">{getInitials(trainee.name)}</span>
                          </>
                        ) : (
                          <span className={AVATAR} style={{ display: "flex" }} aria-hidden="true">{getInitials(trainee.name)}</span>
                        )}
                        <span className="ui:font-medium">{trainee.name || "N/A"}</span>
                      </div>
                    </td>
                    <td className={`${tdMid} ui-num`}>{trainee.employee_id || "N/A"}</td>
                    <td className={`${tdMid}`}>{trainee.department || "N/A"}</td>
                    <td className={`${tdMid}`}>{trainee.designation || "N/A"}</td>
                    <td className={`${tdMid} ui:text-muted`}>{trainee.user?.email || "N/A"}</td>
                    <td className={`${tdMid} ui:text-muted`}>{trainee.user?.username || "N/A"}</td>
                  </tr>
                ))
              )}
            </DataTable>
          </>
        )}
      </Panel>
    </div>
  );
};

export default TraineesList;
