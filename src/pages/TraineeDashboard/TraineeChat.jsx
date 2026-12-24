import { useEffect, useMemo, useRef, useState } from "react";
import {
  getQueries,
  createQuery,
  respondToQuery,
  submitFeedback,
  fetchFeedbackForm,
  listConcerns,
  createConcern,
  addConcernComment,
  mediaUrl,
} from "../../api/traineeAPIservice";
import "../../utils/css/Trainee CSS/chat.css";
import "../../index.css";
import { ArrowLeft, FileText, Image as ImageIcon, Inbox, MessageSquarePlus, MessagesSquare, Paperclip, Plus, Send, ShieldAlert, Star, X } from "lucide-react";
import { PageHeader, Panel, Badge, Button as UiButton, Skeleton, fieldClass } from "../../components/ui";
import { SearchField } from "../../components/ui/DataTable";
import { SectionHub, ChatFrame, ListScroll, QueryListItem, PaneMessage, ThreadHeader, MessageArea, Bubble, Composer, Field, Notice, textareaClass } from "../../components/chat/ChatParts";

const concernTone = (status) => {
  const s = (status || "").toLowerCase();
  if (s === "resolved" || s === "closed") return "success";
  if (s === "in_progress" || s === "in progress") return "warning";
  return "primary";
};
const priorityTone = (p) => ({ high: "danger", medium: "warning" })[(p || "").toLowerCase()] || "neutral";

const DEPARTMENTS = [
  "IT",
  "Development",
  "HR",
  "Operations",
  "Sales",
  "Marketing",
  "Finance",
  "Support",
];
const CATEGORIES = ["general", "training", "assessment", "technical"];

