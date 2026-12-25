import type { ReactElement } from "react";
import { FanChart } from "../../components/FanChart/FanChart";
import { PedigreeChart } from "../../components/PedigreeChart/PedigreeChart";
import { useArchiveUi } from "../../state/useArchiveUi";

/**
 * Страница родословного дерева.
 *
 * @returns {ReactElement} Веер или классическая схема.
 */
export const TreePage = (): ReactElement => {
  const { chartMode } = useArchiveUi();

  if (chartMode === "pedigree") {
    return <PedigreeChart />;
  }

  return <FanChart />;
};
