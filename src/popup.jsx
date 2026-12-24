import PropTypes from "prop-types";
import styled from "styled-components";
import { useEffect, useRef } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

const Popup = ({ isOpen, message, onClose }) => {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Messages come from the caller; failures mention "fail" or "error".
  const isProblem = /fail|error/i.test(message);
  const Icon = isProblem ? AlertCircle : CheckCircle2;

  return (
    <div className="ui-scope ui-fade ui:fixed ui:inset-0 ui:z-[1000] ui:grid ui:place-items-center ui:bg-overlay ui:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="popup-message"
        onClick={(e) => e.stopPropagation()}
        className="ui-pop ui:w-full ui:max-w-[380px] ui:rounded-panel ui:border ui:border-line ui:bg-surface ui:p-6 ui:text-center ui:shadow-modal"
      >
        <span className={`ui:mx-auto ui:grid ui:size-12 ui:place-items-center ui:rounded-full ${isProblem ? "ui:bg-danger-soft ui:text-danger-text" : "ui:bg-success-soft ui:text-success-text"}`}>
          <Icon size={24} aria-hidden="true" />
        </span>
        <h2 id="popup-message" className="ui:mt-4 ui:text-[17px] ui:font-semibold ui:leading-snug ui:text-fg">{message}</h2>
        <button
          ref={closeRef}
          onClick={onClose}
          className="ui:mt-6 ui:inline-flex ui:h-10 ui:w-full ui:items-center ui:justify-center ui:rounded-control ui:bg-primary ui:text-[14px] ui:font-semibold ui:text-on-primary ui:transition-colors ui:hover:bg-primary-hover"
        >
          Close
        </button>
      </div>
    </div>
  );
};

Popup.propTypes = {
  isOpen: PropTypes.bool.isRequired, // Ensure this is properly declared
  message: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

const StyledWrapper = styled.div`
  .card {
    width: 300px;
    height: 220px;
    background-color: rgb(255, 255, 255);
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 20px 30px;
    gap: 13px;
    position: relative;
    overflow: hidden;
    box-shadow: 2px 2px 20px rgba(0, 0, 0, 0.062);
  }

  #cookieSvg {
    width: 50px;
  }

  #cookieSvg g path {
    fill: rgb(97, 81, 81);
  }

  .cookieHeading {
    font-size: 1.2em;
    font-weight: 800;
    color: rgb(26, 26, 26);
  }

  .cookieDescription {
    text-align: center;
    font-size: 0.7em;
    font-weight: 600;
    color: rgb(99, 99, 99);
  }

  .cookieDescription a {
    --tw-text-opacity: 1;
    color: rgb(59 130 246);
  }

  .cookieDescription a:hover {
    -webkit-text-decoration-line: underline;
    text-decoration-line: underline;
  }

  .buttonContainer {
    display: flex;
    gap: 20px;
    flex-direction: row;
  }

  .acceptButton {
    width: 80px;
    height: 30px;
    background-color: #7b57ff;
    transition-duration: 0.2s;
    border: none;
    color: rgb(241, 241, 241);
    cursor: pointer;
    font-weight: 600;
    border-radius: 20px;
    box-shadow: 0 4px 6px -1px #977ef3, 0 2px 4px -1px #977ef3;
    transition: all 0.6s ease;
  }

  .declineButton {
    width: 80px;
    height: 30px;
    background-color: #dadada;
    transition-duration: 0.2s;
    color: rgb(46, 46, 46);
    border: none;
    cursor: not-allowed;
    font-weight: 600;
    border-radius: 20px;
    box-shadow: 0 4px 6px -1px #bebdbd, 0 2px 4px -1px #bebdbd;
    transition: all 0.6s ease;
  }

  .declineButton:hover {
    background-color: #ebebeb;
    box-shadow: 0 10px 15px -3px #bebdbd, 0 4px 6px -2px #bebdbd;
    transition-duration: 0.2s;
  }

  .acceptButton:hover {
    background-color: #9173ff;
    box-shadow: 0 10px 15px -3px #977ef3, 0 4px 6px -2px #977ef3;
    transition-duration: 0.2s;
  }
`;

export default Popup;
