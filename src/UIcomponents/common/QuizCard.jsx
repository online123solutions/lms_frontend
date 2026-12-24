import React from "react";
import { BookOpenCheck, ListChecks, Gauge, Timer, ArrowRight } from "lucide-react";

/* Quiz tile in the quiz list. The whole card starts the quiz. */
const QuizCard = ({ quiz, onClick, noOfQuestions, timeLimit }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ui:group ui:flex ui:w-full ui:flex-col ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:text-left ui:shadow-card ui:transition-[border-color,box-shadow,transform] ui:duration-200 ui:ease-out-quart ui:hover:-translate-y-0.5 ui:hover:border-primary/50 ui:hover:shadow-pop ui:focus-visible:outline-none ui:focus-visible:ring-[3px] ui:focus-visible:ring-primary/30"
    >
      <div className="ui:flex ui:items-center ui:gap-2.5 ui:bg-brand ui:px-5 ui:py-3.5 ui:text-on-brand">
        <BookOpenCheck size={18} aria-hidden="true" className="ui:shrink-0" />
        <span className="ui:truncate ui:text-[15px] ui:font-semibold">{quiz.topic || "General Knowledge"}</span>
      </div>

      <div className="ui:flex ui:flex-1 ui:flex-col ui:gap-4 ui:p-5">
        <p className="ui:text-[13.5px] ui:text-muted">
          Test your skills in <strong className="ui:font-semibold ui:text-fg">{quiz.topic || "this topic"}</strong>
        </p>

        <ul className="ui:flex ui:flex-wrap ui:gap-2 ui:text-[12.5px] ui:font-medium ui:text-fg">
          <li className="ui:inline-flex ui:items-center ui:gap-1.5 ui:rounded-full ui:bg-subtle ui:px-2.5 ui:py-1">
            <ListChecks size={14} aria-hidden="true" className="ui:text-muted" /> {noOfQuestions} Questions
          </li>
          <li className="ui:inline-flex ui:items-center ui:gap-1.5 ui:rounded-full ui:bg-subtle ui:px-2.5 ui:py-1">
            <Gauge size={14} aria-hidden="true" className="ui:text-muted" /> Medium
          </li>
          <li className="ui:inline-flex ui:items-center ui:gap-1.5 ui:rounded-full ui:bg-primary-soft ui:px-2.5 ui:py-1 ui:text-primary-text">
            <Timer size={14} aria-hidden="true" /> Quiz Time: {timeLimit} minutes
          </li>
        </ul>

        <span className="ui:mt-auto ui:inline-flex ui:h-10 ui:items-center ui:justify-center ui:gap-2 ui:rounded-control ui:bg-primary ui:text-[14px] ui:font-medium ui:text-on-primary ui:transition-colors ui:group-hover:bg-primary-hover">
          Start Quiz <ArrowRight size={16} aria-hidden="true" className="ui:transition-transform ui:group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
};

export default QuizCard;
