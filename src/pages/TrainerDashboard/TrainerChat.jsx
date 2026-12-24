// UIcomponents/trainer/TrainerQueries.jsx
import { useEffect, useRef, useState } from "react";
import {
  getTrainerQueries,
  respondToTrainerQuery,
  assignTrainerToQuery,
} from "../../api/trainerAPIservice";

// Reuse your existing Trainee chat styles
import "../../utils/css/Trainer CSS/trainerchat.css";
import { ArrowLeft, Inbox, MessagesSquare, UserCheck } from "lucide-react";
import { PageHeader, Badge, Button as UiButton, fieldClass } from "../../components/ui";
import { SearchField, FilterSelect } from "../../components/ui/DataTable";
import { ChatFrame, ListScroll, QueryListItem, PaneMessage, ThreadHeader, MessageArea, Bubble, Composer } from "../../components/chat/ChatParts";
import { NotifyPager } from "../../components/notify/NotifyParts";
import useDebouncedValue from "../../utils/useDebouncedValue";

// If you already keep username/role/department in LS, we’ll use that for convenience
const currentUsername = (localStorage.getItem("username") || "").trim();
const currentDepartment = (localStorage.getItem("department") || "").trim();

const DEPARTMENTS = ["IT", "Development", "HR", "Operations", "Sales", "Marketing", "Finance", "Support"];
const CATEGORIES = ["general", "training", "assessment", "technical"];

