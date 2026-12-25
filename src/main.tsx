import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { isArchiveData, readStoredArchive, replaceArchiveData } from "@archive";
import { App } from "./App";
import "./styles/global.css";

const storedArchive = readStoredArchive();

if (storedArchive && isArchiveData(storedArchive)) {
  replaceArchiveData(storedArchive, false);
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Не найден корневой элемент #root");
}

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
