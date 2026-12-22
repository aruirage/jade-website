import React from "react";
import { createRoot } from "react-dom/client";
import { Drive } from "./drive/Drive";

const root = createRoot(document.getElementById("root")!);
if (location.search === "?legacy") {
  void Promise.all([import("./app/App"), import("./styles/global.css")]).then(
    ([{ App }]) => root.render(<App />),
  );
} else {
  root.render(
    <React.StrictMode>
      <Drive />
    </React.StrictMode>,
  );
}
