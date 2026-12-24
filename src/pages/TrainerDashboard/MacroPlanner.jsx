import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainer CSS/Macroplanner.css";
import {
  fetchMacroPlanner,
  addMacroPlanner,
  updateMacroPlanner,
} from "../../api/trainerAPIservice";
import { fetchDepartments } from "../../api/adminAPIservice";
import "../../index.css";
import { Plus, Pencil } from "lucide-react";
import { PageHeader, Panel, Button as UiButton } from "../../components/ui";
import {
  PlannerToolbar, FilterSelect, PlannerTable, EmptyRow, PlannerLoading, PlannerError, RoleBadge, tdClass,
} from "../../components/planner/PlannerParts";

const MacroPlanner = () => {
  const [planners, setPlanners] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [currentPlanner, setCurrentPlanner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);

  const monthOptions = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const durationOptions = [
    "1 Month","2 Months","3 Months","4 Months","5 Months","6 Months",
  ];

  const weekOptions = ["week 1","week 2","week 3","week 4"];

  const roleOptions = [
    { value: "trainee", label: "Trainee" },
    { value: "employee", label: "Employee" },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [plannerResult, deptResult] = await Promise.all([
          fetchMacroPlanner(),
          fetchDepartments(),
        ]);
        const planners = plannerResult.data || [];
        if (plannerResult.success) {
          setPlanners(planners);
        } else {
          setError("Failed to fetch macroplanner data.");
        }
        if (deptResult.success && deptResult.data?.length) {
          setDepartments(deptResult.data);
        } else {
          const unique = [...new Set(planners.map(p => p.department).filter(Boolean))];
          setDepartments(unique.map(d => ({ value: d, label: d })));
        }
      } catch (err) {
        setError("An error occurred while fetching macroplanner data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleShowModal = (planner = null) => {
    setCurrentPlanner(planner);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setCurrentPlanner(null);
  };

  const handleSavePlanner = async (event) => {
    event.preventDefault();
    setLoading(true);
    const form = event.target;

    const newPlanner = {
      id: currentPlanner ? currentPlanner.id : null,
      month: form.elements.month.value,
      week: form.elements.week.value,
      duration: form.elements.duration.value,
      department: form.elements.department.value,
      module: form.elements.module.value,
      role: form.elements.role.value,
    };

    const result = currentPlanner
      ? await updateMacroPlanner(newPlanner)
      : await addMacroPlanner(newPlanner);

    if (result.success) {
      const updatedData = await fetchMacroPlanner();
      if (updatedData.success) setPlanners(updatedData.data || []);
      handleCloseModal();
    } else {
      console.error("Failed to save macroplanner:", result.error);
    }
    setLoading(false);
  };

  const filteredPlanners = planners.filter((p) =>
    selectedWeek ? p.week === selectedWeek : true
  );

  return (
    <div className="ui-scope">
      <PageHeader
        title="Road Map"
        description="Training road map by duration, department and module."
        actions={
          <UiButton variant="primary" onClick={() => handleShowModal()}>
            <Plus size={16} aria-hidden="true" /> Add Road Map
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
              <FilterSelect id="roadmap-week" label="Week" onChange={(e) => setSelectedWeek(e.target.value)} value={selectedWeek}>
                <option value="">All Weeks</option>
                {weekOptions.map((week) => (
                  <option key={week} value={week}>
                    {week}
                  </option>
                ))}
              </FilterSelect>
            </PlannerToolbar>
            <PlannerTable label="Road Map" headers={["Duration", "Department", "Module", "Role", "Modify"]}>
              {filteredPlanners.length > 0 ? (
                filteredPlanners.map((planner) => (
                  <tr key={planner.id}>
                    <td className={`${tdClass} ui:whitespace-nowrap`}>{planner.duration}</td>
                    <td className={tdClass}>{planner.department}</td>
                    <td className={`${tdClass} ui:font-medium`}>{planner.module}</td>
                    <td className={tdClass}><RoleBadge role={planner.role} /></td>
                    <td className={tdClass}>
                      <UiButton size="sm" onClick={() => handleShowModal(planner)} aria-label={`Edit ${planner.module || "road map"}`}>
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </UiButton>
                    </td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={5}>No Macroplanner found for selected week.</EmptyRow>
              )}
            </PlannerTable>
          </>
        )}
      </Panel>

      <Modal show={showModal} onHide={handleCloseModal} centered className="ui-modal">
        <Modal.Header closeButton>
          <Modal.Title>
            {currentPlanner ? "Modify MacroPlanner" : "Add MacroPlanner"}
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
                {weekOptions.map((week) => (
                  <option key={week} value={week}>{week}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formDuration">
              <Form.Label>Duration</Form.Label>
              <Form.Select
                name="duration"
                defaultValue={currentPlanner?.duration || ""}
                required
              >
                {durationOptions.map((duration) => (
                  <option key={duration} value={duration}>{duration}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formDepartment">
              <Form.Label>Department</Form.Label>
              <Form.Select
                name="department"
                defaultValue={currentPlanner?.department || ""}
                required
              >
                {departments.map((dept) => (
                  <option key={dept.value} value={dept.value}>{dept.label}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formModule">
              <Form.Label>Module</Form.Label>
              <Form.Control
                type="text"
                name="module"
                placeholder="Enter module..."
                defaultValue={currentPlanner?.module || ""}
                required
              />
            </Form.Group>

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
            <Button variant="primary" type="submit">
              {currentPlanner ? "Save Changes" : "Add MacroPlanner"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default MacroPlanner;
