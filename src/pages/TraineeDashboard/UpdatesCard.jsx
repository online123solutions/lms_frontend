import PropTypes from "prop-types";
import { Panel } from "../../components/ui";

const formatDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
};

export default function UpdatesCard({ data }) {
  const updates = data?.admin_updates || [
    { type: "Module", message: "New module 'Advanced Techniques' is now available.", endDate: "2025-10-01" },
    { type: "Planner", message: "Updated weekly planner for September is live.", endDate: "2025-09-30" },
    { type: "Assessment", message: "New assessment 'Mid-Term Review' is live.", endDate: "2025-09-15" },
  ];

  return (
    <Panel title="Latest Updates">
      <ul className="ui-scroll ui:max-h-[420px] ui:divide-y ui:divide-line ui:overflow-y-auto">
        {updates.map((update, index) => (
          <li key={index} className="ui:px-5 ui:py-3.5">
            <p className="ui:text-[13.5px] ui:leading-snug ui:text-fg">
              <strong className="ui:font-semibold">{update.type}:</strong> {update.message}
            </p>
            <span className="ui:mt-1 ui:block ui:text-[12px] ui:text-muted">Ends on: {formatDate(update.endDate)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

UpdatesCard.propTypes = {
  data: PropTypes.shape({
    admin_updates: PropTypes.arrayOf(
      PropTypes.shape({
        type: PropTypes.string,
        message: PropTypes.string,
        endDate: PropTypes.string,
      })
    ),
  }),
};
