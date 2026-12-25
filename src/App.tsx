import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router";
import { AppShell } from "./components/AppShell/AppShell";
import { ArtifactsPage } from "./pages/ArtifactsPage/ArtifactsPage";
import { PlacesPage } from "./pages/PlacesPage/PlacesPage";
import { AdminPage } from "./pages/AdminPage/AdminPage";
import { SummaryPage } from "./pages/SummaryPage/SummaryPage";
import { TimelinePage } from "./pages/TimelinePage/TimelinePage";
import { TreePage } from "./pages/TreePage/TreePage";
import { ArchiveUiProvider } from "./state/ArchiveUi";

/**
 * Корневой компонент семейного архива.
 *
 * @returns {ReactElement} Маршруты приложения.
 */
export const App = (): ReactElement => {
  return (
    <ArchiveUiProvider>
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route element={<AppShell />}>
          <Route path="/" element={<TreePage />} />
          <Route path="/artifacts" element={<ArtifactsPage />} />
          <Route path="/artifacts/:artifactId" element={<ArtifactsPage />} />
          <Route path="/timeline" element={<TimelinePage />} />
          <Route path="/places" element={<PlacesPage />} />
          <Route path="/places/:placeId" element={<PlacesPage />} />
          <Route path="/summary" element={<SummaryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ArchiveUiProvider>
  );
};
