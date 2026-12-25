import { createContext } from "react";

export type ChartMode = "fan" | "pedigree" | "family";

export type ArchiveUiValue = {
  rootPersonId: string;
  selectedPersonId: string | null;
  generations: number;
  chartMode: ChartMode;
  searchOpen: boolean;
  setRootPersonId: (personId: string) => void;
  setSelectedPersonId: (personId: string | null) => void;
  setGenerations: (generations: number) => void;
  setChartMode: (mode: ChartMode) => void;
  setSearchOpen: (open: boolean) => void;
  showPersonInTree: (personId: string) => void;
};

export const ArchiveUiContext = createContext<ArchiveUiValue | null>(null);
