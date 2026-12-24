import React, { useState, useEffect } from "react";
import { Modal, Button, Form, Row, Col } from "react-bootstrap";
import {
  fetchMicroPlanner,
  addMicroPlanner,
  updateMicroPlanner,
} from "../../api/trainerAPIservice";
import { fetchDepartments } from "../../api/adminAPIservice";
import "../../utils/css/Trainee CSS/Microplanner.css";
import "../../index.css"
import { Plus, Pencil } from "lucide-react";
import { PageHeader, Panel, Button as UiButton } from "../../components/ui";
import {
  PlannerToolbar, FilterSelect, PlannerTable, EmptyRow, PlannerLoading, PlannerError, DayModules, ModeBadge, RoleBadge, tdClass,
} from "../../components/planner/PlannerParts";

const MicroPlanner = () => {
  const [planners, setPlanners] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [currentPlanner, setCurrentPlanner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dayModulePairs, setDayModulePairs] = useState([{ day: "", module: "" }]);

  // Filter by week (unchanged)
  const [selectedWeek, setSelectedWeek] = useState("");
  const [departments, setDepartments] = useState([]);

  const monthOptions = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ];
  const weekOptions = ["Week 1", "Week 2", "Week 3", "Week 4"];
  const modeOptions = ["Theoretical", "Practical"];
  const dayOptions = [
    "Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"
  ];

  // ✅ NEW: Role options
  const roleOptions = [
    { value: "trainee", label: "Trainee" },
    { value: "employee", label: "Employee" },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [plannerResult, deptResult] = await Promise.all([
          fetchMicroPlanner(),
          fetchDepartments(),
        ]);
        const planners = plannerResult.success ? plannerResult.data : [];
        if (plannerResult.success) {
          setPlanners(planners);
        } else {
          setError("Failed to fetch microplanner data.");
        }
        if (deptResult.success && deptResult.data?.length) {
          setDepartments(deptResult.data);
        } else {
          const unique = [...new Set(planners.map(p => p.department).filter(Boolean))];
          setDepartments(unique.map(d => ({ value: d, label: d })));
        }
      } catch (error) {
        setError("An error occurred while fetching microplanner data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (currentPlanner && currentPlanner.days && currentPlanner.name_of_topic) {
      const days = currentPlanner.days.split(",").map((d) => d.trim());
      const modules = Array.isArray(currentPlanner.name_of_topic) ? currentPlanner.name_of_topic : [];
      const pairs = days
        .map((day, index) => ({ day, module: modules[index] || "" }))
        .filter((pair) => pair.day);
      setDayModulePairs(pairs.length ? pairs : [{ day: "", module: "" }]);
    } else {
      setDayModulePairs([{ day: "", module: "" }]);
    }
  }, [currentPlanner]);

  const handleShowModal = (planner = null) => {
    setCurrentPlanner(planner);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setCurrentPlanner(null);
    setDayModulePairs([{ day: "", module: "" }]);
  };

  const addPair = () => setDayModulePairs([...dayModulePairs, { day: "", module: "" }]);

  const removePair = (index) => {
    const updatedPairs = dayModulePairs.filter((_, i) => i !== index);
    setDayModulePairs(updatedPairs.length ? updatedPairs : [{ day: "", module: "" }]);
  };

  const updatePair = (index, field, value) => {
    const updatedPairs = [...dayModulePairs];
    updatedPairs[index][field] = value;
    setDayModulePairs(updatedPairs);
  };

  const handleSavePlanner = async (event) => {
    event.preventDefault();
    setLoading(true);
    const form = event.target;

    const days = dayModulePairs.map((pair) => pair.day).filter((d) => d);
    const name_of_topic = dayModulePairs.map((pair) => pair.module).filter((m) => m);

    if (days.length !== name_of_topic.length || days.length === 0) {
      setError("Please provide at least one day and corresponding module.");
      setLoading(false);
      return;
    }

    const newPlanner = {
      id: currentPlanner ? currentPlanner.id : null,
      month: form.elements.month.value,
      week: form.elements.week.value,
      days: days.join(","),
      department: form.elements.department.value,
      no_of_sessions: parseInt(form.elements.no_of_sessions.value, 10),
      name_of_topic,
      mode: form.elements.mode.value,
      // ✅ include role in payload
      role: form.elements.role.value,
    };

    const result = currentPlanner
      ? await updateMicroPlanner(newPlanner)
      : await addMicroPlanner(newPlanner);

    if (result.success) {
      const updatedData = await fetchMicroPlanner();
      if (updatedData.success) setPlanners(updatedData.data);
      handleCloseModal();
    } else {
      console.error("Failed to save microplanner:", result.error);
      setError("Failed to save microplanner: " + result.error);
    }
    setLoading(false);
  };

  // Filter by selectedWeek (unchanged)
  const filteredPlanners = planners.filter((p) =>
    selectedWeek ? p.week === selectedWeek : true
  );

  return (
    <div className="ui-scope">
      <PageHeader
        title="Planner"
        description="Weekly plan of days, modules and sessions."
        actions={
          <UiButton variant="primary" onClick={() => handleShowModal()}>
            <Plus size={16} aria-hidden="true" /> Add Planner
          </UiButton>
        }
      />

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
            <PlannerTable label="Planner" headers={["Month", "Week", "Days & Modules", "Department", "Sessions", "Mode", "Role", "Modify"]}>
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
                      <td className={tdClass}><RoleBadge role={planner.role} /></td>
                      <td className={tdClass}>
                        <UiButton size="sm" onClick={() => handleShowModal(planner)} aria-label={`Edit ${planner.week || "planner"} entry`}>
                          <Pencil size={14} aria-hidden="true" /> Edit
                        </UiButton>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <EmptyRow colSpan={8}>No Microplanner found for selected week.</EmptyRow>
              )}
            </PlannerTable>
          </>
        )}
      </Panel>

      <Modal show={showModal} onHide={handleCloseModal} centered className="ui-modal">
        <Modal.Header closeButton>
          <Modal.Title>
            {currentPlanner ? "Modify MicroPlanner" : "Add MicroPlanner"}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSavePlanner}>
          <Modal.Body>
            <Form.Group className="mb-3" controlId="formMonth">
              <Form.Label>Month</Form.Label>
              <Form.Select
                name="month"
                defaultValue={currentPlanner?.month || ""}
                required
              >
                <option value="">Select Month</option>
                {monthOptions.map((month) => (
                  <option key={month} value={month}>{month}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formWeek">
              <Form.Label>Week</Form.Label>
              <Form.Select
                name="week"
                defaultValue={currentPlanner?.week || ""}
                required
              >
                <option value="">Select Week</option>
                {weekOptions.map((week) => (
                  <option key={week} value={week}>{week}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Day & Module Pairs</Form.Label>
              {dayModulePairs.map((pair, index) => (
                <Row key={index} className="mb-2 align-items-end">
                  <Col md={5}>
                    <Form.Select
                      name={`day-${index}`}
                      value={pair.day}
                      onChange={(e) => updatePair(index, "day", e.target.value)}
                      required
                    >
                      <option value="">Select Day</option>
                      {dayOptions.map((day) => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col md={5}>
                    <Form.Control
                      type="text"
                      placeholder="Enter Module"
                      value={pair.module}
                      onChange={(e) => updatePair(index, "module", e.target.value)}
                      required
                    />
                  </Col>
                  <Col md={2} className="text-end">
                    {index > 0 && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => removePair(index)}
                      >
                        <i className="bi bi-trash"></i>
                      </Button>
                    )}
                    {index === dayModulePairs.length - 1 && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={addPair}
                        className="ms-2"
                      >
                        <i className="bi bi-plus"></i>
                      </Button>
                    )}
                  </Col>
                </Row>
              ))}
            </Form.Group>

            <Form.Group className="mb-3" controlId="formDepartment">
              <Form.Label>Department</Form.Label>
              <Form.Select
                name="department"
                defaultValue={currentPlanner?.department || ""}
                required
              >
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept.value} value={dept.value}>{dept.label}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formSessions">
              <Form.Label>No. of Sessions</Form.Label>
              <Form.Control
                type="number"
                name="no_of_sessions"
                defaultValue={currentPlanner?.no_of_sessions || 1}
                min="1"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formMode">
              <Form.Label>Mode</Form.Label>
              <Form.Select
                name="mode"
                defaultValue={currentPlanner?.mode || "Theoretical"}
                required
              >
                <option value="">Select Mode</option>
                {modeOptions.map((mode) => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </Form.Select>
            </Form.Group>

            {/* ✅ NEW: Role dropdown */}
            <Form.Group className="mb-3" controlId="formRole">
              <Form.Label>Role</Form.Label>
              <Form.Select
                name="role"
                defaultValue={currentPlanner?.role || "trainee"}
                required
              >
                {roleOptions.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button variant="success" type="submit">
              {currentPlanner ? "Save Changes" : "Add MicroPlanner"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default MicroPlanner;
