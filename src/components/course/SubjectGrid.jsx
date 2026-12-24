/* Course catalogue for trainees and employees: one card per subject,
   each linking to the course player at /learning/:slug. */
import { useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { PageHeader, EmptyState } from "../ui";

function SubjectCard({ subject, image, onMissingSlug }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (subject.name || "?").trim().charAt(0).toUpperCase();
  return (
    <Link
      to={`/learning/${subject.slug}`}
      onClick={(e) => {
        if (!subject.slug) {
          e.preventDefault();
          onMissingSlug();
        }
      }}
      className="ui:group ui:flex ui:min-w-0 ui:flex-col ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:no-underline ui:shadow-card ui:transition-[border-color,box-shadow,transform] ui:duration-200 ui:ease-out-quart ui:hover:-translate-y-0.5 ui:hover:border-line-strong ui:hover:shadow-pop"
    >
      <div className="ui:relative ui:aspect-[16/10] ui:overflow-hidden ui:bg-brand-soft">
        {image && !imgFailed ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="ui:size-full ui:object-cover ui:transition-transform ui:duration-300 ui:ease-out-quart ui:group-hover:scale-[1.03]"
          />
        ) : (
          <div className="ui:grid ui:size-full ui:place-items-center" aria-hidden="true">
            <span className="ui:grid ui:size-14 ui:place-items-center ui:rounded-panel ui:bg-brand ui:text-[22px] ui:font-semibold ui:text-on-brand">
              {initial}
            </span>
          </div>
        )}
      </div>
      <div className="ui:flex ui:flex-1 ui:flex-col ui:gap-3 ui:p-4">
        <h2 className="ui:line-clamp-2 ui:text-[15px] ui:font-semibold ui:leading-snug ui:text-fg">{subject.name}</h2>
        <span className="ui:mt-auto ui:inline-flex ui:items-center ui:gap-1.5 ui:text-[13px] ui:font-medium ui:text-brand-text">
          Open course
          <ArrowRight size={15} className="ui:transition-transform ui:duration-200 ui:group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

SubjectCard.propTypes = {
  subject: PropTypes.shape({ id: PropTypes.any, name: PropTypes.string, slug: PropTypes.string }).isRequired,
  image: PropTypes.string,
  onMissingSlug: PropTypes.func.isRequired,
};

export default function SubjectGrid({ subjects, imageFor, onMissingSlug }) {
  const list = Array.isArray(subjects) ? subjects : [];
  return (
    <div className="ui-scope">
      <PageHeader
        title="Subjects"
        description={list.length ? `${list.length} ${list.length === 1 ? "course" : "courses"} available to you` : undefined}
      />
      {list.length > 0 ? (
        <div className="ui:grid ui:grid-cols-1 ui:gap-5 ui:sm:grid-cols-2 ui:lg:grid-cols-3 ui:2xl:grid-cols-4">
          {list.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} image={imageFor(subject)} onMissingSlug={onMissingSlug} />
          ))}
        </div>
      ) : (
        <div className="ui:rounded-panel ui:border ui:border-line ui:bg-surface">
          <EmptyState icon={BookOpen} title="No subjects available." />
        </div>
      )}
    </div>
  );
}

SubjectGrid.propTypes = {
  subjects: PropTypes.array,
  imageFor: PropTypes.func.isRequired,
  onMissingSlug: PropTypes.func.isRequired,
};
