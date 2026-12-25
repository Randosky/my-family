import type { ReactElement } from "react";
import { FamilyBoard } from "../../components/FamilyBoard/FamilyBoard";
import { FanChart } from "../../components/FanChart/FanChart";
import { PedigreeChart } from "../../components/PedigreeChart/PedigreeChart";
import { useArchiveUi } from "../../state/useArchiveUi";

/**
 * Страница родословного дерева.
 *
 * @returns {ReactElement} Веер, схема предков или доска семьи.
 */
export const TreePage = (): ReactElement => {
  const { chartMode } = useArchiveUi();

  if (chartMode === "pedigree") {
    return <PedigreeChart />;
  }

  if (chartMode === "family") {
    return <FamilyBoard />;
  }

  return <FanChart />;
};
