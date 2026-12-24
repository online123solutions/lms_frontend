// src/components/TrainingReport.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Button } from "react-bootstrap";
import { trainingService, getDetailedTrainingReport } from "../../api/trainerAPIservice";
import "../../utils/css/Trainer CSS/TrainingReport.css";
import { X, UserRound, BookOpen } from "lucide-react";
import { PageHeader, Panel, Badge, Button as UiButton, Skeleton, InlineError } from "../../components/ui";
import { TableToolbar, SearchField, FilterSelect, DataTable, EmptyRow, TableLoading, tdClass } from "../../components/ui/DataTable";
import { NotifyPager } from "../../components/notify/NotifyParts";
import useDebouncedValue from "../../utils/useDebouncedValue";

const tdMid = tdClass.replace("ui:align-top", "ui:align-middle");

const TrainingReport = () => {
  const navigate = useNavigate();
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [uniqueDepts, setUniqueDepts] = useState([]);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const token = localStorage.getItem("authToken");
  const search = useDebouncedValue(query.trim());

  // Paginated, searched and filtered on the server
  useEffect(() => {
    let stale = false; // ignore responses that arrive after the filters/page changed again
    const fetchReport = async () => {
      try {
        if (!token) {
          navigate("/login");
          return;
        }
        const data = await trainingService({ page, search: search || undefined, department: selectedDept || undefined });
        if (stale) return;
        setReportData(data.results || []);
        setCount(data.count || 0);
        setHasNext(Boolean(data.next));
        setUniqueDepts(data.departments || []);
      } catch (err) {
        setError("Failed to fetch training report. Please try again or contact an admin.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
    return () => { stale = true; };
  }, [navigate, token, page, search, selectedDept]);

  // Fetch user details when a user is selected
  useEffect(() => {
    if (selectedUser) {
      const fetchUserDetails = async () => {
        try {
          setDetailsLoading(true);
          setDetailsError(null);
          const data = await getDetailedTrainingReport(selectedUser.user_id);
          setUserDetails(data);
          setShowModal(true);
        } catch (err) {
          setDetailsError("Failed to fetch user details. Please try again.");
          console.error(err);
        } finally {
          setDetailsLoading(false);
        }
      };

      fetchUserDetails();
    }
  }, [selectedUser]);

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedUser(null);
    setUserDetails(null);
    setDetailsError(null);
  };

  if (loading) return <div className="ui-scope"><PageHeader title="Training Report" /><Panel><TableLoading /></Panel></div>;
  if (error) return <div className="ui-scope"><PageHeader title="Training Report" /><InlineError>{error}</InlineError></div>;

  const filtersActive = Boolean(query || selectedDept);

  return (
    <>
    <div className="ui-scope">
      <PageHeader title="Training Report" description="Lesson completion for every learner. Open a row for the full history." />

      <Panel>
        <TableToolbar countLabel={count ? `${count} records` : undefined}>
          <SearchField
            id="training-search"
            label="Search"
            placeholder="Search by Employee ID or Name"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            aria-label="Search by Employee ID or Name"
          />
          <FilterSelect id="training-department" label="Department" value={selectedDept} onChange={e => { setSelectedDept(e.target.value); setPage(1); }}>
            <option value="">All Departments</option>
            {uniqueDepts.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </FilterSelect>
          {filtersActive && (
            <UiButton variant="ghost" onClick={() => { setQuery(""); setSelectedDept(""); setPage(1); }} aria-label="Clear filters">
              <X size={15} aria-hidden="true" /> Clear
            </UiButton>
          )}
        </TableToolbar>

        <DataTable label="Training report" minWidth={720} headers={["User ID", "Username", "Name", "Employee ID", "Department", "Details"]}>
          {reportData.length === 0 ? (
            <EmptyRow colSpan={6}>
              {filtersActive
                ? "No matches found for your search."
                : "No data available."}
            </EmptyRow>
          ) : (
            reportData.map((user) => (
              <tr key={user.user_id}>
                <td className={`${tdMid} ui-num ui:text-muted`}>{user.user_id}</td>
                <td className={tdMid}>{user.username}</td>
                <td className={`${tdMid} ui:font-medium`}>{user.name || "N/A"}</td>
                <td className={`${tdMid} ui-num`}>{user.employee_id || "N/A"}</td>
                <td className={tdMid}>{user.department || "N/A"}</td>
                <td className={tdMid}>
                  <UiButton size="sm" onClick={() => setSelectedUser(user)} disabled={detailsLoading && selectedUser?.user_id === user.user_id}>
                    {detailsLoading && selectedUser?.user_id === user.user_id ? "Loading..." : "View Details"}
                  </UiButton>
                </td>
              </tr>
            ))
          )}
        </DataTable>
        {count > 0 && (
          <NotifyPager
            shown={reportData.length}
            count={count}
            page={page}
            canPrev={page > 1}
            canNext={hasNext}
            onPrev={() => setPage((p) => p - 1)}
            onNext={() => setPage((p) => p + 1)}
          />
        )}
      </Panel>
      {detailsError && !showModal && <div className="ui:mt-3"><InlineError>{detailsError}</InlineError></div>}
    </div>

      {/* User Details Modal */}
      <Modal
        show={showModal}
        onHide={handleCloseModal}
        size="lg"
        centered
        className="user-details-modal ui-modal"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            Detailed Training Report - {selectedUser?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="ui-scope">
            {detailsLoading && (
              <div className="ui:flex ui:flex-col ui:gap-2 ui:py-4" role="status">
                <Skeleton className="ui:h-5 ui:w-1/3" />
                <Skeleton className="ui:h-24" />
                <p className="ui:text-center ui:text-[13px] ui:text-muted">Loading user details...</p>
              </div>
            )}

            {detailsError && <InlineError>{detailsError}</InlineError>}

            {userDetails && !detailsLoading && (
              <div className="ui:flex ui:flex-col ui:gap-5">
                <section>
                  <h3 className="ui:mb-2 ui:flex ui:items-center ui:gap-2 ui:text-[14px] ui:font-semibold ui:text-fg">
                    <UserRound size={16} aria-hidden="true" className="ui:text-muted" /> User Information
                  </h3>
                  <dl className="ui:grid ui:gap-x-6 ui:rounded-control ui:border ui:border-line ui:px-4 ui:text-[13.5px] ui:sm:grid-cols-2">
                    {[
                      ["User ID:", userDetails.user_id],
                      ["Employee ID:", userDetails.employee_id || "N/A"],
                      ["Name:", userDetails.name],
                      ["Department:", userDetails.department || "N/A"],
                      ["Username:", userDetails.username],
                      ["Trainer:", userDetails.trainer_name || "N/A"],
                      ["Role:", userDetails.role],
                    ].map(([k, v]) => (
                      <div key={k} className="ui:flex ui:justify-between ui:gap-3 ui:border-b ui:border-line ui:py-2.5 ui:last:border-b-0">
                        <dt className="ui:text-muted">{k}</dt>
                        <dd className={`ui:text-right ui:font-medium ui:text-fg ${k === "Role:" ? "ui:capitalize" : ""}`}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                <section>
                  <h3 className="ui:mb-2 ui:flex ui:items-center ui:gap-2 ui:text-[14px] ui:font-semibold ui:text-fg">
                    <BookOpen size={16} aria-hidden="true" className="ui:text-muted" /> Training Progress
                  </h3>
                  {userDetails.completed_lessons && userDetails.completed_lessons.length > 0 ? (
                    <div className="ui:overflow-hidden ui:rounded-control ui:border ui:border-line">
                      <DataTable label="Completed lessons" minWidth={480} headers={["Lesson Title", "Status", "Completed At"]}>
                        {userDetails.completed_lessons.map((lesson, index) => (
                          <tr key={index}>
                            <td className={tdMid}>{lesson.lesson_title || lesson.title || "N/A"}</td>
                            <td className={tdMid}><Badge tone="success">Completed</Badge></td>
                            <td className={`${tdMid} ui:text-muted`}>{lesson.completed_at || "N/A"}</td>
                          </tr>
                        ))}
                      </DataTable>
                    </div>
                  ) : (
                    <p className="ui:rounded-control ui:bg-subtle ui:px-4 ui:py-6 ui:text-center ui:text-[13.5px] ui:text-muted">No lessons found for this user.</p>
                  )}
                </section>
              </div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default TrainingReport;
