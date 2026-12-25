import { useSyncExternalStore } from "react";
import {
  getArchiveData,
  getArchiveVersion,
  subscribeArchive,
  type ArchiveData,
} from "@archive";

/**
 * Подписывает компонент на текущий снимок архива.
 *
 * @returns {ArchiveData} Актуальные данные архива.
 */
export const useArchiveData = (): ArchiveData => {
  useSyncExternalStore(subscribeArchive, getArchiveVersion, getArchiveVersion);
  return getArchiveData();
};
