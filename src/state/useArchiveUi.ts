import { useContext } from "react";
import { ArchiveUiContext, type ArchiveUiValue } from "./archiveUiContext";

/**
 * Возвращает состояние интерфейса архива.
 *
 * @returns {ArchiveUiValue} Текущее состояние и сеттеры.
 */
export const useArchiveUi = (): ArchiveUiValue => {
  const value = useContext(ArchiveUiContext);

  if (!value) {
    throw new Error("useArchiveUi должен вызываться внутри ArchiveUiProvider");
  }

  return value;
};
