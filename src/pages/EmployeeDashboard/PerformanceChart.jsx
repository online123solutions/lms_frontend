import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import { useState, useEffect } from "react";
import { fetchEmployeeDashboard } from "../../api/employeeAPIservice";
import { Dropdown } from "react-bootstrap";
import { useChartColors, baseChartOptions } from "../../theme/chartColors";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const PerformanceChart = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedReportType, setSelectedReportType] = useState("daily_quiz_reports");

  const typeLabel = (type) => {
    switch (type) {
      case "daily_quiz_reports": return "Daily-Quiz";
      case "weekly_quiz_reports": return "Weekly-Quiz";
      case "monthly_quiz_reports": return "Monthly-Quiz";
      case "final_exam_reports": return "Final Quiz";
      default: return "";
    }
  };

  const handleReportTypeChange = (type) => setSelectedReportType(type);
  const colors = useChartColors();

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const response = await fetchEmployeeDashboard(localStorage.getItem("username"));
        if (response.success) {
          setDashboardData(response.data);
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

  if (loading) return <p className="ui:px-5 ui:py-8 ui:text-[13px] ui:text-muted">Loading...</p>;
  if (error) return <div role="alert" className="ui:px-5 ui:py-8 ui:text-[13px] ui:text-danger-text">{error}</div>;
  if (!dashboardData || Object.keys(dashboardData).length === 0) {
    return <div className="ui:px-5 ui:py-8 ui:text-center ui:text-[13px] ui:text-muted">No data is available for the student.</div>;
  }

  const filteredReports = dashboardData[selectedReportType] || [];
  const chartLabels = filteredReports.map((report) => `${typeLabel(selectedReportType)} ${report.id}`);
  const studentMarks = filteredReports.map((report) => report.your_result?.score || 0);
  const averageMarks = filteredReports.map((report) => report.average_score || 0);
  const highestMarks = filteredReports.map((report) => report.highest_score || 10);

  const chartData = {
    labels: chartLabels,
    datasets: [
      { label: "Student Marks", data: studentMarks, backgroundColor: colors.primary, hoverBackgroundColor: colors.primaryHover || colors.primary, borderRadius: 6, maxBarThickness: 34 },
      // { label: "Average Marks", data: averageMarks, backgroundColor: "rgba(153, 102, 255, 0.8)" },
      // { label: "Highest Marks", data: highestMarks, backgroundColor: "rgba(255, 159, 64, 0.8)" },
    ],
  };

  const base = baseChartOptions(colors);
  const chartOptions = {
    ...base,
    plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, mode: "index", intersect: false } },
    scales: { ...base.scales, y: { ...base.scales.y, beginAtZero: true, max: 100 } },
  };

  return (
    <div className="ui:relative ui:p-5">
      {/* Chart Dropdown */}
      <div className="ui:mb-3 ui:flex ui:justify-end">
        <Dropdown align="end">
          <Dropdown.Toggle variant="light" size="sm" id="dropdown-basic" className="ui:min-w-[120px]">
            {typeLabel(selectedReportType)}
          </Dropdown.Toggle>
          <Dropdown.Menu>
              <Dropdown.Item onClick={() => handleReportTypeChange("daily_quiz_reports")}>Daily-Quiz</Dropdown.Item>
              <Dropdown.Item onClick={() => handleReportTypeChange("weekly_quiz_reports")}>Weekly-Quiz</Dropdown.Item>
              <Dropdown.Item onClick={() => handleReportTypeChange("monthly_quiz_reports")}>Monthly-Quiz</Dropdown.Item>
              <Dropdown.Item onClick={() => handleReportTypeChange("final_exam_reports")}>Final Quiz</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>

      {/* Chart Wrapper */}
      <div className="ui:h-[280px] ui:w-full">
        <Bar data={chartData} options={chartOptions} />
      </div>
    </div>
  );
};

export default PerformanceChart;
