import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Pause all CSS animations when the tab is hidden to save CPU/battery
document.addEventListener("visibilitychange", () => {
  document.documentElement.classList.toggle("is-page-hidden", document.hidden);
});

createRoot(document.getElementById("root")!).render(<App />);
