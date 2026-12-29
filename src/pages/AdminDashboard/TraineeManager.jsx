import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { fetchAdminTrainees, updateAdminTrainee, fetchAdminTrainers, fetchDepartments } from "../../api/adminAPIservice";
import { PageHeader, Panel, Badge, Button as UiButton, InlineError, Select, fieldClass } from "../../components/ui";
import { TableToolbar, FilterSelect, SearchField, DataTable, EmptyRow, TableLoading, tdClass } from "../../components/ui/DataTable";
import { NotifyPager } from "../../components/notify/NotifyParts";
import useDebouncedValue from "../../utils/useDebouncedValue";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");

const EMPTY_FORM = { name: "", email: "", employee_id: "", department: "", designation: "", trainer_id: "", is_active: true, new_password: "" };

// Turn DRF errors ({ field: ["msg"] } or { detail } or a string) into { field: "msg" }
const toFieldErrors = (err) => {
  if (!err) return { _: "Could not save. Please try again." };
  if (typeof err === "string") return { _: err };
  const out = {};
  Object.entries(err).forEach(([k, v]) => { out[k === "detail" || k === "error" || k === "non_field_errors" ? "_" : k] = Array.isArray(v) ? v.join(" ") : String(v); });
  return out;
};

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="ui:mb-1.5 ui:block ui:text-[13px] ui:font-medium ui:text-fg">{label}</label>
      {children}
      {error ? <p className="ui:mt-1 ui:text-[12px] ui:text-danger-text">{error}</p>
        : hint ? <p className="ui:mt-1 ui:text-[12px] ui:text-muted">{hint}</p> : null}
    </div>
  );
}

