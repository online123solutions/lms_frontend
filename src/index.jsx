import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/theme.css";
import "./styles/bootstrap-bridge.css";
import { BrowserRouter } from "react-router-dom";
import { checkAppVersion } from "./utils/cacheUtils";

// Check app version on startup - clears cache if version changed
checkAppVersion();

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
