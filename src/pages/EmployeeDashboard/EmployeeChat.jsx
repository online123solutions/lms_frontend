import { useEffect, useMemo, useRef, useState } from "react";
import { getQueries, createQuery, respondToQuery } from "../../api/employeeAPIservice";
import "../../utils/css/Trainee CSS/chat.css"; // Updated to remove space in folder name
import { ArrowLeft, Construction, MessageSquarePlus, MessagesSquare, Plus, Send, ShieldAlert, Star } from "lucide-react";
import { PageHeader, Panel, Badge, Button as UiButton, Skeleton, fieldClass } from "../../components/ui";
import { SearchField } from "../../components/ui/DataTable";
import { SectionHub, ChatFrame, ListScroll, QueryListItem, PaneMessage, ThreadHeader, MessageArea, Bubble, Composer, Field, Notice, textareaClass } from "../../components/chat/ChatParts";

const DEPARTMENTS = ["IT", "Development", "HR", "Operations", "Sales", "Marketing", "Finance", "Support"];
const CATEGORIES = ["general", "training", "assessment", "technical"];

export default function EmployeeChat() {
  const [queries, setQueries] = useState([]);
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [newDepartment, setNewDepartment] = useState(localStorage.getItem("department") || "");
  const [newCategory, setNewCategory] = useState("general");
  const [newQueryText, setNewQueryText] = useState("");
  const [replyText, setReplyText] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState(null); // null, "raise", "feedback", "concern"
  const [feedback, setFeedback] = useState({ communication: 0, subjectKnowledge: 0, mentorship: 0 });
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const currentUsername = (localStorage.getItem("username") || "").trim();
  const listEndRef = useRef(null);

  const messageCount = useMemo(
    () => (selectedQuery?.responses?.length || 0) + (selectedQuery ? 1 : 0),
    [selectedQuery]
  );

  useEffect(() => {
    if (activeSection === "raise") {
      fetchQueries();
    }
    const interval = activeSection === "raise" ? setInterval(fetchQueries, 10000) : null;
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeSection]);

  useEffect(() => {
    console.log("Queries state:", queries); // Debug: Log queries state
  }, [queries]);

  useEffect(() => {
    if (listEndRef.current) listEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [selectedQuery, messageCount]);

  const fetchQueries = async () => {
    setIsLoading(true);
    try {
      const data = await getQueries();
      console.log("fetchQueries data:", data); // Debug: Log API response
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

  const whoForResponse = (resp, query) => {
    const type =
      resp.sender_type ||
      ((resp.responder_username || "").toLowerCase() === (query.raised_by || "").toLowerCase()
        ? "employee"
        : "trainer");
    if (type === "employee") return query.raised_by === currentUsername ? "You" : "Employee";
    return "Trainer";
  };


  const handleNewQuery = async () => {
    const text = newQueryText.trim();
    if (!text) return;

    try {
      const fd = new FormData();
      fd.append("question", text);
      if (newDepartment) fd.append("department", newDepartment);
      if (newCategory) fd.append("category", newCategory);

      const created = await createQuery(fd);
      console.log("Created query:", created); // Debug: Log created query
      setNewQueryText("");
      setFilter(""); // Reset filter to show all queries
      if (created && created.id) setSelectedQuery({ responses: [], ...created });
      await fetchQueries();
    } catch (err) {
      console.error("Failed to create query:", err);
      setError("Failed to create query. Please try again.");
    }
  };

  const handleReply = async () => {
    const text = replyText.trim();
    if (!selectedQuery || !text) return;
    if (!selectedQuery.id) {
      setError("Cannot reply: query ID missing.");
      return;
    }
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
    const result = queries.filter((q) =>
      (q.question || "").toLowerCase().includes(filter.trim().toLowerCase())
    );
    console.log("Filtered queries:", result); // Debug: Log filtered queries
    return result;
  }, [queries, filter]);

  const handleFeedbackChange = (param, value) => {
    setFeedback((prev) => ({ ...prev, [param]: value }));
  };

  const handleSubmitFeedback = async () => {
    try {
      // Hypothetical API call to submit feedback (to be implemented)
      const response = await submitFeedback({
        username: currentUsername,
        communication: feedback.communication,
        subjectKnowledge: feedback.subjectKnowledge,
        mentorship: feedback.mentorship,
      });
      if (response.success) {
        setSubmitSuccess(true);
        setFeedback({ communication: 0, subjectKnowledge: 0, mentorship: 0 });
        setTimeout(() => setSubmitSuccess(false), 3000); // Hide success message after 3 seconds
      } else {
        setError("Failed to submit feedback. Please try again.");
      }
    } catch (err) {
      console.error("Feedback submission error:", err);
      setError("Failed to submit feedback. Please try again.");
    }
  };

  return (
    <div className="ui-scope">
      {/* Top bar */}
      <PageHeader
        title="Employee Queries"
        description={activeSection === null ? "Select an Option" : undefined}
        actions={
          activeSection === "raise" && (
            <>
              <UiButton
                onClick={() => {
                  setActiveSection(null);
                  setSelectedQuery(null);
                  setFilter("");
                  setError(null);
                }}
              >
                <ArrowLeft size={15} aria-hidden="true" /> Back
              </UiButton>
              <UiButton variant="primary" onClick={() => setSelectedQuery(null)}>
                <Plus size={15} aria-hidden="true" /> New Query
              </UiButton>
            </>
          )
        }
      />
      {error && <Notice>{error}</Notice>}
      {submitSuccess && <Notice tone="success">Feedback submitted successfully!</Notice>}

      {activeSection === null ? (
        <SectionHub
          onSelect={setActiveSection}
          options={[
            { key: "feedback", label: "Feedback", description: "Rate your trainer.", icon: Star },
            { key: "raise", label: "Raise Queries", description: "Ask your trainer a question.", icon: MessagesSquare },
            { key: "concern", label: "Feedback/Concern", description: "Raise a concern.", icon: ShieldAlert },
          ]}
        />
      ) : activeSection === "raise" ? (
        <ChatFrame
          list={
            <>
              {/* List */}
              <div className="ui:border-b ui:border-line ui:p-3">
                <SearchField
                  id="ec-search"
                  label="Search queries"
                  className="ui:sm:w-full"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Search queries..."
                />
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
                    <UiButton size="sm" onClick={() => setSelectedQuery(null)}>Create one</UiButton>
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
          {/* Chat / New Query */}
          {!selectedQuery ? (
            <div className="ui:flex ui:flex-1 ui:flex-col ui:gap-4 ui:overflow-y-auto ui:p-5">
              <h3 className="ui:text-[15px] ui:font-semibold ui:text-fg">New query</h3>
              <div className="ui:grid ui:gap-4 ui:sm:grid-cols-2">
                <Field id="ec-dept" label="Department">
                  <select id="ec-dept" className={fieldClass} value={newDepartment} onChange={(e) => setNewDepartment(e.target.value)}>
                    <option value="">-- Select department --</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </Field>
                <Field id="ec-category" label="Category">
                  <select id="ec-category" className={fieldClass} value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field id="ec-query" label="Write your query">
                <textarea
                  id="ec-query"
                  className={textareaClass}
                  value={newQueryText}
                  onChange={(e) => setNewQueryText(e.target.value)}
                  placeholder="Type your question for the trainer…"
                />
              </Field>

              <div>
                <UiButton variant="primary" onClick={handleNewQuery}>
                  <Send size={15} aria-hidden="true" /> Send
                </UiButton>
              </div>
            </div>
          ) : (
            <>
              <ThreadHeader
                title={selectedQuery.question?.slice(0, 120) || `Query #${selectedQuery.id}`}
                sub={`${selectedQuery.raised_by === currentUsername ? "You" : selectedQuery.raised_by} • ${new Date(selectedQuery.created_at).toLocaleString()}`}
              >
                <div className="ui:flex ui:flex-wrap ui:gap-1.5">
                  {selectedQuery.category && <Badge tone="primary">{selectedQuery.category}</Badge>}
                  {selectedQuery.department && <Badge>{selectedQuery.department}</Badge>}
                  {selectedQuery.created_at && <Badge>Opened {timeAgo(selectedQuery.created_at)}</Badge>}
                </div>
              </ThreadHeader>

              <MessageArea>
                <Bubble
                  initials={(selectedQuery.raised_by || "U").slice(0, 1).toUpperCase()}
                  name={selectedQuery.raised_by}
                  meta={`${selectedQuery.raised_by === currentUsername ? "You" : selectedQuery.raised_by} · ${timeAgo(selectedQuery.created_at)}`}
                >
                  {selectedQuery.question}
                </Bubble>

                {selectedQuery.responses?.map((r, idx) => {
                  const who = whoForResponse(r, selectedQuery);
                  const side = who === "Trainer" ? "right" : "left";
                  const name = who === "You" ? currentUsername : who;
                  const initials = (r.responder_username || name || "U").slice(0, 1).toUpperCase();
                  return (
                    <Bubble
                      key={r.id || r.responded_at || idx}
                      mine={side === "right"}
                      initials={initials}
                      name={name}
                      meta={`${name} · ${timeAgo(r.responded_at)}`}
                    >
                      {r.response}
                    </Bubble>
                  );
                })}
                <div ref={listEndRef} />
              </MessageArea>

              <Composer
                id="ec-reply"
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
        <Panel title="Provide Feedback for Trainer" className="ui:max-w-2xl">
          <div className="ui:flex ui:flex-col ui:gap-4 ui:p-5">
            <div className="ui:grid ui:gap-4 ui:sm:grid-cols-3">
              {[
                ["communication", "Communication (1-5)"],
                ["subjectKnowledge", "Subject Knowledge (1-5)"],
                ["mentorship", "Mentorship (1-5)"],
              ].map(([key, label]) => (
                <Field key={key} id={`efb-${key}`} label={label}>
                  <input
                    id={`efb-${key}`}
                    type="number"
                    min="1"
                    max="5"
                    className={fieldClass}
                    value={feedback[key]}
                    onChange={(e) => handleFeedbackChange(key, Math.max(1, Math.min(5, e.target.value)))}
                    placeholder="Rate 1-5"
                  />
                </Field>
              ))}
            </div>
            <div className="ui:flex ui:gap-2">
              <UiButton variant="primary" onClick={handleSubmitFeedback} disabled={Object.values(feedback).some(val => val < 1 || val > 5)}>
                Submit Feedback
              </UiButton>
              <UiButton variant="ghost" onClick={() => setActiveSection(null)}>Back to Options</UiButton>
            </div>
          </div>
        </Panel>
      ) : (
        <Panel title={`${activeSection === "concern" ? "Feedback/Concern" : "Feedback/Concern"} Section`} className="ui:max-w-2xl">
          <PaneMessage icon={Construction} title="This section is under development. Coming soon!">
            <UiButton size="sm" onClick={() => setActiveSection(null)}>Back to Options</UiButton>
          </PaneMessage>
        </Panel>
      )}
    </div>
  );
}

// Hypothetical submitFeedback function (to be implemented in api/employeeAPIservice.js)
async function submitFeedback(feedbackData) {
  // Simulate API call
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true }); // Replace with actual API call
    }, 1000);
  });
}