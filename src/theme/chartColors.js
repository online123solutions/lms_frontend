import { useTheme } from "./theme";

// Chart.js draws on canvas, so it needs literal colours per theme.
const PALETTES = {
  light: { primary: "#4F46E5", primaryHover: "#4338CA", primarySoft: "#C7D2FE", success: "#16A34A", warning: "#D97706", danger: "#DC2626", text: "#0F172A", muted: "#64748B", grid: "#E2E8F0", surface: "#FFFFFF" },
  dark: { primary: "#818CF8", primaryHover: "#A5B4FC", primarySoft: "#3730A3", success: "#22C55E", warning: "#F59E0B", danger: "#EF4444", text: "#F8FAFC", muted: "#94A3B8", grid: "#263449", surface: "#172033" },
};

export function useChartColors() {
  const [, resolved] = useTheme();
  return PALETTES[resolved] || PALETTES.light;
}

/** Shared Chart.js option fragments for a consistent look. */
export function baseChartOptions(c) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", align: "end", labels: { color: c.muted, boxWidth: 8, boxHeight: 8, usePointStyle: true, font: { family: "Inter", size: 12 } } },
      tooltip: { backgroundColor: c.text, titleColor: c.surface, bodyColor: c.surface, titleFont: { family: "Inter", weight: "600" }, bodyFont: { family: "Inter" }, padding: 10, cornerRadius: 8, displayColors: false },
    },
    scales: {
      x: { grid: { display: false }, border: { color: c.grid }, ticks: { color: c.muted, maxRotation: 0, autoSkip: true, font: { family: "Inter", size: 11 } } },
      y: { border: { display: false }, grid: { color: c.grid }, ticks: { color: c.muted, font: { family: "Inter", size: 11 } } },
    },
  };
}
