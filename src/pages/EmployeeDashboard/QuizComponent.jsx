import { useState, useEffect } from "react";
import "../../utils/css/QuizComponent.css";
import { ClipboardList, ChevronLeft, ChevronRight, Send } from "lucide-react";
import { PageHeader, Panel, Button, EmptyState, Skeleton } from "../../components/ui";
import QuizCard from "../../UIcomponents/common/QuizCard";
import QuestionCard from "../../UIcomponents/common/QuestionCard";
import QuizResultCard from "../../UIcomponents/common/QuizResultCard";
import { fetchEmployeeDashboard } from "../../api/employeeAPIservice";
import axios from "axios";

const QuizComponent = ({ setActiveContent }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null); // { id, title, time, no_of_questions, questions: [...] }
  const [quizStarted, setQuizStarted] = useState(false);

  const [countdown, setCountdown] = useState(3);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // questionId -> answerId or "custom"
  const [customAnswers, setCustomAnswers] = useState({}); // questionId -> typed answer
  const [selectedOption, setSelectedOption] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [submitResult, setSubmitResult] = useState(null); // { correct, total } or { error }, from the server
    const username = localStorage.getItem("username") || "";

 useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      const result = await fetchEmployeeDashboard(username);
      if (result.success) {
        setData(result.data);
      } else {
        console.error("Error:", result.error);
      }
      setLoading(false);
    };

    loadDashboard();
  }, []);

  useEffect(() => {
    if (quizStarted) {
      setTimeLeft(selectedQuiz?.time * 60);
      const timer = setInterval(() => {
        setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [quizStarted]);

  useEffect(() => {
    if (countdown > 0 && selectedQuiz && !quizStarted) {
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === 1) {
            clearInterval(countdownInterval);
            setQuizStarted(true); // Start the quiz after countdown
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(countdownInterval);
    }
  }, [countdown, selectedQuiz, quizStarted]);

  const handleAnswerSelect = (questionId, answerId, optionIndex) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: answerId }));
    setSelectedOption(optionIndex);
  };

  const handleCustomAnswerChange = (questionId, text) => {
    setCustomAnswers((prev) => ({ ...prev, [questionId]: text }));
    // Typing always selects the written answer (needed for questions with no options)
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: "custom" }));
    setSelectedOption("custom");
  };

  const isAnswered = (question) => {
    const selected = selectedAnswers[question?.id];
    if (selected === "custom") return Boolean(customAnswers[question.id]?.trim());
    return Boolean(selected);
  };

  // Option to highlight for a question: its index, "custom", or null
  const selectedOptionFor = (question) => {
    const selected = selectedAnswers[question?.id];
    if (!selected) return null;
    if (selected === "custom") return "custom";
    return question.answers.findIndex((a) => a.id === selected);
  };

  const goToQuestion = (index) => {
    setCurrentQuestionIndex(index);
    setSelectedOption(selectedOptionFor(selectedQuiz.questions[index]));
  };

  const handleNextQuestion = () => {
    if (!selectedQuiz) return;
    if (currentQuestionIndex < selectedQuiz.questions.length - 1) {
      goToQuestion(currentQuestionIndex + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (!selectedQuiz) return;
    if (currentQuestionIndex > 0) {
      goToQuestion(currentQuestionIndex - 1);
    }
  };

  const saveQuizResult = async (quizId, answersMap) => {
    try {
      const token = localStorage.getItem("authToken");

      const response = await axios.post(
        `http://127.0.0.1:8000/quiz/${quizId}/save/`,
        answersMap,
        {
          headers: {
            Authorization: `Token ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return { success: true, data: response.data };
    } catch (error) {
      console.error("❌ Error saving quiz result:", error.response?.data || error.message);
      return { success: false, error: error.response?.data?.message || "Failed to save quiz result." };
    }
  };

  

  // const handleSubmitQuiz = () => {
  //   setShowResults(true);
  // };

  const handleSubmitQuiz = async () => {
    setShowResults(true);
    setSubmitResult(null);
  
    // Submit by id so image-only questions (no text) are graded correctly
    const answersToSubmit = {
      answers: selectedQuiz.questions
        .filter((question) => isAnswered(question))
        .map((question) =>
          selectedAnswers[question.id] === "custom"
            ? { question_id: question.id, custom_answer: customAnswers[question.id].trim() }
            : { question_id: question.id, answer_id: selectedAnswers[question.id] }
        ),
    };
  
    const result = await saveQuizResult(selectedQuiz.id, answersToSubmit);
  
    if (!result.success) {
      console.error("Error saving quiz result:", result.error);
      setSubmitResult({ error: result.error });
    } else {
      // The server grades the attempt; correct answers are never sent to the browser
      setSubmitResult({ correct: result.data.correct_questions ?? 0, total: selectedQuiz.questions.length });
    }
  };
  


  const resetQuiz = () => {
    setQuizStarted(false);
    setSelectedQuiz(null);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setCustomAnswers({});
    setSelectedOption(null);
    setShowResults(false);
    setSubmitResult(null);
    setCountdown(3); // Reset countdown
  };

  if (loading) {
    return (
      <div className="ui-scope">
        <PageHeader title="Quizzes" />
        <div className="ui:grid ui:gap-4 ui:sm:grid-cols-2 ui:xl:grid-cols-3" aria-label="Loading">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="ui:h-56" />)}
        </div>
      </div>
    );
  }
  if (!data || !data.quizzes?.length) {
    return (
      <div className="ui-scope">
        <PageHeader title="Quizzes" />
        <Panel><EmptyState icon={ClipboardList} title="No quizzes available." /></Panel>
      </div>
    );
  }

  const STEP = {
    answered: "ui:bg-success ui:text-white ui:border-transparent",
    current: "ui:bg-primary ui:text-on-primary ui:border-transparent ui:ring-[3px] ui:ring-primary/25",
    skipped: "ui:bg-danger-soft ui:text-danger-text ui:border-danger/40",
    unvisited: "ui:bg-surface ui:text-muted ui:border-line-strong",
  };

  return (
    <div className="ui-scope">
      {!selectedQuiz ? (
        <>
          <PageHeader title="Quizzes" description={`${data.quizzes.length} ${data.quizzes.length === 1 ? "quiz" : "quizzes"} available. Pick one to start.`} />
          <div className="ui:grid ui:gap-4 ui:sm:grid-cols-2 ui:xl:grid-cols-3">
            {data.quizzes.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz} // Pass quiz data dynamically
                onClick={() => setSelectedQuiz(quiz)} // Handle card click
                noOfQuestions={quiz.no_of_questions} // Pass number of questions
                timeLimit={quiz.time} // Pass time limit
              />
            ))}
          </div>
        </>
      ) : !quizStarted ? (
        <div className="ui:grid ui:min-h-[60vh] ui:place-items-center" role="status" aria-live="polite">
          <div className="ui:text-center">
            <p className="ui:text-[13px] ui:font-medium ui:uppercase ui:tracking-[0.08em] ui:text-muted">{selectedQuiz.topic || "Quiz"}</p>
            <h2 className="ui:mt-2 ui:text-[28px] ui:font-semibold ui:text-fg">Starting in {countdown}...</h2>
            <span key={countdown} className="ui-num ui:mt-6 ui:inline-grid ui:size-24 ui:place-items-center ui:rounded-full ui:bg-primary-soft ui:text-[44px] ui:font-semibold ui:text-primary-text ui-count" aria-hidden="true">
              {countdown}
            </span>
          </div>
        </div>
      ) : showResults ? (
        !submitResult ? (
          <div className="ui:grid ui:min-h-[60vh] ui:place-items-center" role="status" aria-live="polite">
            <p className="ui:text-[15px] ui:text-muted">Submitting your answers…</p>
          </div>
        ) : submitResult.error ? (
          <div className="ui:grid ui:min-h-[60vh] ui:place-items-center">
            <Panel className="ui:max-w-md ui:text-center">
              <p role="alert" className="ui:text-[15px] ui:text-fg">{submitResult.error}</p>
              <Button className="ui:mt-5" onClick={resetQuiz}>Back to Quizzes</Button>
            </Panel>
          </div>
        ) : (
          <QuizResultCard
            correct={submitResult.correct} // graded by the server
            total={submitResult.total}
            onBackToQuizzes={resetQuiz} // Handle "Back to Quizzes" button
            onShowReport={() => setActiveContent("assessment")} // Set activeContent to "assessment"
          />
        )
      ) : (
        <div className="ui:mx-auto ui:flex ui:max-w-[1040px] ui:flex-col ui:gap-4">
          <div className="ui:flex ui:flex-wrap ui:items-end ui:justify-between ui:gap-3">
            <div className="ui:min-w-0">
              <p className="ui:text-[12.5px] ui:font-medium ui:text-muted">Quiz</p>
              <h1 className="ui:truncate ui:text-[20px] ui:font-semibold ui:text-fg">{selectedQuiz.topic || "General Knowledge"}</h1>
            </div>
            <ul className="ui:flex ui:flex-wrap ui:gap-3 ui:text-[12px] ui:text-muted" aria-label="Legend">
              <li className="ui:flex ui:items-center ui:gap-1.5"><span className="ui:size-2.5 ui:rounded-full ui:bg-success" />Answered</li>
              <li className="ui:flex ui:items-center ui:gap-1.5"><span className="ui:size-2.5 ui:rounded-full ui:bg-primary" />Current</li>
              <li className="ui:flex ui:items-center ui:gap-1.5"><span className="ui:size-2.5 ui:rounded-full ui:bg-danger" />Skipped</li>
              <li className="ui:flex ui:items-center ui:gap-1.5"><span className="ui:size-2.5 ui:rounded-full ui:border ui:border-line-strong" />Not visited</li>
            </ul>
          </div>

          {/* Question Navigation */}
          <ol className="ui:flex ui:flex-wrap ui:gap-1.5" aria-label="Questions">
            {selectedQuiz.questions.map((_, index) => {
              const answered = isAnswered(selectedQuiz.questions[index]);
              const isCurrent = index === currentQuestionIndex;
              const state = answered
                ? "answered"
                : isCurrent
                ? "current"
                : index < currentQuestionIndex
                ? "skipped"
                : "unvisited";

              return (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => goToQuestion(index)} // Restores the selected option too
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Question ${index + 1}, ${state === "unvisited" ? "not visited" : state}`}
                    className={`ui-num ui:grid ui:size-9 ui:place-items-center ui:rounded-full ui:border ui:text-[13px] ui:font-semibold ui:transition-colors ${STEP[state]} ${isCurrent && answered ? "ui:ring-[3px] ui:ring-success/30" : ""}`}
                  >
                    {index + 1}
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Question Card */}
          <QuestionCard
            question={selectedQuiz.questions[currentQuestionIndex].question}
            questionImage={selectedQuiz.questions[currentQuestionIndex].question_image}
            options={selectedQuiz.questions[currentQuestionIndex].answers.map((a) => a.answer)}
            optionImages={selectedQuiz.questions[currentQuestionIndex].answers.map((a) => a.answer_image)}
            questionNumber={currentQuestionIndex + 1}
            timeLeft={timeLeft}
            selectedOption={selectedOption} // Pass selected option
            onOptionSelect={(index) =>
              handleAnswerSelect(
                selectedQuiz.questions[currentQuestionIndex].id,
                index === "custom" ? "custom" : selectedQuiz.questions[currentQuestionIndex].answers[index].id,
                index
              )
            }
            allowCustomAnswer={selectedQuiz.questions[currentQuestionIndex].allow_custom_answer}
            customAnswer={customAnswers[selectedQuiz.questions[currentQuestionIndex].id] || ""}
            onCustomAnswerChange={(text) =>
              handleCustomAnswerChange(selectedQuiz.questions[currentQuestionIndex].id, text)
            }
          />

          {/* Navigation Buttons */}
          <div className="ui:flex ui:items-center ui:justify-between ui:gap-3">
            <Button
              onClick={handlePreviousQuestion}
              className={currentQuestionIndex === 0 ? "ui:invisible" : ""}
              aria-hidden={currentQuestionIndex === 0 || undefined}
              tabIndex={currentQuestionIndex === 0 ? -1 : undefined}
            >
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </Button>
            <span className="ui-num ui:text-[13px] ui:text-muted">
              {currentQuestionIndex + 1} of {selectedQuiz.questions.length}
            </span>
            {currentQuestionIndex < selectedQuiz.questions.length - 1 ? (
              <Button variant="primary" onClick={handleNextQuestion}>Next <ChevronRight size={16} aria-hidden="true" /></Button>
            ) : (
              <Button variant="primary" onClick={handleSubmitQuiz}><Send size={15} aria-hidden="true" /> Submit</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizComponent;
