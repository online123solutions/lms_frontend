// src/components/Trainee/TraineeTasks.jsx
import React, { useEffect, useRef, useState } from "react";
import { Modal, Button, Form, Alert } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import {
  listTraineeTasks,
  submitTraineeTask,
  mediaUrl,
  listMyAssignments,
  startAssignment
} from "../../api/traineeAPIservice";
import "../../utils/css/Trainer CSS/trainernotification.css"; // reuse grid/card styles
import { FileCheck2, FileText, Paperclip, Play, Upload } from "lucide-react";
import { PageHeader, Panel, Badge, Button as UiButton, InlineError } from "../../components/ui";
import { SearchField, FilterSelect } from "../../components/ui/DataTable";
import { NotifyGrid, NotifyCard, NotifyLoading, NotifyEmpty } from "../../components/notify/NotifyParts";

const timeAgo = (iso) => {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleString();
};

const initialForm = { department: "", text: "", file: null };

export default function TraineeTasks() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [next, setNext] = useState(null);
  const [prev, setPrev] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState(""); // "", "submitted", "reviewed"
  const [deptFilter, setDeptFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [show, setShow] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitMsg, setSubmitMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const debRef = useRef(null);

  const load = async ({ pageArg = page, pageSize = 20 } = {}) => {
    setLoading(true);
    setErr("");
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (deptFilter.trim()) params.department = deptFilter.trim();
      // No pagination params since backend has it disabled
      const { success, data, error } = await listTraineeTasks(params);
      if (!success) throw error;
      
      // Adjust for non-paginated response (direct array)
      let results = [];
      let totalCount = 0;
      if (Array.isArray(data)) {
        results = data;
        totalCount = data.length;
      } else if (data && Array.isArray(data.results)) {
        // Fallback for if pagination is re-enabled later
        results = data.results;
        totalCount = data.count || results.length;
      } else {
        results = [];
        totalCount = 0;
      }
      setItems(results);
      setCount(totalCount);
      setNext(null); // No pagination
      setPrev(null);
      setPage(1); // Always page 1 since no pagination
    } catch (e) {
      setErr(
        e?.detail || e?.error || "Failed to load your submissions."
      );
    } finally {
      setLoading(false);
    }
  };

  const [assignments, setAssignments] = useState([]);
  const [aload, setALoad] = useState(false);
  const [aerr, setAErr] = useState("");
  const loadAssignments = async () => {
    setALoad(true); setAErr("");
    const { success, data, error } = await listMyAssignments({});
    if (success) setAssignments(Array.isArray(data) ? data : (data?.results || []));
    else setAErr(error);
    setALoad(false);
  };
  useEffect(() => { loadAssignments(); }, []);


  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (debRef.current) clearTimeout(debRef.current);
    debRef.current = setTimeout(() => load(), 350);
    return () => clearTimeout(debRef.current);
  }, [statusFilter, deptFilter]); // eslint-disable-line

  const onChange = (e) => {
    const { name, value, files } = e.target;
    setForm((s) => ({ ...s, [name]: files ? files[0] : value }));
  };

  const close = () => {
    setShow(false);
    setForm(initialForm);
    setSubmitMsg(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitMsg(null);
    if (!form.text.trim() && !form.file) {
      setSubmitMsg({ type: "danger", text: "Provide either text or a file." });
      return;
    }
    setSubmitting(true);
    try {
      // Create FormData for multipart upload
      const formData = new FormData();
      if (form.department.trim()) formData.append("department", form.department.trim());
      if (form.text.trim()) formData.append("text", form.text.trim());
      if (form.file) formData.append("file", form.file);
      
      const { success, data, error } = await submitTraineeTask(formData);
      if (success) {
        setSubmitMsg({ type: "success", text: "Submitted successfully." });
        setForm(initialForm);
        await load();
        setShow(false);
      } else {
        const msg =
          typeof error === "string"
            ? error
            : error?.non_field_errors?.join(", ") ||
              Object.entries(error || {})
                .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
                .join(" • ") ||
              "Failed to submit.";
        setSubmitMsg({ type: "danger", text: msg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fileLink =
    "ui:inline-flex ui:items-center ui:gap-1.5 ui:text-[13px] ui:font-medium ui:text-primary-text ui:no-underline ui:hover:underline";

  return (
    <div className="ui-scope">
      <PageHeader
        title="Tasks"
        description="Your task submissions and the tasks your trainer has assigned."
        actions={
          <UiButton variant="primary" onClick={() => setShow(true)}>
            <Upload size={15} aria-hidden="true" /> New Submission
          </UiButton>
        }
      />

      <Panel title="My Submissions" bodyClassName="ui:p-4">
        <div className="ui:mb-4 ui:flex ui:flex-wrap ui:items-end ui:gap-3">
          <FilterSelect id="tt-status" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="reviewed">Reviewed</option>
          </FilterSelect>
          <SearchField
            id="tt-dept"
            label="Department"
            placeholder="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          />
        </div>

        {err && <div className="ui:mb-3 ui:rounded-control ui:border ui:border-line"><InlineError>{String(err)}</InlineError></div>}

        {loading ? (
          <NotifyLoading />
        ) : items.length === 0 ? (
          <NotifyEmpty>No submissions yet.</NotifyEmpty>
        ) : (
          <>
            <NotifyGrid>
              {items.map((s) => (
                <NotifyCard
                  key={s.id}
                  subject={s.department || "No department"}
                  when={timeAgo(s.submitted_at)}
                  message={s.text}
                  meta={
                    <>
                      <Badge tone={s.status === "reviewed" ? "success" : "warning"}>
                        {s.status === "reviewed" ? "Reviewed" : "Submitted"}
                      </Badge>
                      {s.marks !== null && s.marks !== undefined && (
                        <Badge tone="primary">Marks: {s.marks}</Badge>
                      )}
                    </>
                  }
                >
                  {(s.file || s.review_file) && (
                    <div className="ui:mt-2.5 ui:flex ui:flex-col ui:gap-1">
                      {s.file && (
                        <a href={mediaUrl(s.file)} target="_blank" rel="noreferrer" className={fileLink}>
                          <FileText size={13} aria-hidden="true" /> View submitted file
                        </a>
                      )}
                      {s.review_file && (
                        <a href={mediaUrl(s.review_file)} target="_blank" rel="noreferrer" className={fileLink}>
                          <FileCheck2 size={13} aria-hidden="true" /> View review file
                        </a>
                      )}
                    </div>
                  )}
                  {s.feedback && (
                    <p className="ui:mt-2.5 ui:rounded-control ui:bg-subtle ui:px-3 ui:py-2 ui:text-[13px] ui:text-fg">
                      <b>Feedback:</b> {s.feedback}
                    </p>
                  )}
                </NotifyCard>
              ))}
            </NotifyGrid>

            {/* Simplified pager since no pagination */}
            <p className="ui:mt-4 ui:text-[12.5px] ui:text-muted">
              Showing {items.length} of {count}
            </p>
          </>
        )}
      </Panel>

      <Panel title="Tasks Assigned to You" className="ui:mt-4" bodyClassName="ui:p-4">
        {aerr && <div className="ui:mb-3 ui:rounded-control ui:border ui:border-line"><InlineError>{String(aerr)}</InlineError></div>}
        {aload ? (
          <NotifyLoading />
        ) : assignments.length === 0 ? (
          <NotifyEmpty>No tasks assigned.</NotifyEmpty>
        ) : (
          <NotifyGrid>
            {assignments.map((a) => (
              <NotifyCard
                key={a.id}
                subject={a.title}
                when={a.due_at ? timeAgo(a.due_at) : "No due date"}
                message={a.instructions}
                meta={
                  <>
                    <Badge tone={a.status === "assigned" ? "warning" : "primary"}>{a.status}</Badge>
                    {a.priority && <Badge>{a.priority}</Badge>}
                    {a.max_marks != null && <Badge>Max: {a.max_marks}</Badge>}
                  </>
                }
              >
                {a.status === "assigned" && (
                  <div className="ui:mt-3">
                    <UiButton
                      size="sm"
                      onClick={async () => {
                        const { success } = await startAssignment(a.id);
                        if (success) loadAssignments();
                      }}
                    >
                      <Play size={13} aria-hidden="true" /> Mark Started
                    </UiButton>
                  </div>
                )}
                {/* Suggestion: after trainee submits, you can show an "Attach Last Submission" button */}
                {a.attachment && (
                  <div className="ui:mt-2.5">
                    <a href={mediaUrl(a.attachment)} target="_blank" rel="noreferrer" className={fileLink}>
                      <Paperclip size={13} aria-hidden="true" /> View attachment
                    </a>
                  </div>
                )}
              </NotifyCard>
            ))}
          </NotifyGrid>
        )}
      </Panel>

      <Modal show={show} onHide={close} size="lg" centered className="ui-modal">
        <Modal.Header closeButton>
          <Modal.Title>Submit Task</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {submitMsg && <Alert variant={submitMsg.type}>{submitMsg.text}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Department (optional)</Form.Label>
              <Form.Control
                type="text"
                name="department"
                value={form.department}
                onChange={onChange}
                placeholder="e.g., Robotics"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Text (optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="text"
                value={form.text}
                onChange={onChange}
                placeholder="Describe your submission…"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>File (any type)</Form.Label>
              <Form.Control type="file" name="file" onChange={onChange} />
              <Form.Text muted>
                PDF, Word, images, Excel, etc. are supported.
              </Form.Text>
            </Form.Group>

            <div className="d-flex justify-content-end">
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" variant="success" className="ms-2" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </div>
  );
}