import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  Search, Menu, Bell, LifeBuoy, Sun, Moon, Monitor, ChevronDown, ChevronRight,
  LogOut, UserRound, KeyRound, Check, X,
  CornerDownLeft, TriangleAlert,
} from "lucide-react";
import { groupMenu, iconFor, REDESIGNED_KEYS } from "./navConfig";
import { usePopover } from "./usePopover";
import { useTheme } from "../../theme/theme";
import logoLight from "../../assets/logo3.png";
import logoDark from "../../assets/logo4.png";
import steelStudyLogo from "../../assets/steelstudy-logo.png";
import structuresMark from "../../assets/sol-mark-white.png";

const RAIL_W = 88;

const iconBtn =
  "ui:relative ui:grid ui:size-9 ui:place-items-center ui:rounded-control ui:text-muted ui:transition-colors ui:hover:bg-hover ui:hover:text-fg";
/* Same button for use on a saturated brand field (sign-in page) */
const iconBtnOnDark =
  "ui:relative ui:grid ui:size-9 ui:place-items-center ui:rounded-control ui:text-white ui:ring-1 ui:ring-white/25 ui:transition-colors ui:hover:bg-white/12 ui:focus-visible:outline-none ui:focus-visible:ring-2 ui:focus-visible:ring-white/70";

/* ------------------------------------------------------------------ */
/* Sidebar                                                             */
/* ------------------------------------------------------------------ */
// A tabbed group (e.g. Reports) shows as one rail item that opens its first screen.
function railItems(group) {
  if (!group.asTabs || group.items.length < 2) return group.items;
  return [{ key: group.items[0].key, label: group.label, icon: group.icon, keys: group.items.map((i) => i.key) }];
}

