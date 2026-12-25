import {
  useCallback,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { archiveMeta } from "@archive";
import { ArchiveUiContext, type ChartMode } from "./archiveUiContext";

const SIDEBAR_KEY = "my-family-sidebar-collapsed";

type ArchiveUiProviderProps = {
  children: ReactNode;
};

/**
 * Читает сохранённое состояние сайдбара.
 *
 * @returns {boolean} true, если сайдбар свёрнут.
 */
const readSidebarCollapsed = (): boolean => {
  return localStorage.getItem(SIDEBAR_KEY) === "1";
};

/**
 * Хранит состояние дерева, выбранной карточки и поиска.
 *
 * @param {ArchiveUiProviderProps} props Дочерние узлы приложения.
 * @returns {ReactElement} Провайдер интерфейса архива.
 */
export const ArchiveUiProvider = ({
  children,
}: ArchiveUiProviderProps): ReactElement => {
  const [rootPersonId, setRootPersonId] = useState(archiveMeta.defaultRootPersonId);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [pathTargetId, setPathTargetId] = useState<string | null>(null);
  const [generations, setGenerations] = useState(4);
  const [chartMode, setChartMode] = useState<ChartMode>("classic");
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(readSidebarCollapsed);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
  }, []);

  const showPersonInTree = useCallback((personId: string) => {
    setRootPersonId(personId);
    setSelectedPersonId(personId);
  }, []);

  const value = useMemo(
    () => ({
      rootPersonId,
      selectedPersonId,
      pathTargetId,
      generations,
      chartMode,
      searchOpen,
      sidebarCollapsed,
      mobileNavOpen,
      setRootPersonId,
      setSelectedPersonId,
      setPathTargetId,
      setGenerations,
      setChartMode,
      setSearchOpen,
      setSidebarCollapsed,
      setMobileNavOpen,
      showPersonInTree,
    }),
    [
      rootPersonId,
      selectedPersonId,
      pathTargetId,
      generations,
      chartMode,
      searchOpen,
      sidebarCollapsed,
      mobileNavOpen,
      setSidebarCollapsed,
      showPersonInTree,
    ],
  );

  return (
    <ArchiveUiContext.Provider value={value}>{children}</ArchiveUiContext.Provider>
  );
};
