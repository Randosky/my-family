import { createContext } from "react";

export type ChartMode = "classic" | "fan" | "descendants" | "network" | "path";

export type ArchiveUiValue = {
  rootPersonId: string;
  selectedPersonId: string | null;
  pathTargetId: string | null;
  generations: number;
  chartMode: ChartMode;
  searchOpen: boolean;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  setRootPersonId: (personId: string) => void;
  setSelectedPersonId: (personId: string | null) => void;
  setPathTargetId: (personId: string | null) => void;
  setGenerations: (generations: number) => void;
  setChartMode: (mode: ChartMode) => void;
  setSearchOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  showPersonInTree: (personId: string) => void;
};

export const ArchiveUiContext = createContext<ArchiveUiValue | null>(null);