function SectionTabs({ group, activeKey, onSelect }) {
  return (
    <nav aria-label={group.label} className="ui-scope ui:-mt-1 ui:mb-6 ui:flex ui:gap-1 ui:overflow-x-auto ui:border-b ui:border-line">
      {group.items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            aria-current={active ? "page" : undefined}
            className={`ui:-mb-px ui:shrink-0 ui:whitespace-nowrap ui:border-b-2 ui:px-3.5 ui:py-2.5 ui:text-[14px] ui:transition-colors ${
              active ? "ui:border-primary ui:font-semibold ui:text-primary-text" : "ui:border-transparent ui:font-medium ui:text-muted ui:hover:border-line-strong ui:hover:text-fg"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

function Sidebar({ groups, activeKey, onSelect, badges, mobileOpen }) {
  return (
    <aside
      className={`ui:fixed ui:inset-y-0 ui:left-0 ui:z-[2000] ui:flex ui:flex-col ui:bg-rail ui:transition-transform ui:duration-300 ui:ease-out-quart ui:md:translate-x-0 ${
        mobileOpen ? "ui:translate-x-0 ui:shadow-modal" : "ui:-translate-x-full"
      }`}
      style={{ width: RAIL_W }}
      aria-label="Main navigation"
    >
      {/* Brand mark */}
      <div className="ui:grid ui:h-14 ui:shrink-0 ui:place-items-center ui:border-b ui:border-rail-line">
        <img src={structuresMark} alt="Structures Online" className="ui:size-9" />
      </div>

      {/* Navigation */}
      <nav className="ui:flex-1 ui:overflow-hidden ui:py-1.5">
        {groups.map((group, gi) => (
          <div key={group.label}>
            {gi > 0 && <div className="ui:mx-4 ui:my-1 ui:h-px ui:bg-rail-line" aria-hidden="true" />}
            <ul className="ui:flex ui:flex-col" aria-label={group.label}>
              {railItems(group).map((item) => {
                const Icon = iconFor(item.icon);
                const active = item.keys ? item.keys.includes(activeKey) : activeKey === item.key;
                const badge = badges?.[item.key] || 0;
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => onSelect(item.key)}
                      aria-current={active ? "page" : undefined}
                      title={item.label}
                      className={`ui:relative ui:flex ui:w-full ui:flex-col ui:items-center ui:gap-1 ui:px-1.5 ui:py-2 ui:text-center ui:[@media(max-height:780px)]:gap-0.5 ui:[@media(max-height:780px)]:py-1.5 ui:transition-colors ui:duration-150 ui:focus-visible:outline-none ui:focus-visible:ring-2 ui:focus-visible:ring-inset ui:focus-visible:ring-white/70 ${
                        active ? "ui:bg-white/12 ui:text-white" : "ui:text-white/65 ui:hover:bg-white/6 ui:hover:text-white"
                      }`}
                    >
                      {active && <span className="ui:absolute ui:inset-y-0 ui:left-0 ui:w-[3px] ui:bg-[#7FA6E6]" aria-hidden="true" />}
                      <span className="ui:relative">
                        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                        {badge > 0 && (
                          <span aria-hidden="true" className="ui-num ui:absolute ui:-right-2.5 ui:-top-1.5 ui:min-w-4 ui:rounded-full ui:bg-[#EF4444] ui:px-1 ui:text-[10px] ui:font-semibold ui:leading-4 ui:text-white">
                            {badge > 99 ? "99+" : badge}
                          </span>
                        )}
                      </span>
                      <span className={`ui:line-clamp-2 ui:text-[11px] ui:leading-tight ui:[@media(max-height:680px)]:sr-only ${active ? "ui:font-semibold" : "ui:font-medium"}`}>
                        {item.label}
                        {badge > 0 && <span className="visually-hidden">{`, ${badge} unread`}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Header widgets                                                      */
/* ------------------------------------------------------------------ */
const THEME_OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

export function ThemeMenu({ preference, resolved, onChange, onDark = false }) {
  const { open, setOpen, ref } = usePopover();
  const CurrentIcon = resolved === "dark" ? Moon : Sun;
  return (
    <div className="ui:relative" ref={ref}>
      <button type="button" className={onDark ? iconBtnOnDark : iconBtn} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Theme" title="Theme">
        <CurrentIcon size={18} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="ui-pop ui:absolute ui:right-0 ui:top-11 ui:z-50 ui:w-40 ui:rounded-control ui:border ui:border-line ui:bg-surface ui:p-1 ui:shadow-pop">
          {THEME_OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={preference === value}
              onClick={() => { onChange(value); setOpen(false); }}
              className="ui:flex ui:w-full ui:items-center ui:gap-2.5 ui:rounded-[6px] ui:px-2.5 ui:py-1.5 ui:text-[13px] ui:hover:bg-hover"
            >
              <Icon size={15} className="ui:text-muted" aria-hidden="true" />
              <span className="ui:flex-1">{label}</span>
              {preference === value && <Check size={14} className="ui:text-primary" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserMenu({ user, roleLabel, onProfile, onChangePassword, onLogout }) {
  const { open, setOpen, ref } = usePopover();
  const name = user?.name || "User";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "U";
  const item = "ui:flex ui:w-full ui:items-center ui:gap-2.5 ui:rounded-[6px] ui:px-2.5 ui:py-1.5 ui:text-[13px] ui:hover:bg-hover";
  return (
    <div className="ui:relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu: ${name}`}
        className="ui:flex ui:h-9 ui:items-center ui:gap-2 ui:rounded-control ui:pl-1 ui:pr-1.5 ui:hover:bg-hover ui:sm:pr-2"
      >
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="ui:size-7 ui:rounded-full ui:object-cover" />
        ) : (
          <span className="ui:grid ui:size-7 ui:place-items-center ui:rounded-full ui:bg-primary ui:text-[11px] ui:font-semibold ui:text-on-primary" aria-hidden="true">
            {initials}
          </span>
        )}
        <span className="ui:hidden ui:max-w-36 ui:truncate ui:text-[13px] ui:font-medium ui:lg:block">{name}</span>
        <ChevronDown size={14} className="ui:hidden ui:text-muted ui:sm:block" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="ui-pop ui:absolute ui:right-0 ui:top-11 ui:z-50 ui:w-60 ui:rounded-control ui:border ui:border-line ui:bg-surface ui:p-1 ui:shadow-pop">
          <div className="ui:border-b ui:border-line ui:px-2.5 ui:pb-2.5 ui:pt-2">
            <div className="ui:truncate ui:text-[13px] ui:font-semibold">{name}</div>
            <div className="ui:truncate ui:text-[12px] ui:text-muted">{user?.subtitle || roleLabel}</div>
          </div>
          <div className="ui:py-1">
            <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onProfile(); }}>
              <UserRound size={15} className="ui:text-muted" aria-hidden="true" /> Profile
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onChangePassword(); }}>
              <KeyRound size={15} className="ui:text-muted" aria-hidden="true" /> Change Password
            </button>
          </div>
          <div className="ui:border-t ui:border-line ui:pt-1">
            <button type="button" role="menuitem" className={`${item} ui:text-danger-text`} onClick={() => { setOpen(false); onLogout(); }}>
              <LogOut size={15} aria-hidden="true" /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* Command palette: jump to any page in the role's navigation. */
