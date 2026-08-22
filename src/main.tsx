import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./styles/index.css";

// Stable local session: keep existing data namespace, create one on first run.
// All app data (profile, coaches, tracking, settings) is keyed under this id.
if (!localStorage.getItem("sf_session")) {
  localStorage.setItem("sf_session", crypto.randomUUID());
}

createRoot(document.getElementById("root")!).render(<App />);
