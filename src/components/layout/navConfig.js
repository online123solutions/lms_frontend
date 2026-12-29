import {
  LayoutDashboard, BookOpen, Map, CalendarCheck, ClipboardCheck, LineChart, Bell,
  MessagesSquare, History, FileText, BarChart3, ListChecks, FileBarChart, Users,
  ListTodo, MessageSquareText, Upload, Network, BookMarked, CircleDot,
} from "lucide-react";

// Legacy Bootstrap-icon names used in each dashboard's MENU -> Lucide icons.
export const ICONS = {
  "bi-house": LayoutDashboard,
  "bi-book": BookOpen,
  "bi-calendar": Map,
  "bi-calendar-check": CalendarCheck,
  "bi-question-circle": ClipboardCheck,
  "bi-graph-up": LineChart,
  "bi-bell": Bell,
  "bi-chat-left-text": MessagesSquare,
  "bi-clock-history": History,
  "bi-file-earmark-text": FileText,
  "bi-bar-chart": BarChart3,
  "bi-bar-chart-line": BarChart3,
  "bi-list-check": ListChecks,
  "bi-file-earmark-bar-graph": FileBarChart,
  "bi-people": Users,
  "bi-journal-check": BookMarked,
  "bi-ui-checks": ListTodo,
  "bi-chat-dots": MessageSquareText,
  "bi-upload": Upload,
  "bi-diagram-3": Network,
};

export const iconFor = (name) => ICONS[name] || CircleDot;

// Logical grouping of every menu key across the four roles. Order inside a
// group follows the role's own MENU order; unknown keys fall into "More".
export const GROUPS = [
  { label: "Overview", keys: ["dashboard"] },
  { label: "Learning", keys: ["subjects", "curriculum", "macroplanner", "macroPlanner", "microplanner", "microPlanner", "quizzes", "tasks", "taskReviews"] },
  // Shown as one "Reports" rail item; its screens become sub-tabs on the page.
  { label: "Reports", keys: ["report", "assessment", "assessmentReport", "courseProgress", "trainerProgress", "progress", "loginActivity"], asTabs: true, icon: "bi-file-earmark-bar-graph" },
  { label: "People", keys: ["trainees", "userImport", "trainerBranches"] },
  { label: "Communication", keys: ["notifications", "queries", "feedback"] },
  { label: "Resources", keys: ["sops"] },
];

export function groupMenu(menu) {
  const known = new Set(GROUPS.flatMap((g) => g.keys));
  const groups = GROUPS.map((g) => ({
    label: g.label,
    asTabs: Boolean(g.asTabs),
    icon: g.icon,
    items: menu.filter((m) => g.keys.includes(m.key)),
  })).filter((g) => g.items.length);
  const rest = menu.filter((m) => !known.has(m.key));
  if (rest.length) groups.push({ label: "More", items: rest });
  return groups;
}

// "<role>:<content key>" for screens built on the new design system (full light +
// dark support). Anything else renders inside a light "legacy island" until
// its module is redesigned.
export const REDESIGNED_KEYS = [
  "trainee:dashboard",
  "employee:dashboard",
  "admin:dashboard",
  "trainer:dashboard",
  "trainee:subjects",
  "employee:subjects",
  "admin:curriculum",
  "trainer:curriculum",
  "trainee:macroplanner",
  "trainee:microplanner",
  "employee:macroplanner",
  "employee:microplanner",
  "admin:macroPlanner",
  "admin:microPlanner",
  "trainer:macroPlanner",
  "trainer:microPlanner",
  "trainer:trainees",
  "admin:trainees",
  "admin:userImport",
  "admin:trainerBranches",
  "trainee:quizzes",
  "employee:quizzes",
  "trainee:assessment",
  "employee:assessment",
  "admin:assessmentReport",
  "trainer:assessmentReport",
  "admin:quizzes",
  "trainee:loginActivity",
  "employee:loginActivity",
  "trainee:progress",
  "employee:progress",
  "admin:report",
  "trainer:report",
  "admin:courseProgress",
  "trainer:trainerProgress",
  "trainee:notifications",
  "employee:notifications",
  "trainer:notifications",
  "admin:notifications",
  "trainee:queries",
  "employee:queries",
  "trainer:queries",
  "trainee:sops",
  "employee:sops",
  "trainer:sops",
  "admin:sops",
  "trainee:tasks",
  "trainer:taskReviews",
  "admin:feedback",
  "trainee:profile",
  "trainer:profile",
];
