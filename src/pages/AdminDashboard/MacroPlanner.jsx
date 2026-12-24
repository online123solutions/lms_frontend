import React, { useEffect, useMemo, useState } from "react";
import { Modal, Button, Form, Spinner } from "react-bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../utils/css/Trainer CSS/Macroplanner.css";
import {
  fetchMacroPlanner,
  addMacroPlanner,
  updateMacroPlanner,
  fetchDepartments,
} from "../../api/adminAPIservice";
import { Plus, Pencil } from "lucide-react";
import { PageHeader, Panel, Button as UiButton } from "../../components/ui";
import {
  PlannerToolbar, FilterSelect, PlannerTable, EmptyRow, PlannerLoading, PlannerError, ModeBadge, tdClass,
} from "../../components/planner/PlannerParts";

const durationOptions = [
  "1 Month","2 Months","3 Months","4 Months","5 Months","6 Months"
];
const staticWeekOptions = ["week 1","week 2","week 3","week 4"];
const modeOptions = ["Theoretical","Practical"];

const MacroPlanner = () => {
  const [planners, setPlanners] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedWeek, setSelectedWeek] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [currentPlanner, setCurrentPlanner] = useState(null);
  const [form, setForm] = useState({
    month: "",
    week: "",
    duration: "",
    department: "",
    module: "",
    mode: "Theoretical",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [plannerResult, deptResult] = await Promise.all([
          fetchMacroPlanner(),
          fetchDepartments(),
        ]);
        const planners = Array.isArray(plannerResult?.data) ? plannerResult.data : [];
        if (plannerResult?.success) setPlanners(planners);
        else setError("Failed to fetch macroplanner data.");
        if (deptResult?.success && deptResult.data?.length) {
          setDepartments(deptResult.data);
        } else {
          const unique = [...new Set(planners.map(p => p.department).filter(Boolean))];
          setDepartments(unique.map(d => ({ value: d, label: d })));
        }
      } catch {
        setError("An error occurred while fetching macroplanner data.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const weekOptions = useMemo(() => {
    const set = new Set(planners.map(p => p.week).filter(Boolean));
    const fromData = staticWeekOptions.filter(w => set.has(w));
    return fromData.length ? fromData : staticWeekOptions;
  }, [planners]);

  const filteredPlanners = useMemo(() => {
    return planners.filter(p => {
      const deptOk = selectedDepartment ? p.department === selectedDepartment : true;
      const weekOk = selectedWeek ? p.week === selectedWeek : true;
      return deptOk && weekOk;
    });
  }, [planners, selectedDepartment, selectedWeek]);

  const handleShowModal = (planner = null) => {
    setCurrentPlanner(planner);
    setError(null);
    setForm({
      month: planner?.month || "",
      week: planner?.week || "",
      duration: planner?.duration || "",
      department: planner?.department || (departments[0]?.value || ""),
      module: planner?.module || "",
      mode: planner?.mode || "Theoretical",
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setCurrentPlanner(null);
  };

  const onFormChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSavePlanner = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      id: currentPlanner ? currentPlanner.id : null,
      month: form.month,
      week: form.week,
      duration: form.duration,
      department: form.department,
      module: form.module,
      mode: form.mode,
    };
    try {
      const result = currentPlanner
        ? await updateMacroPlanner(payload)
        : await addMacroPlanner(payload);

      if (!result?.success) {
        setError(result?.error || "Failed to save macroplanner.");
        return;
      }
      const refreshed = await fetchMacroPlanner();
      if (refreshed?.success) setPlanners(Array.isArray(refreshed.data) ? refreshed.data : []);
      handleCloseModal();
    } catch {
      setError("Failed to save macroplanner.");
    } finally {
      setSaving(false);
    }
  };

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
              <FilterSelect
                id="roadmap-department"
                label="Department"
                onChange={(e) => setSelectedDepartment(e.target.value)}
                value={selectedDepartment}
                aria-label="Filter by Department"
              >
                <option value="">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept.value} value={dept.value}>{dept.label}</option>
                ))}
              </FilterSelect>
              <FilterSelect id="roadmap-week" label="Week" onChange={(e) => setSelectedWeek(e.target.value)} value={selectedWeek}>
                <option value="">All Weeks</option>
                {weekOptions.map((week) => (
                  <option key={week} value={week}>
                    {week}
                  </option>
                ))}
              </FilterSelect>
            </PlannerToolbar>
            <PlannerTable label="Road Map" headers={["Duration", "Department", "Module", "Mode", "Modify"]}>
              {filteredPlanners.length > 0 ? (
                filteredPlanners.map((planner) => (
                  <tr key={planner.id}>
                    <td className={`${tdClass} ui:whitespace-nowrap`}>{planner.duration}</td>
                    <td className={tdClass}>{planner.department}</td>
                    <td className={`${tdClass} ui:font-medium`}>{planner.module}</td>
                    <td className={tdClass}><ModeBadge mode={planner.mode} /></td>
                    <td className={tdClass}>
                      <UiButton size="sm" onClick={() => handleShowModal(planner)} aria-label={`Edit ${planner.module || "road map"}`}>
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </UiButton>
                    </td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={5}>No Macroplanner found for selected filters.</EmptyRow>
              )}
            </PlannerTable>
          </>
        )}
      </Panel>

      {/* Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered className="ui-modal">
        <Modal.Header closeButton>
          <Modal.Title>{currentPlanner ? "Modify MacroPlanner" : "Add MacroPlanner"}</Modal.Title>
        </Modal.Header>

        <Form onSubmit={handleSavePlanner}>
          <Modal.Body>
            {/* Keep Month if backend expects it (not used for filtering) */}
            <Form.Group className="mb-3" controlId="formMonth">
              <Form.Label>Month (optional)</Form.Label>
              <Form.Control
                type="text"
                name="month"
                placeholder="e.g., September"
                value={form.month}
                onChange={onFormChange}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formWeek">
              <Form.Label>Week</Form.Label>
              <Form.Select name="week" value={form.week} onChange={onFormChange} required>
                <option value="" disabled>Select week</option>
                {staticWeekOptions.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formDuration">
              <Form.Label>Duration</Form.Label>
              <Form.Select name="duration" value={form.duration} onChange={onFormChange} required>
                <option value="" disabled>Select duration</option>
                {durationOptions.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formDepartment">
              <Form.Label>Department</Form.Label>
              <Form.Select name="department" value={form.department} onChange={onFormChange} required>
                <option value="" disabled>Select department</option>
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
                value={form.module}
                onChange={onFormChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-0" controlId="formMode">
              <Form.Label>Mode</Form.Label>
              <Form.Select name="mode" value={form.mode} onChange={onFormChange} required>
                {modeOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? (<><Spinner size="sm" className="me-2" /> Saving…</>) : (currentPlanner ? "Save Changes" : "Add MacroPlanner")}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default MacroPlanner;
