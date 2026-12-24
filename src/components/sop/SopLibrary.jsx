import PropTypes from "prop-types";
import { BookMarked, ExternalLink, FileText, Library } from "lucide-react";
import { PageHeader, EmptyState, InlineError, Skeleton } from "../ui";

/* SOPs + Standard Library screen shared by every role's dashboard.
   Data loading stays in the dashboards; this only renders. */

const linkClass =
  "ui:inline-flex ui:h-8 ui:items-center ui:gap-1.5 ui:rounded-control ui:bg-primary ui:px-3 ui:text-[13px] ui:font-medium ui:text-on-primary ui:no-underline ui:transition-colors ui:hover:bg-primary-hover";

function DocCard({ item, icon: Icon, meta, fileLabel, mediaUrl }) {
  return (
    <li className="ui:min-w-0">
      <article className="ui:flex ui:h-full ui:gap-4 ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:p-5 ui:shadow-card">
        <span className="ui:grid ui:size-10 ui:shrink-0 ui:place-items-center ui:rounded-control ui:bg-brand-soft ui:text-brand-text">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div className="ui:flex ui:min-w-0 ui:flex-1 ui:flex-col ui:gap-1.5">
          <h3 className="ui:break-words ui:text-[15px] ui:font-semibold ui:text-fg">{item.title}</h3>
          {item.note && <p className="ui:text-[13.5px] ui:leading-relaxed ui:text-muted">{item.note}</p>}
          <p className="ui:text-[12.5px] ui:text-muted">{meta}</p>
          {item.file && (
            <div className="ui:mt-auto ui:pt-2">
              <a href={mediaUrl ? mediaUrl(item.file) : item.file} target="_blank" rel="noreferrer" className={linkClass}>
                <ExternalLink size={14} aria-hidden="true" /> {fileLabel}
              </a>
            </div>
          )}
        </div>
      </article>
    </li>
  );
}

const sopMeta = (sop) => (
  <>
    {sop.department ? <>Dept: {sop.department} · </> : null}
    {sop.target_role ? <>Role: {sop.target_role}</> : null}
    {sop.created_at ? <> · {new Date(sop.created_at).toLocaleString()}</> : null}
  </>
);

const libraryMeta = (item) => (
  <>
    {item.department ? <>Dept: {item.department} · </> : null}
    {item.target_role ? <>Role: {item.target_role}</> : null}
    {Array.isArray(item.tags) && item.tags.length ? <> · Tags: {item.tags.join(", ")}</> : null}
    {item.created_at ? <> · {new Date(item.created_at).toLocaleString()}</> : null}
  </>
);

function Loading() {
  return (
    <div className="ui:grid ui:grid-cols-1 ui:gap-3 ui:lg:grid-cols-2" role="status" aria-label="Loading">
      <Skeleton className="ui:h-32" />
      <Skeleton className="ui:h-32" />
      <Skeleton className="ui:h-32" />
    </div>
  );
}

function Empty({ children }) {
  return (
    <div className="ui:rounded-panel ui:border ui:border-line ui:bg-surface">
      <EmptyState title={children} />
    </div>
  );
}

export default function SopLibrary({
  sopsTab,
  onTabChange,
  sops,
  sopsLoading,
  sopsError,
  library,
  libraryLoading,
  libraryError,
  mediaUrl,
}) {
  const tabs = [
    { value: "sops", label: "SOPs" },
    { value: "library", label: "Standard Library" },
  ];
  const tabClass = (active) =>
    `ui:h-8 ui:rounded-[7px] ui:px-3.5 ui:text-[13px] ui:font-medium ui:transition-colors ${
      active ? "ui:bg-surface ui:text-fg ui:shadow-card" : "ui:text-muted ui:hover:text-fg"
    }`;

  return (
    <div className="ui-scope">
      <PageHeader title="SOPs & Standard Library" description="Procedures and reference documents shared with your role." />

      <div className="ui:mb-4 ui:inline-flex ui:gap-1 ui:rounded-control ui:border ui:border-line ui:bg-subtle ui:p-1" role="tablist" aria-label="SOPs and Library">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={sopsTab === t.value}
            className={tabClass(sopsTab === t.value)}
            onClick={() => onTabChange(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sopsTab === "sops" ? (
        sopsLoading ? (
          <Loading />
        ) : sopsError ? (
          <div className="ui:rounded-panel ui:border ui:border-line ui:bg-surface"><InlineError>{sopsError}</InlineError></div>
        ) : !sops?.length ? (
          <Empty>No SOPs assigned to you yet.</Empty>
        ) : (
          <ul className="ui:grid ui:grid-cols-1 ui:gap-3 ui:lg:grid-cols-2" aria-label="SOPs">
            {sops.map((sop) => (
              <DocCard key={sop.id} item={sop} icon={FileText} meta={sopMeta(sop)} fileLabel="View PDF" mediaUrl={mediaUrl} />
            ))}
          </ul>
        )
      ) : libraryLoading ? (
        <Loading />
      ) : libraryError ? (
        <div className="ui:rounded-panel ui:border ui:border-line ui:bg-surface"><InlineError>{libraryError}</InlineError></div>
      ) : !library?.length ? (
        <Empty>No items available in the Standard Library for your role.</Empty>
      ) : (
        <ul className="ui:grid ui:grid-cols-1 ui:gap-3 ui:lg:grid-cols-2" aria-label="Standard Library">
          {library.map((item) => (
            <DocCard
              key={item.id}
              item={item}
              icon={item.file ? BookMarked : Library}
              meta={libraryMeta(item)}
              fileLabel="View File"
              mediaUrl={mediaUrl}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

DocCard.propTypes = {
  item: PropTypes.object.isRequired,
  icon: PropTypes.elementType.isRequired,
  meta: PropTypes.node,
  fileLabel: PropTypes.string.isRequired,
  mediaUrl: PropTypes.func,
};
Empty.propTypes = { children: PropTypes.node };
SopLibrary.propTypes = {
  sopsTab: PropTypes.string.isRequired,
  onTabChange: PropTypes.func.isRequired,
  sops: PropTypes.array,
  sopsLoading: PropTypes.bool,
  sopsError: PropTypes.node,
  library: PropTypes.array,
  libraryLoading: PropTypes.bool,
  libraryError: PropTypes.node,
  mediaUrl: PropTypes.func,
};