export default function TrainerQueries() {
  const [queries, setQueries] = useState([]);
  const [selectedQuery, setSelectedQuery] = useState(null);

  // Reply composer
  const [replyText, setReplyText] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [depFilter, setDepFilter] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [assignFilter, setAssignFilter] = useState("all"); // all | unassigned | mine | others

  // Assign UI
  const [assignValue, setAssignValue] = useState(""); // username / id string for assignment

  const listEndRef = useRef(null);

  // Paging; search and filters are applied on the server
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const debouncedSearch = useDebouncedValue(search.trim());
  const paramsRef = useRef({});
  paramsRef.current = {
    page,
    search: debouncedSearch || undefined,
    department: depFilter || undefined,
    category: catFilter || undefined,
    assigned: assignFilter === "all" ? undefined : assignFilter,
  };
  const setFilter = (setter) => (e) => { setter(e.target.value); setPage(1); };

  useEffect(() => {
    fetchAll();
    const t = setInterval(fetchAll, 10000);
    return () => clearInterval(t);
  }, [page, debouncedSearch, depFilter, catFilter, assignFilter]);

  useEffect(() => {
    if (listEndRef.current) listEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [selectedQuery]);

  async function fetchAll() {
    const params = paramsRef.current;
    try {
      const data = await getTrainerQueries(params);
      // filters/page changed while loading: a newer request will fill the list
      if (JSON.stringify(params) !== JSON.stringify(paramsRef.current)) return;
      const rows = data?.results || [];
      setQueries(rows);
      setCount(data?.count || 0);
      setHasNext(Boolean(data?.next));
      setSelectedQuery((cur) => (cur && rows.find((q) => q.id === cur.id)) || cur);
    } catch (e) {
      console.error("Failed to load trainer queries:", e);
    }
  }

  function timeAgo(iso) {
    if (!iso) return "";
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  }

  // Figure out who sent each response (trainer vs trainee/employee)
  function whoForResponse(resp, query) {
    const type =
      resp.sender_type ||
      ((resp.responder_username || "").toLowerCase() === (query.raised_by || "").toLowerCase()
        ? "trainee"
        : "trainer");
    if (type === "trainee") return query.raised_by === currentUsername ? "You" : (query.raised_by || "Trainee/Employee");
    return resp.responder_username === currentUsername ? "You" : (resp.responder_username || "Trainer");
  }

  function onReplyKeyDown(e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleReply();
  }
}

  // Reply
async function handleReply() {
  const text = replyText.trim();
  if (!selectedQuery || !text) return;
  try {
    const fd = new FormData();
    fd.append("response", text);
    await respondToTrainerQuery(selectedQuery.id, fd);
    setReplyText("");
    await fetchAll();
  } catch (e) {
    const status = e?.response?.status;
    const msg = e?.response?.data?.error || "Failed to send response.";
    // 🔁 If 403, try "Assign to Me" once, then retry send
    if (status === 403) {
      try {
        await assignTrainerToQuery(selectedQuery.id, currentUsername);
        const fd2 = new FormData();
        fd2.append("response", text);
        await respondToTrainerQuery(selectedQuery.id, fd2);
        setReplyText("");
        await fetchAll();
        return;
      } catch (inner) {
        alert(msg);
        return;
      }
    }
    alert(msg);
  }
}

const [assignBusy, setAssignBusy] = useState(false);

async function assignTo(value) {
  if (!selectedQuery || !value?.trim()) return;
  try {
    setAssignBusy(true);
    await assignTrainerToQuery(selectedQuery.id, value.trim());
    setAssignValue("");
    await fetchAll();
  } catch (e) {
    alert(e?.response?.data?.error || "Assignment failed.");
  } finally {
    setAssignBusy(false);
  }
}

async function assignToMe() {
  await assignTo(currentUsername || "");
}



  // Assign actions
  async function assignTo(value) {
    if (!selectedQuery) return;
    if (!value) return alert("Enter a trainer username / id first.");
    try {
      await assignTrainerToQuery(selectedQuery.id, value);
      setAssignValue("");
      await fetchAll();
    } catch (e) {
      console.error("Failed to assign:", e?.response?.data || e);
      alert("Assignment failed.");
    }
  }

  async function assignToMe() {
    await assignTo(currentUsername || "");
  }

  // Quick display helpers
  function headerChips(q) {
    return (
      <div className="qc-chips">
        {q.category && <span className="chip">{q.category}</span>}
        {q.department && <span className="chip chip-outline">{q.department}</span>}
        {q.created_at && <span className="chip chip-light">Opened {timeAgo(q.created_at)}</span>}
        {"is_resolved" in q && (
          <span className={`chip ${q.is_resolved ? "chip-success" : "chip-warn"}`}>
            {q.is_resolved ? "Resolved" : "Open"}
          </span>
        )}
        {(q.assigned_trainer_username || q.assigned_trainer) && (
          <span className="chip chip-dark">
            Assigned: {q.assigned_trainer_username || q.assigned_trainer}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="ui-scope">
      <PageHeader
        title="Trainer Queries"
        description="Questions raised by trainees and employees. Pick one to read the thread and reply."
        actions={
          selectedQuery && (
            <UiButton onClick={() => setSelectedQuery(null)} aria-label="Back to list">
              <ArrowLeft size={15} aria-hidden="true" /> Back to list
            </UiButton>
          )
        }
      />

      <ChatFrame
        list={
          <>
            {/* LEFT: List & Filters */}
            <div className="ui:flex ui:flex-col ui:gap-2.5 ui:border-b ui:border-line ui:p-3">
              <SearchField
                id="tq-search"
                label="Search queries"
                className="ui:sm:w-full"
                value={search}
                onChange={setFilter(setSearch)}
                placeholder="Search by text, user, category, department…"
              />
              <div className="ui:grid ui:grid-cols-2 ui:gap-2">
                <FilterSelect id="tq-dep" label="Department" className="ui:sm:w-full" value={depFilter} onChange={setFilter(setDepFilter)}>
                  <option value="">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </FilterSelect>
                <FilterSelect id="tq-cat" label="Category" className="ui:sm:w-full" value={catFilter} onChange={setFilter(setCatFilter)}>
                  <option value="">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>
                  ))}
                </FilterSelect>
                <FilterSelect id="tq-assign" label="Assigned" className="ui:col-span-2 ui:sm:w-full" value={assignFilter} onChange={setFilter(setAssignFilter)}>
                  <option value="all">All</option>
                  <option value="unassigned">Unassigned</option>
                  <option value="mine">Assigned to Me</option>
                  <option value="others">Assigned to Others</option>
                </FilterSelect>
              </div>
            </div>

            <ListScroll>
              {queries.length === 0 ? ( /* searched, filtered and sorted (newest first) by the server */
                <PaneMessage icon={Inbox} title="No queries match your filters" />
              ) : (
                <ul aria-label="Queries">
                  {queries.map((q) => (
                    <QueryListItem
                      key={q.id}
                      active={selectedQuery?.id === q.id}
                      onClick={() => setSelectedQuery(q)}
                      title={`${q.raised_by || "User"} · ${q.category || "general"}`}
                      sub={q.question || "No question"}
                      metaLeft={q.assigned_trainer_username ? `Assigned: ${q.assigned_trainer_username}` : "Unassigned"}
                      metaRight={timeAgo(q.created_at)}
                    />
                  ))}
                </ul>
              )}
            </ListScroll>
            {count > 0 && (
              <div className="ui:border-t ui:border-line ui:px-3 ui:pb-3">
                <NotifyPager
                  shown={queries.length}
                  count={count}
                  page={page}
                  canPrev={page > 1}
                  canNext={hasNext}
                  onPrev={() => setPage((p) => p - 1)}
                  onNext={() => setPage((p) => p + 1)}
                />
              </div>
            )}
          </>
        }
      >
        {/* RIGHT: Thread */}
        {!selectedQuery ? (
          <PaneMessage icon={MessagesSquare} title="Select a query from the list to view and respond">
            {currentDepartment && (
              <>Tip: you’re in <b className="ui:text-fg">{currentDepartment}</b> — use filters to narrow results.</>
            )}
          </PaneMessage>
        ) : (
          <>
            <ThreadHeader
              title={selectedQuery.question?.slice(0, 140) || `Query #${selectedQuery.id}`}
              sub={`${selectedQuery.raised_by || "User"} • ${new Date(selectedQuery.created_at).toLocaleString()}`}
            >
              {/* Assign controls */}
              <div className="ui:flex ui:flex-wrap ui:items-center ui:gap-2">
                <Badge className="ui:mr-auto">
                  Assigned: {selectedQuery.assigned_trainer_username || selectedQuery.assigned_trainer || "—"}
                </Badge>
                <label htmlFor="tq-assign-input" className="ui:sr-only">Trainer username or id</label>
                <input
                  id="tq-assign-input"
                  className={`${fieldClass} ui:h-9 ui:max-w-60 ui:text-[13px]`}
                  placeholder="trainer username / id"
                  value={assignValue}
                  onChange={(e) => setAssignValue(e.target.value)}
                />
                <UiButton
                  size="sm"
                  className="ui:h-9"
                  onClick={() => assignTo(assignValue)}
                  disabled={!assignValue?.trim() || assignBusy}
                  title="Assign to the entered trainer"
                >
                  Assign
                </UiButton>
                <UiButton
                  size="sm"
                  variant="primary"
                  className="ui:h-9"
                  onClick={assignToMe}
                  disabled={assignBusy}
                  title="Assign this query to me"
                >
                  <UserCheck size={14} aria-hidden="true" /> Assign to Me
                </UiButton>
              </div>
            </ThreadHeader>

            {/* Messages */}
            <MessageArea>
              {/* Root question */}
              <Bubble
                initials={(selectedQuery.raised_by || "U").slice(0, 1).toUpperCase()}
                name={selectedQuery.raised_by || "Unknown User"}
                meta={`${selectedQuery.raised_by || "User"} · ${timeAgo(selectedQuery.created_at)}`}
              >
                {selectedQuery.question}
              </Bubble>

              {/* Responses */}
              {selectedQuery.responses?.map((r, idx) => {
                const who = whoForResponse(r, selectedQuery);
                const side = who === "Trainer" || who === "You" ? "right" : "left";
                const name =
                  who === "You"
                    ? currentUsername
                    : r.responder_username || who || "Trainer";
                const initials = (name || "U").slice(0, 1).toUpperCase();
                return (
                  <Bubble key={r.id || idx} mine={side === "right"} initials={initials} name={name} meta={`${name} · ${timeAgo(r.responded_at)}`}>
                    {r.response}
                  </Bubble>
                );
              })}
              <div ref={listEndRef} />
            </MessageArea>

            {/* Composer */}
            <Composer
              id="tq-reply"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={onReplyKeyDown}
              onSend={handleReply}
              placeholder="Type your reply and press Enter…"
            />
          </>
        )}
      </ChatFrame>
    </div>
  );
}
