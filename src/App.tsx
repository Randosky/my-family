import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router";
import { AppShell } from "./components/AppShell/AppShell";
import { ArtifactsPage } from "./pages/ArtifactsPage/ArtifactsPage";
import { PlacesPage } from "./pages/PlacesPage/PlacesPage";
import { AdminPage } from "./pages/AdminPage/AdminPage";
import { OverviewPage } from "./pages/OverviewPage/OverviewPage";
import { PeoplePage } from "./pages/PeoplePage/PeoplePage";
import { PersonPage } from "./pages/PersonPage/PersonPage";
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
          <Route path="/" element={<OverviewPage />} />
          <Route path="/tree" element={<TreePage />} />
          <Route path="/people" element={<PeoplePage />} />
          <Route path="/people/:personId" element={<PersonPage />} />
          <Route path="/artifacts" element={<ArtifactsPage />} />
          <Route path="/artifacts/:artifactId" element={<ArtifactsPage />} />
          <Route path="/photos" element={<ArtifactsPage />} />
          <Route path="/documents" element={<ArtifactsPage />} />
          <Route path="/research" element={<ArtifactsPage />} />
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
