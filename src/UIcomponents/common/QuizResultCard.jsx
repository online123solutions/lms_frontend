import React from "react";
import { Trophy } from "lucide-react";
import { Button, ProgressBar } from "../../components/ui";

export default function QuizResultCard({ correct, total, onBackToQuizzes, onShowReport }) {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  return (
    <div className="ui:grid ui:min-h-[60vh] ui:place-items-center">
      <div className="ui:w-full ui:max-w-md ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:p-8 ui:text-center ui:shadow-pop">
        <span className="ui:mx-auto ui:grid ui:size-16 ui:place-items-center ui:rounded-full ui:bg-warning-soft ui:text-warning-text">
          <Trophy size={30} aria-hidden="true" />
        </span>
        <h2 className="ui:mt-5 ui:text-[24px] ui:font-semibold ui:tracking-[-0.015em] ui:text-fg">Great Job!</h2>
        <p className="ui:mt-2 ui:text-[15px] ui:text-muted">
          Your score: <span className="ui-num ui:text-[20px] ui:font-semibold ui:text-fg">{correct}/{total}</span>
        </p>
        <ProgressBar value={pct} label="Score" className="ui:mx-auto ui:mt-4 ui:max-w-[240px]" />
        <div className="ui:mt-7 ui:flex ui:flex-wrap ui:justify-center ui:gap-3">
          <Button onClick={onBackToQuizzes}>Back to Quizzes</Button>
          <Button variant="primary" onClick={onShowReport}>Show Report</Button>
        </div>
      </div>
    </div>
  );
}