function CommandPalette({ open, onClose, items, onSelect }) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)) : items;
  }, [items, query]);

  if (!open) return null;

  const choose = (item) => {
    onClose();
    item.run();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && results[index]) { e.preventDefault(); choose(results[index]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  return (
    <div className="ui-scope ui-fade ui:fixed ui:inset-0 ui:z-[3000] ui:flex ui:items-start ui:justify-center ui:bg-overlay ui:px-4 ui:pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search pages"
        className="ui-pop ui:w-full ui:max-w-lg ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:shadow-modal"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="ui:flex ui:items-center ui:gap-3 ui:border-b ui:border-line ui:px-4">
          <Search size={17} className="ui:text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
            onKeyDown={onKeyDown}
            placeholder="Search pages and actions…"
            className="ui:h-12 ui:flex-1 ui:bg-transparent ui:text-[14px] ui:outline-none ui:placeholder:text-muted"
            aria-label="Search pages and actions"
          />
          <kbd className="ui:rounded-[4px] ui:border ui:border-line ui:bg-subtle ui:px-1.5 ui:font-sans ui:text-[11px] ui:text-muted">Esc</kbd>
        </div>
        <ul className="ui-scroll ui:max-h-80 ui:overflow-y-auto ui:p-1.5" role="listbox">
          {results.length === 0 && <li className="ui:px-3 ui:py-6 ui:text-center ui:text-[13px] ui:text-muted">No matches for “{query}”</li>}
          {results.map((item, i) => {
            const Icon = item.Icon;
            return (
              <li key={item.id} role="option" aria-selected={i === index}>
                <button
                  type="button"
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => choose(item)}
                  className={`ui:flex ui:w-full ui:items-center ui:gap-3 ui:rounded-[6px] ui:px-3 ui:py-2 ui:text-[13.5px] ${i === index ? "ui:bg-hover" : ""}`}
                >
                  <Icon size={16} className="ui:text-muted" aria-hidden="true" />
                  <span className="ui:flex-1 ui:text-left">{item.label}</span>
                  <span className="ui:text-[12px] ui:text-muted">{item.group}</span>
                  {i === index && <CornerDownLeft size={13} className="ui:text-muted" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AppShell                                                            */
/* ------------------------------------------------------------------ */
export default function AppShell({
  roleLabel,
  menu,
  activeKey,
  onSelect,
  badges,
  user,
  onProfile,
  onChangePassword,
  onLogout,
  mobileOpen,
  onMobileOpenChange,
  isMobile,
  helpKey,
  extraTitles,
  loading,
  error,
  children,
}) {
  const [preference, resolved, setPreference] = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const groups = useMemo(() => groupMenu(menu), [menu]);

  const hasNotifications = menu.some((m) => m.key === "notifications");
  const notifCount = badges?.notifications || 0;
  const current = menu.find((m) => m.key === activeKey);
  const currentLabel = current?.label || extraTitles?.[activeKey] || "";
  const groupLabel = groups.find((g) => g.items.some((i) => i.key === activeKey))?.label;
  const currentGroup = groupLabel && groupLabel !== "Overview" ? groupLabel : null;
  const tabGroup = groups.find((g) => g.asTabs && g.items.length > 1 && g.items.some((i) => i.key === activeKey));
  const isRedesigned = REDESIGNED_KEYS.includes(`${roleLabel.toLowerCase()}:${activeKey}`);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const paletteItems = useMemo(
    () => [
      ...groups.flatMap((g) =>
        g.items.map((m) => ({ id: m.key, label: m.label, group: g.label, Icon: iconFor(m.icon), run: () => onSelect(m.key) }))
      ),
      { id: "__profile", label: "Profile", group: "Account", Icon: UserRound, run: onProfile },
      { id: "__password", label: "Change Password", group: "Account", Icon: KeyRound, run: onChangePassword },
      ...THEME_OPTIONS.map((t) => ({ id: `__theme-${t.value}`, label: `${t.label} theme`, group: "Appearance", Icon: t.Icon, run: () => setPreference(t.value) })),
      { id: "__logout", label: "Logout", group: "Account", Icon: LogOut, run: onLogout },
    ],
    [groups, onSelect, onProfile, onChangePassword, onLogout, setPreference]
  );

  const sidebarWidth = isMobile ? 0 : RAIL_W;

  return (
    <div className="ui:min-h-screen ui:bg-canvas">
      <div className="ui-scope">
        {mobileOpen && (
          <div className="ui-fade ui:fixed ui:inset-0 ui:z-[1950] ui:bg-overlay ui:md:hidden" onClick={() => onMobileOpenChange(false)} aria-hidden="true" />
        )}
        <Sidebar
          groups={groups}
          activeKey={activeKey}
          onSelect={onSelect}
          badges={badges}
          mobileOpen={mobileOpen}
        />
      </div>

      <div className="ui:flex ui:min-h-screen ui:flex-col ui:transition-[padding] ui:duration-300 ui:ease-out-quart" style={{ paddingLeft: sidebarWidth }}>
        {/* Header */}
        <header className="ui-scope ui:sticky ui:top-0 ui:z-[1500] ui:flex ui:h-14 ui:shrink-0 ui:items-center ui:gap-2 ui:border-b ui:border-line ui:bg-canvas ui:px-3 ui:md:px-6">
          <button type="button" className={`${iconBtn} ui:md:hidden`} onClick={() => onMobileOpenChange(true)} aria-label="Open menu" aria-expanded={mobileOpen}>
            <Menu size={19} aria-hidden="true" />
          </button>

          <img src={resolved === "dark" ? logoDark : logoLight} alt="Structures Online" className="ui:hidden ui:h-5 ui:w-auto ui:shrink-0 ui:xl:block" />
          <span className="ui:mx-2 ui:hidden ui:h-6 ui:w-px ui:bg-line ui:xl:block" aria-hidden="true" />
          <img src={steelStudyLogo} alt="steel.study" className="ui:h-9 ui:w-auto ui:shrink-0" />
          <span className="ui:mx-2 ui:hidden ui:h-6 ui:w-px ui:bg-line ui:sm:block" aria-hidden="true" />

          <nav aria-label="Breadcrumb" className="ui:flex ui:min-w-0 ui:items-center ui:gap-1.5 ui:text-[13.5px]">
            <span className="ui:hidden ui:text-muted ui:sm:inline">{roleLabel}</span>
            {currentGroup && (
              <>
                <ChevronRight size={14} className="ui:hidden ui:text-muted ui:sm:block" aria-hidden="true" />
                <span className="ui:hidden ui:text-muted ui:md:inline">{currentGroup}</span>
              </>
            )}
            {currentLabel && (
              <>
                <ChevronRight size={14} className="ui:hidden ui:text-muted ui:sm:block" aria-hidden="true" />
                <span className="ui:truncate ui:font-semibold" aria-current="page">{currentLabel}</span>
              </>
            )}
          </nav>

          <div className="ui:ml-auto ui:flex ui:items-center ui:gap-1">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="ui:mr-1 ui:hidden ui:h-9 ui:w-60 ui:items-center ui:gap-2 ui:rounded-control ui:border ui:border-line ui:bg-surface ui:px-3 ui:text-[13px] ui:text-muted ui:transition-colors ui:hover:border-line-strong ui:lg:flex"
            >
              <Search size={15} aria-hidden="true" />
              <span className="ui:flex-1 ui:text-left">Search…</span>
              <kbd className="ui:rounded-[4px] ui:border ui:border-line ui:bg-subtle ui:px-1.5 ui:font-sans ui:text-[11px] ui:text-muted">Ctrl K</kbd>
            </button>
            <button type="button" className={`${iconBtn} ui:lg:hidden`} onClick={() => setPaletteOpen(true)} aria-label="Search">
              <Search size={18} aria-hidden="true" />
            </button>

            {hasNotifications && (
              <button
                type="button"
                className={iconBtn}
                onClick={() => onSelect("notifications")}
                aria-label={notifCount ? `Notifications, ${notifCount} unread` : "Notifications"}
                title="Notifications"
              >
                <Bell size={18} aria-hidden="true" />
                {notifCount > 0 && (
                  <span className="ui-num ui:absolute ui:right-0.5 ui:top-0.5 ui:min-w-4 ui:rounded-full ui:bg-danger ui:px-1 ui:text-center ui:text-[10px] ui:font-semibold ui:leading-4 ui:text-white">
                    {notifCount > 9 ? "9+" : notifCount}
                  </span>
                )}
              </button>
            )}

            {helpKey && menu.some((m) => m.key === helpKey) && (
              <button type="button" className={`${iconBtn} ui:hidden ui:sm:grid`} onClick={() => onSelect(helpKey)} aria-label="Help: SOPs and Standard Library" title="Help: SOPs and Standard Library">
                <LifeBuoy size={18} aria-hidden="true" />
              </button>
            )}

            <ThemeMenu preference={preference} resolved={resolved} onChange={setPreference} />
            <span className="ui:mx-1 ui:h-6 ui:w-px ui:bg-line" aria-hidden="true" />
            <UserMenu user={user} roleLabel={roleLabel} onProfile={onProfile} onChangePassword={onChangePassword} onLogout={onLogout} />
          </div>
        </header>

        {/* Content */}
        <main className="app-main ui:min-w-0 ui:flex-1">
          <div className="ui:mx-auto ui:w-full ui:max-w-[1440px] ui:px-4 ui:py-5 ui:md:px-8 ui:md:py-7">
            {tabGroup && <SectionTabs group={tabGroup} activeKey={activeKey} onSelect={onSelect} />}
            {error && (
              <div role="alert" className="ui-scope ui:mb-5 ui:flex ui:items-start ui:gap-3 ui:rounded-panel ui:border ui:border-danger/30 ui:bg-danger-soft ui:px-4 ui:py-3 ui:text-[14px] ui:text-danger-text">
                <TriangleAlert size={18} className="ui:mt-px" aria-hidden="true" />
                <span className="ui:flex-1">{error}</span>
              </div>
            )}
            {loading ? (
              <div role="status" aria-label="Loading" className="ui:flex ui:flex-col ui:gap-4">
                <div className="ui-skeleton ui:h-8 ui:w-64" />
                <div className="ui:grid ui:gap-4 ui:sm:grid-cols-2 ui:lg:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => <div key={i} className="ui-skeleton ui:h-24" />)}
                </div>
                <div className="ui-skeleton ui:h-72" />
              </div>
            ) : isRedesigned ? (
              children
            ) : (
              // Modules not yet redesigned keep their light styling, shown as a light sheet in dark mode.
              <div className="legacy-island" data-theme="light" data-bs-theme="light">
                {children}
              </div>
            )}
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} onSelect={onSelect} />
    </div>
  );
}

const fn = PropTypes.func;
AppShell.propTypes = {
  roleLabel: PropTypes.string.isRequired,
  menu: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: PropTypes.string, icon: PropTypes.string })).isRequired,
  activeKey: PropTypes.string,
  onSelect: fn.isRequired,
  badges: PropTypes.object,
  user: PropTypes.shape({ name: PropTypes.string, subtitle: PropTypes.string, avatarUrl: PropTypes.string }),
  onProfile: fn.isRequired,
  onChangePassword: fn.isRequired,
  onLogout: fn.isRequired,
  collapsed: PropTypes.bool,
  onToggleCollapse: fn,
  mobileOpen: PropTypes.bool,
  onMobileOpenChange: fn.isRequired,
  isMobile: PropTypes.bool,
  helpKey: PropTypes.string,
  extraTitles: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.node,
  children: PropTypes.node,
};
SectionTabs.propTypes = { group: PropTypes.object.isRequired, activeKey: PropTypes.string, onSelect: fn.isRequired };
Sidebar.propTypes = {
  groups: PropTypes.array.isRequired, activeKey: PropTypes.string, onSelect: fn.isRequired, badges: PropTypes.object,
  mobileOpen: PropTypes.bool,
};
ThemeMenu.propTypes = { preference: PropTypes.string, resolved: PropTypes.string, onChange: fn.isRequired, onDark: PropTypes.bool };
UserMenu.propTypes = { user: PropTypes.object, roleLabel: PropTypes.string, onProfile: fn.isRequired, onChangePassword: fn.isRequired, onLogout: fn.isRequired };
CommandPalette.propTypes = { open: PropTypes.bool, onClose: fn.isRequired, items: PropTypes.array.isRequired, onSelect: fn };
