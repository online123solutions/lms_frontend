import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { useState, useEffect } from "react";
import { fetchEmployeeDashboard } from "../../api/employeeAPIservice";
import { Target, Award, BarChart3 } from "lucide-react";
import { PageHeader, Panel, Badge, EmptyState, Skeleton, InlineError } from "../../components/ui";
import { FilterSelect } from "../../components/ui/DataTable";
import { useChartColors, baseChartOptions } from "../../theme/chartColors";
import "../../index.css";

ChartJS.register(
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  ArcElement
);

const REPORT_TYPES = ["daily_quiz_reports", "weekly_quiz_reports", "monthly_quiz_reports", "final_exam_reports"];

const AssessmentReport = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [clickedExam, setClickedExam] = useState(null);
  const [examMarks, setExamMarks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedReportType, setSelectedReportType] = useState("daily_quiz_reports");

  const handleReportTypeChange = (type) => {
    setSelectedReportType(type);
    const firstReport = dashboardData[type]?.[0];
    if (firstReport) {
      setClickedExam(`${typeLabel(type)} - ${firstReport.exam_name}`);
      setExamMarks(firstReport);
    }
  };

  const typeLabel = (type) => {
    switch (type) {
      case "daily_quiz_reports":
        return "Daily-Quiz";
      case "weekly_quiz_reports":
        return "Weekly-Quiz";
      case "monthly_quiz_reports":
        return "Monthly-Quiz";
      case "final_exam_reports":
        return "Final Quiz";
      default:
        return "";
    }
  };

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const username = localStorage.getItem("username");
        const response = await fetchEmployeeDashboard(username);
        if (response.success) {
          setDashboardData(response.data);
          const firstType = REPORT_TYPES.find((t) => response.data[t]?.length > 0);
          if (firstType) {
            setSelectedReportType(firstType);
            setClickedExam(`${typeLabel(firstType)} - ${response.data[firstType][0].exam_name}`);
            setExamMarks(response.data[firstType][0]);
          }
        } else {
          setError("Failed to load dashboard data.");
        }
      } catch (err) {
        setError("An error occurred while fetching dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const c = useChartColors();

  if (loading) {
    return (
      <div className="ui-scope">
        <PageHeader title="Assessment Report" />
        <div className="ui:flex ui:flex-col ui:gap-4" aria-label="Loading">
          <Skeleton className="ui:h-[340px]" />
          <div className="ui:grid ui:gap-4 ui:lg:grid-cols-2"><Skeleton className="ui:h-72" /><Skeleton className="ui:h-72" /></div>
        </div>
      </div>
    );
  }
  if (error) return <div className="ui-scope"><PageHeader title="Assessment Report" /><InlineError>{error}</InlineError></div>;
  if (!dashboardData || Object.keys(dashboardData).length === 0) {
    return <div className="ui-scope"><PageHeader title="Assessment Report" /><Panel><EmptyState title="No data is available for the trainee." /></Panel></div>;
  }

  const filteredReports = dashboardData[selectedReportType] || [];
  const chartLabels = filteredReports.map((report, i) => `${typeLabel(selectedReportType)} - ${report.exam_name}`);
  const employeeMarks = filteredReports.map((report) => report.employee_score || 0);
  const averageMarks = filteredReports.map((report) => report.average_score || 0);
  const highestMarks = filteredReports.map((report) => report.highest_score || 0);

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: "Employee Marks",
        data: employeeMarks,
        backgroundColor: c.primary,
        hoverBackgroundColor: c.primaryHover,
        borderRadius: 6,
        maxBarThickness: 44,
      },
    ],
  };

  const handleChartClick = (event, chartElement) => {
    const activeElement = chartElement[0];
    if (activeElement) {
      const index = activeElement.index;
      const selectedReport = filteredReports[index];
      setClickedExam(chartLabels[index]);
      setExamMarks(selectedReport);
    }
  };

  const base = baseChartOptions(c);
  const chartOptions = {
    ...base,
    plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, mode: "index", intersect: false } },
    scales: { ...base.scales, y: { ...base.scales.y, beginAtZero: true, max: 100 } },
    onClick: handleChartClick,
    onHover: (event, els) => { if (event.native?.target) event.native.target.style.cursor = els.length ? "pointer" : "default"; },
  };

  const pieChartData = {
    labels: ["Correct", "Wrong", "Unattempted"],
    datasets: [
      {
        label: "Exam Performance",
        data: [
          examMarks?.correct_questions || 0,
          examMarks?.wrong_questions || 0,
          examMarks?.unattempted_questions || 0,
        ],
        backgroundColor: [c.success, c.danger, c.warning],
        borderColor: c.surface,
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  };
  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { ...base.plugins.legend, position: "bottom", align: "center" }, tooltip: base.plugins.tooltip },
  };

  const facts = [
    ["Total Questions", examMarks?.total_questions],
    ["Correct Questions", examMarks?.correct_questions],
    ["Wrong Questions", examMarks?.wrong_questions],
    ["Unattempted Questions", examMarks?.unattempted_questions],
  ];

  return (
    <div className="ui-scope">
      <PageHeader
        title="Assessment Report"
        description="Your scores by assessment type. Select a bar to see that exam."
        actions={
          <FilterSelect id="report-type" label="Report type" value={selectedReportType} onChange={(e) => handleReportTypeChange(e.target.value)}>
            <option value="daily_quiz_reports">Daily-Quiz</option>
            <option value="weekly_quiz_reports">Weekly-Quiz</option>
            <option value="monthly_quiz_reports">Monthly-Quiz</option>
            <option value="final_exam_reports">Final Quiz</option>
          </FilterSelect>
        }
      />

      <Panel title={`${typeLabel(selectedReportType)} scores`} description={`${filteredReports.length} ${filteredReports.length === 1 ? "exam" : "exams"}`}>
        <div className="ui:relative ui:h-[300px] ui:p-4">
          {filteredReports.length ? (
            <Bar data={chartData} options={chartOptions} aria-label={`${typeLabel(selectedReportType)} scores chart`} role="img" />
          ) : (
            <div className="ui:grid ui:h-full ui:place-items-center"><EmptyState icon={BarChart3} title={`No ${typeLabel(selectedReportType)} reports yet.`} /></div>
          )}
        </div>
      </Panel>

      <div className="ui:mt-4 ui:grid ui:gap-4 ui:lg:grid-cols-2">
        <Panel title="Marks Overview" description={clickedExam ? `Exam : ${clickedExam}` : undefined}>
          <div className="ui:grid ui:gap-5 ui:p-5 ui:sm:grid-cols-[minmax(0,1fr)_200px]">
            <div className="ui:flex ui:flex-col ui:gap-4">
              <div className="ui:flex ui:items-center ui:gap-3 ui:rounded-control ui:bg-primary-soft ui:px-4 ui:py-3">
                <Target size={20} aria-hidden="true" className="ui:shrink-0 ui:text-primary-text" />
                <div>
                  <div className="ui:text-[12.5px] ui:font-medium ui:text-primary-text">Your Score</div>
                  <div className="ui-num ui:text-[22px] ui:font-semibold ui:leading-tight ui:text-fg">{examMarks?.employee_score || "N/A"}%</div>
                </div>
              </div>
              <dl className="ui:divide-y ui:divide-line ui:text-[13.5px]">
                {facts.map(([k, v]) => (
                  <div key={k} className="ui:flex ui:justify-between ui:gap-3 ui:py-2">
                    <dt className="ui:text-muted">{k}</dt>
                    <dd className="ui-num ui:font-semibold ui:text-fg">{v || "N/A"}</dd>
                  </div>
                ))}
              </dl>
              {examMarks?.certificate_url && (
                <a
                  href={`https://mechanzo.com${examMarks.certificate_url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui:inline-flex ui:h-9 ui:items-center ui:justify-center ui:gap-2 ui:self-start ui:rounded-control ui:bg-primary ui:px-3.5 ui:text-[13.5px] ui:font-medium ui:text-on-primary ui:no-underline ui:hover:bg-primary-hover"
                >
                  <Award size={16} aria-hidden="true" /> Download Certificate
                </a>
              )}
            </div>
            <div className="ui:relative ui:h-[220px]">
              <Pie data={pieChartData} options={pieOptions} role="img" aria-label="Correct, wrong and unattempted questions" />
            </div>
          </div>
        </Panel>

        <Panel title="Question-wise Feedback" description={examMarks?.questions_feedback?.length ? `${examMarks.questions_feedback.length} questions` : undefined}>
          {examMarks?.questions_feedback && examMarks.questions_feedback.length > 0 ? (
            <ol className="ui:max-h-[420px] ui:divide-y ui:divide-line ui:overflow-y-auto">
              {examMarks.questions_feedback.map((q, index) => (
                <li key={index} className="ui:flex ui:flex-col ui:gap-2 ui:px-5 ui:py-4 ui:text-[13.5px]">
                  <div className="ui:flex ui:items-start ui:justify-between ui:gap-3">
                    <p className="ui:text-fg"><span className="ui:font-semibold">Q{index + 1}:</span> {q.question}</p>
                    <Badge tone={q.is_correct ? "success" : "danger"} className="ui:shrink-0">{q.is_correct ? "✔ Correct" : "✘ Incorrect"}</Badge>
                  </div>
                  {q.question_image && (
                    <img src={q.question_image} alt={`Question ${index + 1}`} className="ui:max-h-[200px] ui:max-w-full ui:self-start ui:rounded-control ui:bg-white ui:object-contain" />
                  )}
                  <p>
                    <span className="ui:text-muted">Your Answer:</span>{" "}
                    <span className={`ui:font-semibold ${q.is_correct ? "ui:text-success-text" : "ui:text-danger-text"}`}>
                      {q.employee_answer || (q.employee_answer_image ? "" : "Not Answered")}
                    </span>
                  </p>
                  {q.employee_answer_image && (
                    <img src={q.employee_answer_image} alt="Your answer" className="ui:max-h-[120px] ui:max-w-full ui:self-start ui:rounded-control ui:bg-white ui:object-contain" />
                  )}
                  <p>
                    <span className="ui:text-muted">Correct Answer:</span> <span className="ui:font-medium ui:text-fg">{q.correct_answer}</span>
                  </p>
                  {q.correct_answer_image && (
                    <img src={q.correct_answer_image} alt="Correct answer" className="ui:max-h-[120px] ui:max-w-full ui:self-start ui:rounded-control ui:bg-white ui:object-contain" />
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No question feedback available." />
          )}
        </Panel>
      </div>
    </div>
  );
};

export default AssessmentReport;