import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainee CSS/Microplanner.css";
import { Eye } from "lucide-react";
import { PageHeader, Panel, Button as UiButton } from "../../components/ui";
import {
  PlannerToolbar, FilterSelect, PlannerTable, EmptyRow, PlannerLoading, PlannerError, DayModules, ModeBadge, tdClass,
} from "../../components/planner/PlannerParts";
import {
  fetchMicroPlanner,
} from "../../api/employeeAPIservice";

const MicroPlanner = () => {
  const [planners, setPlanners] = useState([]);
  const [weeks, setWeeks] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [currentPlanner, setCurrentPlanner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const weekOptions = [
    "Week 1", "Week 2", "Week 3", "Week 4"
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await fetchMicroPlanner();
        if (result.success) {
          setPlanners(result.data);
          const uniqueWeeks = [...new Set(result.data.map((p) => p.week))];
          setWeeks(uniqueWeeks);
        } else {
          setError("Failed to fetch microplanner data.");
        }
      } catch (error) {
        setError("An error occurred while fetching microplanner data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    console.log("Component mounted and data fetched");
  }, []);

  const handleShowModal = (planner) => {
    setCurrentPlanner(planner);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setCurrentPlanner(null);
  };

  const filteredPlanners = planners.filter((p) =>
    selectedWeek ? p.week === selectedWeek : true
  );

  return (
    <div className="ui-scope">
      <PageHeader title="Planner" description="Your weekly plan of days, modules and sessions." />

      <Panel>
        {loading ? (
          <PlannerLoading />
        ) : error ? (
          <PlannerError>{error}</PlannerError>
        ) : (
          <>
            <PlannerToolbar count={filteredPlanners.length}>
              <FilterSelect id="planner-week" label="Week" onChange={(e) => setSelectedWeek(e.target.value)} value={selectedWeek}>
                <option value="">All Weeks</option>
                {weekOptions.map((week) => (
                  <option key={week} value={week}>
                    {week}
                  </option>
                ))}
              </FilterSelect>
            </PlannerToolbar>
            <PlannerTable label="Planner" headers={["Month", "Week", "Days & Modules", "Department", "Sessions", "Mode", "Details"]}>
              {filteredPlanners.length > 0 ? (
                filteredPlanners.map((planner) => {
                  const days = planner.days ? planner.days.split(",").map((d) => d.trim()) : [];
                  const modules = Array.isArray(planner.name_of_topic) ? planner.name_of_topic : [];
                  return (
                    <tr key={planner.id}>
                      <td className={tdClass}>{planner.month}</td>
                      <td className={`${tdClass} ui:whitespace-nowrap`}>{planner.week}</td>
                      <td className={`${tdClass} ui:min-w-[240px]`}><DayModules days={days} modules={modules} /></td>
                      <td className={tdClass}>{planner.department}</td>
                      <td className={`${tdClass} ui-num`}>{planner.no_of_sessions}</td>
                      <td className={tdClass}><ModeBadge mode={planner.mode} /></td>
                      <td className={tdClass}>
                        <UiButton size="sm" onClick={() => handleShowModal(planner)} aria-label={`View ${planner.week || "planner"} details`}>
                          <Eye size={15} aria-hidden="true" /> View
                        </UiButton>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <EmptyRow colSpan={7}>No Microplanner found for selected week.</EmptyRow>
              )}
            </PlannerTable>
          </>
        )}
      </Panel>

      <Modal show={showModal} onHide={handleCloseModal} centered className="microplanner-modal ui-modal">
        <Modal.Header closeButton>
          <Modal.Title>MicroPlanner Details</Modal.Title>
        </Modal.Header>
        <Modal.Body className="modal-body-scroll">
          {currentPlanner && (
            <Form>
              <Form.Group className="mb-3" controlId="formWeek">
                <Form.Label>Week</Form.Label>
                <Form.Control
                  type="text"
                  value={currentPlanner.week}
                  readOnly
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="formDays">
                <Form.Label>Days & Modules</Form.Label>
                <Form.Control
                  as="textarea"
                  value={
                    currentPlanner.days
                      ? currentPlanner.days
                          .split(",")
                          .map((d) => d.trim())
                          .map((day, index) => `${day}: ${currentPlanner.name_of_topic[index] || "N/A"}`)
                          .join("\n")
                      : "N/A"
                  }
                  readOnly
                  style={{ height: "auto", minHeight: "60px", maxHeight: "120px", overflowY: "auto" }}
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="formDepartment">
                <Form.Label>Department</Form.Label>
                <Form.Control
                  type="text"
                  value={currentPlanner.department}
                  readOnly
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="formSessions">
                <Form.Label>No. of Sessions</Form.Label>
                <Form.Control
                  type="text"
                  value={currentPlanner.no_of_sessions}
                  readOnly
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="formMode">
                <Form.Label>Mode</Form.Label>
                <Form.Control
                  type="text"
                  value={currentPlanner.mode}
                  readOnly
                />
              </Form.Group>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default MicroPlanner;