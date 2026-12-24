import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { fetchEmployeeLoginActivity } from "../../api/employeeAPIservice";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { LogIn, CalendarCheck } from "lucide-react";
import { PageHeader, Panel, Skeleton, InlineError, KpiStrip, KpiCell } from "../../components/ui";
import { FilterSelect } from "../../components/ui/DataTable";
import { useChartColors, baseChartOptions } from "../../theme/chartColors";
import "../../utils/css/Trainee CSS/TraineeNotification.css"; // For login-activity styles

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const EmployeeLoginActivity = ({ setActiveContent }) => {
  const [loginData, setLoginData] = useState([]);
  const [employeeProfile, setemployeeProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [availableYears, setAvailableYears] = useState([]);
  const [availableMonths, setAvailableMonths] = useState([]);
  const c = useChartColors();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const result = await fetchEmployeeLoginActivity();
        if (result.success) {
          const summary = result.data.login_summary;

          // Extract unique years and months from the login summary
          const years = [...new Set(summary.map((entry) => new Date(entry.date).getFullYear()))];
          setAvailableYears(years);

          setemployeeProfile(result.data.trainee_profile);
          setLoginData(summary);

          // Set the most recent year and month as default
          if (years.length > 0) {
            const recentYear = Math.max(...years);
            setSelectedYear(recentYear);

            const months = [
              ...new Set(
                summary
                  .filter((entry) => new Date(entry.date).getFullYear() === recentYear)
                  .map((entry) => new Date(entry.date).getMonth())
              ),
            ];
            setAvailableMonths(months);
            if (months.length > 0) {
              const recentMonth = Math.max(...months);
              setSelectedMonth(recentMonth);
            }
          }
        } else {
          setError(result.error || "Failed to fetch login activity.");
        }
      } catch (err) {
        setError("An error occurred while fetching login activity.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (selectedYear) {
      // Extract unique months for the selected year
      const months = [
        ...new Set(
          loginData
            .filter((entry) => new Date(entry.date).getFullYear() === selectedYear)
            .map((entry) => new Date(entry.date).getMonth())
        ),
      ];
      setAvailableMonths(months);
      if (!months.includes(selectedMonth)) {
        setSelectedMonth(months[0]); // Reset to the first available month if the current month is invalid
      }
    }
  }, [selectedYear, loginData]);

  const getBarChartData = () => {
    if (!selectedYear || selectedMonth === null) return { labels: [], datasets: [] };

    // Get the number of days in the selected month
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

    // Initialize an array with 0 login counts for each day of the month
    const dailyLogins = Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      login_count: 0,
    }));

    // Populate the dailyLogins array with actual login data
    loginData
      .filter(
        (entry) =>
          new Date(entry.date).getFullYear() === selectedYear &&
          new Date(entry.date).getMonth() === selectedMonth
      )
      .forEach((entry) => {
        const day = new Date(entry.date).getDate();
        dailyLogins[day - 1].login_count = entry.login_count;
      });

    // Prepare data for the bar chart
    const labels = dailyLogins.map((entry) => entry.day);
    const data = dailyLogins.map((entry) => entry.login_count);

    return {
      labels,
      datasets: [
        {
          label: "Login Count",
          data,
          backgroundColor: c.primary,
          hoverBackgroundColor: c.primaryHover,
          borderRadius: 4,
          maxBarThickness: 18,
        },
      ],
    };
  };

  const base = baseChartOptions(c);
  const barChartOptions = {
    ...base,
    plugins: {
      ...base.plugins,
      legend: {
        display: false,
      },
      tooltip: {
        ...base.plugins.tooltip,
        callbacks: {
          label: function (context) {
            return `${context.raw} logins`;
          },
        },
      },
    },
    scales: {
      x: { ...base.scales.x, ticks: { ...base.scales.x.ticks, autoSkip: true, maxRotation: 0 } },
      y: { ...base.scales.y, beginAtZero: true, ticks: { ...base.scales.y.ticks, precision: 0 } },
    },
  };

  if (loading) {
    return (
      <div className="ui-scope">
        <PageHeader title="Login Activity" />
        <Skeleton className="ui:h-[380px]" />
      </div>
    );
  }
  if (error) return <div className="ui-scope"><PageHeader title="Login Activity" /><InlineError>{error}</InlineError></div>;

  const chart = getBarChartData();
  const monthTotal = (chart.datasets[0]?.data || []).reduce((a, n) => a + (Number(n) || 0), 0);
  const activeDays = (chart.datasets[0]?.data || []).filter((n) => Number(n) > 0).length;
  const monthName = selectedMonth === "" || selectedMonth === undefined || selectedMonth === null ? "" : new Date(0, selectedMonth).toLocaleString("default", { month: "long" });

  return (
    <div className="ui-scope">
      <PageHeader
        title="Login Activity"
        description="How often you signed in, day by day."
        actions={
          <>
            <FilterSelect id="login-year" label="Year" className="ui:sm:w-32" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}>
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect id="login-month" label="Month" className="ui:sm:w-40" value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))} disabled={!selectedYear}>
              {availableMonths.map((month) => (
                <option key={month} value={month}>
                  {new Date(0, month).toLocaleString("default", { month: "long" })}
                </option>
              ))}
            </FilterSelect>
          </>
        }
      />

      <div className="ui:grid ui:gap-4 ui:lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="ui:flex ui:flex-col ui:gap-4">
          {employeeProfile && (
            <Panel title="Employee Profile">
              <dl className="ui:divide-y ui:divide-line ui:px-5 ui:text-[13.5px]">
                <div className="ui:flex ui:justify-between ui:gap-3 ui:py-3"><dt className="ui:text-muted">Name:</dt><dd className="ui:font-medium ui:text-fg">{employeeProfile.name}</dd></div>
                <div className="ui:flex ui:justify-between ui:gap-3 ui:py-3"><dt className="ui:text-muted">Department:</dt><dd className="ui:font-medium ui:text-fg">{employeeProfile.department}</dd></div>
              </dl>
            </Panel>
          )}
          <KpiStrip className="ui:grid-cols-2 ui:lg:grid-cols-1">
            <KpiCell icon={LogIn} label={monthName ? `Logins in ${monthName}` : "Logins"} value={monthTotal} />
            <KpiCell icon={CalendarCheck} label="Active days" value={activeDays} />
          </KpiStrip>
        </div>

        <Panel title="Login Trends" description={monthName && selectedYear ? `${monthName} ${selectedYear}` : undefined}>
          <div className="ui:h-[300px] ui:p-4">
            <Bar data={chart} options={barChartOptions} role="img" aria-label="Logins per day" />
          </div>
        </Panel>
      </div>
    </div>
  );
};

EmployeeLoginActivity.propTypes = {
  setActiveContent: PropTypes.func.isRequired, // Ensure setActiveContent is passed
};

export default EmployeeLoginActivity;
