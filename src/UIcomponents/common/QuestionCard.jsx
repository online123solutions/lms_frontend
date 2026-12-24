import React from "react";
import { Timer, PenLine } from "lucide-react";
import { API_BASE } from "../../api/config";

const mediaUrl = (url) => (!url || /^https?:\/\//.test(url) ? url : `${API_BASE}${url}`);

const formatTime = (s) => {
  const n = Math.max(0, Number(s) || 0);
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
};

const optionBase =
  "ui:flex ui:w-full ui:items-start ui:gap-3 ui:rounded-control ui:border ui:p-3.5 ui:text-left ui:transition-colors ui:duration-150 ui:focus-visible:outline-none ui:focus-visible:ring-[3px] ui:focus-visible:ring-primary/30";
const optionIdle = "ui:border-line ui:bg-surface ui:hover:border-primary/40 ui:hover:bg-hover";
const optionOn = "ui:border-primary ui:bg-primary-soft";
const letterBase = "ui:grid ui:size-8 ui:shrink-0 ui:place-items-center ui:rounded-full ui:text-[13px] ui:font-semibold";

const QuestionCard = ({
  question,
  questionImage,
  options,
  optionImages = [],
  questionNumber,
  timeLeft,
  onOptionSelect,
  selectedOption,
  allowCustomAnswer = false,
  customAnswer = "",
  onCustomAnswerChange,
}) => {
  const writtenOnly = options.length === 0; // no options: just a text box
  const customSelected = selectedOption === "custom" || writtenOnly;
  const lowTime = Number(timeLeft) <= 30;

  return (
    <section className="ui:mx-auto ui:w-full ui:max-w-[1040px] ui:overflow-hidden ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:shadow-card">
      <header className="ui:flex ui:flex-wrap ui:items-center ui:justify-between ui:gap-2 ui:bg-brand ui:px-5 ui:py-3 ui:text-on-brand">
        <h2 className="ui:text-[15px] ui:font-semibold ui:text-on-brand">Question {questionNumber}</h2>
        <span
          className={`ui-num ui:inline-flex ui:items-center ui:gap-1.5 ui:rounded-full ui:px-2.5 ui:py-1 ui:text-[13px] ui:font-semibold ${lowTime ? "ui:bg-white ui:text-danger" : "ui:bg-white/15 ui:text-on-brand"}`}
          aria-label={`Time left: ${timeLeft} seconds`}
        >
          <Timer size={14} aria-hidden="true" /> {formatTime(timeLeft)}
        </span>
      </header>

      <div className="ui:flex ui:flex-col ui:gap-3 ui:p-5 ui:md:p-6">
        {question && <h3 className="ui:mb-2 ui:text-[17px] ui:font-semibold ui:leading-snug ui:text-fg">{question}</h3>}
        {questionImage && (
          <div className="ui:mb-2 ui:text-center">
            <img
              src={mediaUrl(questionImage)}
              alt={`Question ${questionNumber}`}
              className="ui:inline-block ui:max-h-[420px] ui:max-w-full ui:rounded-control ui:border ui:border-line ui:bg-white ui:object-contain"
            />
          </div>
        )}

        <div className="ui:flex ui:flex-col ui:gap-2.5" role="group" aria-label={`Answers for question ${questionNumber}`}>
          {options.map((option, index) => {
            const on = selectedOption === index;
            const letter = String.fromCharCode(65 + index);
            return (
              <button
                key={index}
                type="button"
                onClick={() => onOptionSelect(index)}
                aria-pressed={on}
                className={`${optionBase} ${on ? optionOn : optionIdle}`}
              >
                <span className={`${letterBase} ${on ? "ui:bg-primary ui:text-on-primary" : "ui:bg-subtle ui:text-fg"}`}>{letter}</span>
                <span className="ui:flex ui:min-w-0 ui:flex-1 ui:flex-col ui:gap-2 ui:pt-1">
                  {option && <span className="ui:text-[14.5px] ui:text-fg">{option}</span>}
                  {optionImages[index] && (
                    <img
                      src={mediaUrl(optionImages[index])}
                      alt={`Option ${letter}`}
                      className="ui:max-h-[180px] ui:max-w-full ui:self-start ui:rounded-control ui:bg-white ui:object-contain"
                    />
                  )}
                </span>
              </button>
            );
          })}

          {/* Write-your-own answer */}
          {(allowCustomAnswer || writtenOnly) && (
            <div
              onClick={() => !customSelected && onOptionSelect("custom")}
              className={`${optionBase} ui:cursor-pointer ui:border-dashed ${customSelected ? optionOn : optionIdle}`}
            >
              <span className={`${letterBase} ${customSelected ? "ui:bg-primary ui:text-on-primary" : "ui:bg-subtle ui:text-fg"}`}>
                <PenLine size={15} aria-hidden="true" />
              </span>
              <div className="ui:flex ui:min-w-0 ui:flex-1 ui:flex-col ui:gap-2 ui:pt-1">
                {customSelected ? (
                  <label htmlFor={`custom-answer-${questionNumber}`} className="ui:text-[14.5px] ui:text-fg">
                    {writtenOnly ? "Write your answer" : "None of these? Write your own answer"}
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOptionSelect("custom"); }}
                    className="ui:self-start ui:text-left ui:text-[14.5px] ui:text-fg ui:focus-visible:outline-none ui:focus-visible:underline"
                  >
                    {writtenOnly ? "Write your answer" : "None of these? Write your own answer"}
                  </button>
                )}
                {customSelected && (
                  <textarea
                    id={`custom-answer-${questionNumber}`}
                    autoFocus
                    rows={2}
                    maxLength={500}
                    value={customAnswer}
                    onChange={(e) => onCustomAnswerChange?.(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    placeholder="Type your answer here"
                    className="ui:w-full ui:resize-y ui:rounded-control ui:border ui:border-line-strong ui:bg-surface ui:p-2.5 ui:text-[14.5px] ui:text-fg ui:outline-none ui:focus:border-primary ui:focus:ring-[3px] ui:focus:ring-primary/20"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default QuestionCard;