export default function TraineeManager() {
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [trainer, setTrainer] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());

  const [departments, setDepartments] = useState([]);
  const [trainers, setTrainers] = useState([]);

  const [editing, setEditing] = useState(null); // trainee row being edited
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  // Filter options
  useEffect(() => {
    (async () => {
      const [dRes, tRes] = await Promise.all([fetchDepartments(), fetchAdminTrainers()]);
      if (dRes.success) setDepartments(dRes.data || []);
      if (tRes.success) setTrainers(tRes.data || []);
    })();
  }, []);

  // Table data: paginated + filtered on the server
  useEffect(() => {
    let stale = false;
    (async () => {
      setLoading(true);
      const res = await fetchAdminTrainees({
        page,
        search: debouncedSearch || undefined,
        department: department || undefined,
        trainer: trainer || undefined,
        status: statusFilter || undefined,
      });
      if (stale) return;
      if (res.success) {
        setRows(res.data.results || []);
        setCount(res.data.count || 0);
        setHasNext(Boolean(res.data.next));
        setError(null);
      } else {
        setError("Failed to load trainees. Please try again.");
      }
      setLoading(false);
    })();
    return () => { stale = true; };
  }, [page, debouncedSearch, department, trainer, statusFilter, reloadKey]);

  // Any filter change goes back to page 1
  useEffect(() => { setPage(1); }, [debouncedSearch, department, trainer, statusFilter]);

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      name: t.name || "",
      email: t.email || "",
      employee_id: t.employee_id || "",
      department: t.department || "",
      designation: t.designation || "",
      trainer_id: t.trainer_id ?? "",
      is_active: t.is_active,
      new_password: "",
    });
    setFormErrors({});
  };
  const closeEdit = () => { if (!saving) setEditing(null); };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});
    const payload = { ...form, trainer_id: form.trainer_id === "" ? null : Number(form.trainer_id) };
    if (!payload.new_password) delete payload.new_password;
    const res = await updateAdminTrainee(editing.id, payload);
    setSaving(false);
    if (res.success) {
      setEditing(null);
      setSavedMsg(`Saved changes for ${res.data.name || res.data.username}.`);
      setTimeout(() => setSavedMsg(""), 4000);
      setReloadKey((k) => k + 1);
    } else {
      setFormErrors(toFieldErrors(res.error));
    }
  };

  const filtered = Boolean(debouncedSearch || department || trainer || statusFilter);

  return (
    <div className="ui-scope">
      <PageHeader title="Trainees" description="Every trainee in the LMS. Filter the list, then edit any trainee's details, trainer, status or password." />

      {savedMsg && <p role="status" className="ui:mb-3 ui:rounded-control ui:bg-success-soft ui:px-4 ui:py-2.5 ui:text-[13.5px] ui:text-success-text">{savedMsg}</p>}

      <Panel>
        <TableToolbar count={count}>
          <SearchField id="trainee-search" label="Search" placeholder="Name, username, email, employee ID" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect id="trainee-department" label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d.value ?? d} value={d.value ?? d}>{d.label ?? d}</option>)}
          </FilterSelect>
          <FilterSelect id="trainee-trainer" label="Trainer" value={trainer} onChange={(e) => setTrainer(e.target.value)}>
            <option value="">All trainers</option>
            <option value="none">No trainer assigned</option>
            {trainers.map((t) => <option key={t.user_id} value={t.user_id}>{t.name || t.username}</option>)}
          </FilterSelect>
          <FilterSelect id="trainee-status" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FilterSelect>
        </TableToolbar>

        {error ? (
          <div className="ui:p-4"><InlineError>{error}</InlineError></div>
        ) : loading && rows.length === 0 ? (
          <TableLoading />
        ) : (
          <DataTable label="Trainees" minWidth={980} headers={["Username", "Name", "Employee ID", "Department", "Designation", "Trainer", "Status", ""]}>
            {rows.length === 0 ? (
              <EmptyRow colSpan={8}>{filtered ? "No trainees match these filters." : "No trainees yet."}</EmptyRow>
            ) : rows.map((t) => (
              <tr key={t.id}>
                <td className={`${tdMid} ui:text-muted`}>{t.username}</td>
                <td className={`${tdMid} ui:font-medium`}>{t.name || "—"}</td>
                <td className={`${tdMid} ui-num`}>{t.employee_id || "—"}</td>
                <td className={tdMid}>{t.department || "—"}</td>
                <td className={tdMid}>{t.designation || "—"}</td>
                <td className={tdMid}>{t.trainer_name || <span className="ui:text-muted">Not assigned</span>}</td>
                <td className={tdMid}>{t.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Inactive</Badge>}</td>
                <td className={`${tdMid} ui:text-right`}>
                  <UiButton size="sm" onClick={() => openEdit(t)} aria-label={`Edit ${t.name || t.username}`}>Edit</UiButton>
                </td>
              </tr>
            ))}
          </DataTable>
        )}
        {count > 0 && !error && (
          <NotifyPager
            shown={rows.length}
            count={count}
            page={page}
            canPrev={page > 1}
            canNext={hasNext}
            onPrev={() => setPage((p) => p - 1)}
            onNext={() => setPage((p) => p + 1)}
          />
        )}
      </Panel>

      <Modal show={Boolean(editing)} onHide={closeEdit} size="lg" centered className="ui-modal">
        <form onSubmit={save} noValidate>
          <Modal.Header closeButton>
            <Modal.Title>Edit trainee · {editing?.username}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="ui-scope ui:flex ui:flex-col ui:gap-4">
              {formErrors._ && <InlineError>{formErrors._}</InlineError>}
              <div className="ui:grid ui:gap-4 ui:sm:grid-cols-2">
                <Field id="te-name" label="Full name" error={formErrors.name}>
                  <input id="te-name" className={fieldClass} value={form.name} onChange={set("name")} />
                </Field>
                <Field id="te-email" label="Email" error={formErrors.email}>
                  <input id="te-email" type="email" className={fieldClass} value={form.email} onChange={set("email")} />
                </Field>
                <Field id="te-empid" label="Employee ID" error={formErrors.employee_id}>
                  <input id="te-empid" className={fieldClass} value={form.employee_id} onChange={set("employee_id")} />
                </Field>
                <Field id="te-desig" label="Designation" error={formErrors.designation}>
                  <input id="te-desig" className={fieldClass} value={form.designation} onChange={set("designation")} />
                </Field>
                <div>
                  <Select id="te-dept" label="Department" value={form.department} onChange={set("department")}>
                    {!departments.some((d) => (d.value ?? d) === form.department) && <option value={form.department}>{form.department || "Select a department"}</option>}
                    {departments.map((d) => <option key={d.value ?? d} value={d.value ?? d}>{d.label ?? d}</option>)}
                  </Select>
                  {formErrors.department && <p className="ui:mt-1 ui:text-[12px] ui:text-danger-text">{formErrors.department}</p>}
                </div>
                <div>
                  <Select id="te-trainer" label="Trainer" value={form.trainer_id} onChange={set("trainer_id")}>
                    <option value="">No trainer</option>
                    {trainers.map((t) => <option key={t.user_id} value={t.user_id}>{t.name || t.username}</option>)}
                  </Select>
                  {formErrors.trainer_id && <p className="ui:mt-1 ui:text-[12px] ui:text-danger-text">{formErrors.trainer_id}</p>}
                </div>
                <Field id="te-pass" label="New password" error={formErrors.new_password} hint="Leave blank to keep the current password.">
                  <input id="te-pass" type="password" autoComplete="new-password" className={fieldClass} value={form.new_password} onChange={set("new_password")} />
                </Field>
                <div className="ui:flex ui:items-end ui:pb-2">
                  <label className="ui:flex ui:items-center ui:gap-2 ui:text-[13.5px] ui:text-fg">
                    <input type="checkbox" checked={form.is_active} onChange={set("is_active")} />
                    Account active (can sign in)
                  </label>
                </div>
              </div>
              {formErrors.is_active && <InlineError>{formErrors.is_active}</InlineError>}
            </div>
          </Modal.Body>
          <Modal.Footer>
            <UiButton onClick={closeEdit} disabled={saving}>Cancel</UiButton>
            <UiButton type="submit" variant="primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</UiButton>
          </Modal.Footer>
        </form>
      </Modal>
    </div>
  );
}
