// src/pages/EmployeeNotificationsPage.jsx
import { useEffect, useMemo, useState } from "react";
import NotificationList from "../../Components/Notification";
import { RefreshCw } from "lucide-react";
import { PageHeader, Button as UiButton, Skeleton } from "../../components/ui";
import {
  fetchEmployeeNotifications, 
  markNotificationRead,        
} from "../../api/employeeAPIservice";
import "../../utils/css/Trainee CSS/TraineeNotification.css";

function Toolbar({ unreadOnly, setUnreadOnly, onRefresh }) {
  const tab = (active) =>
    `ui:h-8 ui:rounded-[7px] ui:px-3.5 ui:text-[13px] ui:font-medium ui:transition-colors ${
      active ? "ui:bg-surface ui:text-fg ui:shadow-card" : "ui:text-muted ui:hover:text-fg"
    }`;
  return (
    <div className="ui:mb-4 ui:flex ui:flex-wrap ui:items-center ui:justify-between ui:gap-3">
      <div className="ui:inline-flex ui:gap-1 ui:rounded-control ui:border ui:border-line ui:bg-subtle ui:p-1" role="group" aria-label="Filter notifications">
        <button type="button" className={tab(!unreadOnly)} aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>
          All
        </button>
        <button type="button" className={tab(unreadOnly)} aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>
          Unread
        </button>
      </div>

      <UiButton variant="ghost" onClick={onRefresh}>
        <RefreshCw size={14} aria-hidden="true" /> Refresh
      </UiButton>
    </div>
  );
}

export default function EmployeeNotificationsPage({ onRefreshBadge }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await fetchEmployeeNotifications({ unread: false });
    if (res.success && Array.isArray(res.data)) {
      const sorted = [...res.data].sort(
        (a, b) =>
          new Date(b.delivered_at || b.notification?.created_at || 0) -
          new Date(a.delivered_at || a.notification?.created_at || 0)
      );
      setItems(sorted);
    } else {
      setItems([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () => (unreadOnly ? items.filter((r) => !r.is_read) : items),
    [items, unreadOnly]
  );

  const onMarkRead = async (notificationId) => {
    const res = await markNotificationRead(notificationId);
    if (res.success) {
      setItems((prev) =>
        prev.map((r) =>
          (r.notification?.id ?? r.id) === notificationId
            ? { ...r, is_read: true, read_at: new Date().toISOString() }
            : r
        )
      );
      onRefreshBadge?.();
    }
  };

  return (
    <div className="ui-scope">
      <PageHeader
        title="Notifications"
        description="Updates from your trainer appear here. Click a link or mark as read."
      />

      <Toolbar
        unreadOnly={unreadOnly}
        setUnreadOnly={setUnreadOnly}
        onRefresh={load}
      />

      {loading ? (
        <div className="ui:flex ui:flex-col ui:gap-3" role="status" aria-label="Loading notifications">
          <Skeleton className="ui:h-24" />
          <Skeleton className="ui:h-24" />
          <Skeleton className="ui:h-24" />
        </div>
      ) : (
        <NotificationList items={filtered} onMarkRead={onMarkRead} />
      )}
    </div>
  );
}