export default function TraineeChat() {
  const [queries, setQueries] = useState([]);
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [newCategory, setNewCategory] = useState("general");
  const [newQueryText, setNewQueryText] = useState("");
  const [queryFiles, setQueryFiles] = useState([]);
  const [replyText, setReplyText] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState(null); // "raise" | "feedback" | "concern"
  const [feedback, setFeedback] = useState({
    trainer_id: "",
    communication: 0,
    subjectKnowledge: 0,
    mentorship: 0,
    customFeedback: "",
  });
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [trainers, setTrainers] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const currentUsername = (localStorage.getItem("username") || "").trim();
  const listEndRef = useRef(null);

  // --- Concern Section State ---
  const [concerns, setConcerns] = useState([]);
  const [selectedConcern, setSelectedConcern] = useState(null);
  const [newConcern, setNewConcern] = useState({
    title: "",
    description: "",
    category: "",
    priority: "medium",
    attachment: null,
  });
  const [cloading, setCLoading] = useState(false);
  const [commentText, setCommentText] = useState("");

  const messageCount = useMemo(
    () => (selectedQuery?.responses?.length || 0) + (selectedQuery ? 1 : 0),
    [selectedQuery]
  );

  // --------------- Fetch Queries ---------------
  const fetchQueries = async () => {
    setIsLoading(true);
    try {
      const data = await getQueries();
      setQueries(data || []);
      setError(null);
      if (selectedQuery && data?.length) {
        const updated = data.find((q) => q.id === selectedQuery.id);
        if (updated) setSelectedQuery(updated);
      }
    } catch (err) {
      console.error("Failed to fetch queries:", err);
      setError("Failed to load queries. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeSection === "raise") fetchQueries();
    const interval =
      activeSection === "raise" ? setInterval(fetchQueries, 10000) : null;
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeSection]);

  // scroll to latest messages
  useEffect(() => {
    if (listEndRef.current)
      listEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [selectedQuery, messageCount]);

  // exit key listener
  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === "Escape" && activeSection === "raise") {
        setActiveSection(null);
        setSelectedQuery(null);
        setFilter("");
        setError(null);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [activeSection]);

  const whoForResponse = (resp, query) => {
    const type =
      resp.sender_type ||
      ((resp.responder_username || "").toLowerCase() ===
      (query.raised_by || "").toLowerCase()
        ? "trainee"
        : "trainer");
    if (type === "trainee")
      return query.raised_by === currentUsername ? "You" : "Trainee";
    return "Trainer";
  };

  const handleNewQuery = async () => {
    const text = newQueryText.trim();
    if (!text) return;
    try {
      const fd = new FormData();
      fd.append("question", text);
      if (newCategory) fd.append("category", newCategory);
      queryFiles.forEach(f => fd.append("attachments", f));
      const created = await createQuery(fd);
      setNewQueryText("");
      setQueryFiles([]);
      if (created && created.id)
        setSelectedQuery({ responses: [], ...created });
      await fetchQueries();
    } catch (err) {
      console.error("Failed to create query:", err);
      setError("Failed to create query. Please try again.");
    }
  };

  const handleReply = async () => {
    const text = replyText.trim();
    if (!selectedQuery || !text) return;
    try {
      const fd = new FormData();
      fd.append("response", text);
      await respondToQuery(selectedQuery.id, fd);
      setReplyText("");
      setError(null);
      await fetchQueries();
    } catch (err) {
      console.error("Failed to send reply:", err);
      setError("Failed to send reply. Please try again.");
    }
  };

  const onReplyKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleReply();
    }
  };

  const timeAgo = (iso) => {
    if (!iso) return "";
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  };

  const filtered = useMemo(() => {
    if (!filter.trim()) return queries;
    return queries.filter((q) =>
      (q.question || "").toLowerCase().includes(filter.trim().toLowerCase())
    );
  }, [queries, filter]);

  const handleFeedbackChange = (param, value) => {
    setFeedback((prev) => ({ ...prev, [param]: value }));
  };

  // Fetch trainers when feedback section opens
  useEffect(() => {
    const loadFeedbackForm = async () => {
      if (activeSection === "feedback") {
        setFeedbackLoading(true);
        setError(null); // Clear previous errors
        try {
          const response = await fetchFeedbackForm();
          
          if (response.success && response.data) {
            // The backend now returns trainers in a 'trainers' field
            const trainersList = response.data.trainers && Array.isArray(response.data.trainers) 
              ? response.data.trainers 
              : [];
            
            if (trainersList.length > 0) {
              setTrainers(trainersList);
              setError(null); // Clear any previous errors
            } else {
              setTrainers([]);
              setError("No trainers available.");
            }
          } else {
            const errorMsg = 
              response.error?.detail || 
              response.error?.message || 
              (typeof response.error === 'string' ? response.error : "Failed to load trainers. Please try again.");
            console.error("Error loading trainers:", errorMsg, response.error);
            setError(errorMsg);
            setTrainers([]);
          }
        } catch (err) {
          console.error("Failed to load feedback form:", err);
          const errorMsg = err.response?.data?.detail || err.message || "Failed to load feedback form. Please try again.";
          setError(errorMsg);
          setTrainers([]);
        } finally {
          setFeedbackLoading(false);
        }
      } else {
        // Reset trainers when leaving feedback section
        setTrainers([]);
      }
    };
    loadFeedbackForm();
  }, [activeSection]);

  const handleSubmitFeedback = async () => {
    if (!feedback.trainer_id) {
      setError("Please select a trainer.");
      return;
    }
    try {
      const response = await submitFeedback({
        trainer_id: feedback.trainer_id,
        communication: feedback.communication,
        subjectKnowledge: feedback.subjectKnowledge,
        mentorship: feedback.mentorship,
        custom_feedback: feedback.customFeedback,
      });

      if (response.success) {
        setSubmitSuccess(true);
        setFeedback({
          trainer_id: "",
          communication: 0,
          subjectKnowledge: 0,
          mentorship: 0,
          customFeedback: "",
        });
        setTimeout(() => setSubmitSuccess(false), 3000);
      } else {
        setError("Failed to submit feedback. Please try again.");
      }
    } catch (err) {
      console.error("Feedback submission error:", err);
      setError("Failed to submit feedback. Please try again.");
    }
  };

  // ---------- Concern handlers ----------
  const loadConcerns = async () => {
    setCLoading(true);
    const { success, data } = await listConcerns();
    if (success) setConcerns(data);
    setCLoading(false);
  };

  useEffect(() => {
    if (activeSection === "concern") loadConcerns();
  }, [activeSection]);

  const handleCreateConcern = async () => {
    if (!newConcern.title.trim() || !newConcern.description.trim()) {
      alert("Please fill title and description.");
      return;
    }
    const fd = new FormData();
    fd.append("title", newConcern.title);
    fd.append("description", newConcern.description);
    if (newConcern.category) fd.append("category", newConcern.category);
    if (newConcern.priority) fd.append("priority", newConcern.priority);
    if (newConcern.attachment) fd.append("attachment", newConcern.attachment);
    const { success } = await createConcern(fd);
    if (success) {
      setNewConcern({
        title: "",
        description: "",
        category: "",
        priority: "medium",
        attachment: null,
      });
      await loadConcerns();
    } else alert("Failed to submit concern.");
  };

  const handleAddComment = async (id) => {
    if (!commentText.trim()) return;
    const fd = new FormData();
    fd.append("message", commentText);
    const { success } = await addConcernComment(id, fd);
    if (success) {
      setCommentText("");
      await loadConcerns();
      const updated = await listConcerns();
      const selected = updated.data.find((x) => x.id === id);
      setSelectedConcern(selected);
    }
  };

  // ------------------- RENDER -------------------
  const backToOptions = () => setActiveSection(null);
  const attachChip =
    "ui:inline-flex ui:max-w-full ui:items-center ui:gap-1.5 ui:rounded-full ui:border ui:border-line ui:bg-surface ui:px-2.5 ui:py-1 ui:text-[12px] ui:font-medium ui:text-primary-text ui:no-underline";

  return (
    <div className="ui-scope">
      {/* Top Bar */}
      <PageHeader
        title="Trainee Queries & Feedback"
        description={activeSection === null ? "Select an Option" : undefined}
        actions={
          activeSection !== null && (
            <UiButton onClick={backToOptions}>
              <ArrowLeft size={15} aria-hidden="true" /> Back to Options
            </UiButton>
          )
        }
      />
      {error && <Notice>{error}</Notice>}
      {submitSuccess && <Notice tone="success">Feedback submitted successfully!</Notice>}

      {/* --- OPTIONS MENU --- */}
      {activeSection === null ? (
        <SectionHub
          onSelect={setActiveSection}
          options={[
            { key: "feedback", label: "Feedback", description: "Rate your trainer.", icon: Star },
            { key: "raise", label: "Raise Queries", description: "Ask your trainer a question.", icon: MessagesSquare },
            { key: "concern", label: "Concerns", description: "Raise or track a concern.", icon: ShieldAlert },
          ]}
        />
      ) : activeSection === "raise" ? (
        // --- QUERIES SECTION ---
        <ChatFrame
          list={
            <>
              <div className="ui:flex ui:items-end ui:gap-2 ui:border-b ui:border-line ui:p-3">
                <SearchField
                  id="tc-search"
                  label="Search queries"
                  className="ui:sm:w-full"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Search queries..."
                />
                <UiButton variant="primary" className="ui:h-9 ui:shrink-0" onClick={() => setSelectedQuery(null)} aria-label="New query">
                  <Plus size={15} aria-hidden="true" /> New
                </UiButton>
              </div>
              <ListScroll>
                {isLoading ? (
                  <div className="ui:flex ui:flex-col ui:gap-2 ui:p-3" role="status" aria-label="Loading queries...">
                    <Skeleton className="ui:h-16" />
                    <Skeleton className="ui:h-16" />
                    <Skeleton className="ui:h-16" />
                  </div>
                ) : filtered.length === 0 ? (
                  <PaneMessage icon={MessageSquarePlus} title="No queries found">
                    <UiButton size="sm" onClick={() => setSelectedQuery(null)}>
                      Create one
                    </UiButton>
                  </PaneMessage>
                ) : (
                  <ul aria-label="Your queries">
                    {filtered.map((q) => (
                      <QueryListItem
                        key={q.id}
                        active={selectedQuery?.id === q.id}
                        onClick={() => setSelectedQuery(q)}
                        title={`Query #${q.id}`}
                        sub={q.question || "No question"}
                        metaLeft={q.category || "general"}
                        metaRight={timeAgo(q.created_at)}
                      />
                    ))}
                  </ul>
                )}
              </ListScroll>
            </>
          }
        >
          {/* Chat/New Query */}
          {!selectedQuery ? (
            <div className="ui:flex ui:flex-1 ui:flex-col ui:gap-4 ui:overflow-y-auto ui:p-5">
              <h3 className="ui:text-[15px] ui:font-semibold ui:text-fg">New query</h3>
              <Field id="tc-category" label="Category" className="ui:max-w-xs">
                <select id="tc-category" className={fieldClass} value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c[0].toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="tc-query" label="Write your query">
                <textarea
                  id="tc-query"
                  className={textareaClass}
                  value={newQueryText}
                  onChange={(e) => setNewQueryText(e.target.value)}
                  placeholder="Type your question for the trainer…"
                />
              </Field>

              {/* Attachments */}
              <div>
                <label htmlFor="tc-files" className="ui:mb-1.5 ui:flex ui:items-center ui:gap-1.5 ui:text-[13px] ui:font-medium ui:text-fg">
                  <Paperclip size={14} aria-hidden="true" /> Attach Files{" "}
                  <span className="ui:text-[12px] ui:font-normal ui:text-muted">(PDF or images, multiple allowed)</span>
                </label>
                <input
                  id="tc-files"
                  type="file"
                  accept=".pdf,image/*"
                  multiple
                  onChange={(e) => setQueryFiles(Array.from(e.target.files))}
                  className="ui:block ui:w-full ui:text-[13px] ui:text-muted ui:file:mr-3 ui:file:h-9 ui:file:cursor-pointer ui:file:rounded-control ui:file:border ui:file:border-line-strong ui:file:bg-surface ui:file:px-3 ui:file:text-[13px] ui:file:font-medium ui:file:text-fg"
                />
                {queryFiles.length > 0 && (
                  <ul className="ui:mt-2 ui:flex ui:flex-wrap ui:gap-1.5" aria-label="Selected files">
                    {queryFiles.map((f, i) => (
                      <li key={i} className={attachChip}>
                        {f.type.startsWith("image/") ? <ImageIcon size={13} aria-hidden="true" /> : <FileText size={13} aria-hidden="true" />}
                        <span className="ui:truncate">{f.name}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${f.name}`}
                          onClick={() => setQueryFiles((prev) => prev.filter((_, idx) => idx !== i))}
                          className="ui:-mr-1 ui:grid ui:size-5 ui:place-items-center ui:rounded-full ui:text-muted ui:hover:bg-hover ui:hover:text-fg"
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="ui:flex ui:gap-2">
                <UiButton variant="primary" onClick={handleNewQuery}>
                  <Send size={15} aria-hidden="true" /> Send
                </UiButton>
                <UiButton variant="ghost" onClick={() => setActiveSection(null)}>
                  Back
                </UiButton>
              </div>
            </div>
          ) : (
            <>
              <ThreadHeader
                title={selectedQuery.question?.slice(0, 120) || `Query #${selectedQuery.id}`}
                onBack={() => setSelectedQuery(null)}
              />

              <MessageArea>
                <Bubble
                  meta={`${selectedQuery.raised_by === currentUsername ? "You" : selectedQuery.raised_by} · ${timeAgo(selectedQuery.created_at)}`}
                >
                  {selectedQuery.question}
                  {selectedQuery.attachments?.length > 0 && (
                    <div className="ui:mt-2 ui:flex ui:flex-wrap ui:gap-1.5">
                      {selectedQuery.attachments.map((path, i) => {
                        const url = mediaUrl(path);
                        const isImg = /\.(png|jpg|jpeg|gif|webp)$/i.test(path);
                        return isImg ? (
                          <a key={i} href={url} target="_blank" rel="noreferrer">
                            <img
                              src={url}
                              alt={`attachment-${i + 1}`}
                              className="ui:max-h-[90px] ui:max-w-[120px] ui:rounded-control ui:border ui:border-line"
                            />
                          </a>
                        ) : (
                          <a key={i} href={url} target="_blank" rel="noreferrer" className={attachChip}>
                            <FileText size={13} aria-hidden="true" /> <span className="ui:truncate">{path.split("/").pop()}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </Bubble>

                {selectedQuery.responses?.map((r, idx) => {
                  const who = whoForResponse(r, selectedQuery);
                  const side = who === "Trainer" ? "right" : "left";
                  const name = who === "You" ? currentUsername : who;
                  return (
                    <Bubble key={r.id || idx} mine={side === "right"} meta={`${name} · ${timeAgo(r.responded_at)}`}>
                      {r.response}
                    </Bubble>
                  );
                })}
                <div ref={listEndRef} />
              </MessageArea>

              <Composer
                id="tc-reply"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={onReplyKeyDown}
                onSend={handleReply}
                placeholder="Type your reply and press Enter…"
              />
            </>
          )}
        </ChatFrame>
      ) : activeSection === "feedback" ? (
        // --- FEEDBACK SECTION ---
        <Panel title="Provide Feedback for Trainer" className="ui:max-w-2xl">
          {feedbackLoading ? (
            <div className="ui:flex ui:flex-col ui:gap-3 ui:p-5" role="status" aria-label="Loading trainers...">
              <Skeleton className="ui:h-10" />
              <Skeleton className="ui:h-10" />
              <Skeleton className="ui:h-24" />
            </div>
          ) : (
            <div className="ui:flex ui:flex-col ui:gap-4 ui:p-5">
              <Field
                id="fb-trainer"
                label="Select Trainer *"
                hint={trainers.length === 0 && !feedbackLoading ? "No trainers available" : undefined}
              >
                <select
                  id="fb-trainer"
                  className={fieldClass}
                  value={feedback.trainer_id}
                  onChange={(e) => handleFeedbackChange("trainer_id", e.target.value)}
                  required
                  disabled={trainers.length === 0}
                >
                  <option value="">-- Select a trainer --</option>
                  {trainers.map((trainer) => {
                    const trainerId = trainer.id;
                    const trainerName = trainer.name || trainer.username || `Trainer #${trainerId}`;
                    return (
                      <option key={trainerId} value={trainerId}>
                        {trainerName}
                      </option>
                    );
                  })}
                </select>
              </Field>
              <div className="ui:grid ui:gap-4 ui:sm:grid-cols-3">
                {[
                  ["communication", "Communication (1-5)"],
                  ["subjectKnowledge", "Subject Knowledge (1-5)"],
                  ["mentorship", "Mentorship (1-5)"],
                ].map(([key, label]) => (
                  <Field key={key} id={`fb-${key}`} label={label}>
                    <input
                      id={`fb-${key}`}
                      type="number"
                      min="1"
                      max="5"
                      className={fieldClass}
                      value={feedback[key]}
                      onChange={(e) => handleFeedbackChange(key, e.target.value)}
                    />
                  </Field>
                ))}
              </div>
              <Field id="fb-custom" label="Custom Feedback">
                <textarea
                  id="fb-custom"
                  rows={3}
                  className={textareaClass}
                  value={feedback.customFeedback}
                  onChange={(e) => handleFeedbackChange("customFeedback", e.target.value)}
                  placeholder="Any suggestions?"
                />
              </Field>
              <div className="ui:flex ui:gap-2">
                <UiButton variant="primary" onClick={handleSubmitFeedback} disabled={!feedback.trainer_id}>
                  Submit
                </UiButton>
                <UiButton variant="ghost" onClick={() => setActiveSection(null)}>
                  Back
                </UiButton>
              </div>
            </div>
          )}
        </Panel>
      ) : (
        // --- CONCERN SECTION ---
        <div className="ui:grid ui:items-start ui:gap-4 ui:xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Panel title="Raise or Track a Concern">
            {/* New Concern Form */}
            <div className="ui:flex ui:flex-col ui:gap-4 ui:p-5">
              <div className="ui:grid ui:gap-4 ui:sm:grid-cols-3">
                <Field id="cc-title" label="Title" className="ui:sm:col-span-3">
                  <input
                    id="cc-title"
                    type="text"
                    className={fieldClass}
                    value={newConcern.title}
                    placeholder="Enter concern title"
                    onChange={(e) => setNewConcern((p) => ({ ...p, title: e.target.value }))}
                  />
                </Field>
                <Field id="cc-category" label="Category" className="ui:sm:col-span-2">
                  <select
                    id="cc-category"
                    className={fieldClass}
                    value={newConcern.category}
                    onChange={(e) => setNewConcern((p) => ({ ...p, category: e.target.value }))}
                  >
                    <option value="">Select category</option>
                    <option value="HR">HR</option>
                    <option value="Technical">Technical</option>
                    <option value="Training">Training</option>
                    <option value="General">General</option>
                  </select>
                </Field>
                <Field id="cc-priority" label="Priority">
                  <select
                    id="cc-priority"
                    className={fieldClass}
                    value={newConcern.priority}
                    onChange={(e) => setNewConcern((p) => ({ ...p, priority: e.target.value }))}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </Field>
              </div>

              <Field id="cc-desc" label="Write your concern">
                <textarea
                  id="cc-desc"
                  rows={3}
                  className={textareaClass}
                  placeholder="Describe your concern"
                  value={newConcern.description}
                  onChange={(e) => setNewConcern((p) => ({ ...p, description: e.target.value }))}
                />
              </Field>

              <div>
                <UiButton variant="primary" onClick={handleCreateConcern}>
                  Submit Concern
                </UiButton>
              </div>
            </div>
          </Panel>

          <Panel title="Your Raised Concerns">
            {/* Concern List */}
            {cloading ? (
              <div className="ui:flex ui:flex-col ui:gap-2 ui:p-4" role="status" aria-label="Loading concerns...">
                <Skeleton className="ui:h-14" />
                <Skeleton className="ui:h-14" />
              </div>
            ) : concerns.length === 0 ? (
              <PaneMessage icon={Inbox} title="No concerns raised yet." />
            ) : (
              <ul aria-label="Your raised concerns">
                {concerns.map((c) => (
                  <li key={c.id} className="ui:border-b ui:border-line ui:last:border-b-0">
                    <button
                      type="button"
                      aria-current={selectedConcern?.id === c.id ? "true" : undefined}
                      onClick={() => setSelectedConcern(c)}
                      className={`ui:block ui:w-full ui:px-5 ui:py-3 ui:text-left ui:transition-colors ${
                        selectedConcern?.id === c.id ? "ui:bg-primary-soft" : "ui:hover:bg-hover"
                      }`}
                    >
                      <span className="ui:flex ui:items-start ui:justify-between ui:gap-3">
                        <span className="ui:min-w-0 ui:break-words ui:text-[14px] ui:font-semibold ui:text-fg">{c.title}</span>
                        <Badge tone={concernTone(c.status)}>{c.status.toUpperCase()}</Badge>
                      </span>
                      <span className="ui:mt-1 ui:flex ui:flex-wrap ui:items-center ui:gap-x-1.5 ui:text-[12.5px] ui:text-muted">
                        {c.category} • {timeAgo(c.created_at)} •{" "}
                        <Badge tone={priorityTone(c.priority)} className="ui:capitalize">{c.priority}</Badge>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Selected Concern Detail */}
            {selectedConcern && (
              <div className="ui:border-t ui:border-line ui:bg-subtle ui:p-5">
                <div className="ui:flex ui:flex-wrap ui:items-start ui:gap-3">
                  <UiButton size="sm" variant="ghost" className="ui:-ml-2" onClick={() => setSelectedConcern(null)}>
                    <ArrowLeft size={14} aria-hidden="true" /> Back to list
                  </UiButton>
                  <h4 className="ui:min-w-0 ui:flex-1 ui:break-words ui:text-[15px] ui:font-semibold ui:text-fg">
                    #{selectedConcern.id} — {selectedConcern.title}
                  </h4>
                  <Badge tone={concernTone(selectedConcern.status)}>
                    {selectedConcern.status?.toUpperCase?.() || "OPEN"}
                  </Badge>
                </div>

                <p className="ui:mt-3 ui:whitespace-pre-line ui:text-[14px] ui:text-fg">{selectedConcern.description}</p>

                {selectedConcern.attachment && (
                  <a
                    href={mediaUrl(selectedConcern.attachment)}
                    target="_blank"
                    rel="noreferrer"
                    className="ui:mt-2 ui:inline-flex ui:items-center ui:gap-1.5 ui:text-[13px] ui:font-medium ui:text-primary-text"
                  >
                    <Paperclip size={13} aria-hidden="true" /> View Attachment
                  </a>
                )}

                <h5 className="ui:mb-2 ui:mt-4 ui:text-[13px] ui:font-semibold ui:text-fg">Comments</h5>
                <div className="ui:flex ui:flex-col ui:gap-2">
                  {selectedConcern.comments?.length ? (
                    selectedConcern.comments.map((c) => (
                      <div key={c.id} className="ui:rounded-control ui:border ui:border-line ui:bg-surface ui:px-3 ui:py-2 ui:text-[13.5px] ui:text-fg">
                        <b>{c.author_username}:</b> {c.message}
                      </div>
                    ))
                  ) : (
                    <p className="ui:text-[13px] ui:text-muted">No comments yet.</p>
                  )}
                </div>

                <div className="ui:mt-3 ui:flex ui:gap-2">
                  <label htmlFor="cc-comment" className="ui:sr-only">Add a comment</label>
                  <input
                    id="cc-comment"
                    type="text"
                    className={fieldClass}
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <UiButton className="ui:h-10 ui:shrink-0" onClick={() => handleAddComment(selectedConcern.id)}>
                    Send
                  </UiButton>
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
