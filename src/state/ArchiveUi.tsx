import {
  useCallback,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { archiveMeta } from "@archive";
import { ArchiveUiContext, type ChartMode } from "./archiveUiContext";

type ArchiveUiProviderProps = {
  children: ReactNode;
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
  const [generations, setGenerations] = useState(5);
  const [chartMode, setChartMode] = useState<ChartMode>("fan");
  const [searchOpen, setSearchOpen] = useState(false);

  const showPersonInTree = useCallback((personId: string) => {
    setRootPersonId(personId);
    setSelectedPersonId(personId);
  }, []);

  const value = useMemo(
    () => ({
      rootPersonId,
      selectedPersonId,
      generations,
      chartMode,
      searchOpen,
      setRootPersonId,
      setSelectedPersonId,
      setGenerations,
      setChartMode,
      setSearchOpen,
      showPersonInTree,
    }),
    [
      rootPersonId,
      selectedPersonId,
      generations,
      chartMode,
      searchOpen,
      showPersonInTree,
    ],
  );

  return (
    <ArchiveUiContext.Provider value={value}>{children}</ArchiveUiContext.Provider>
  );
};
