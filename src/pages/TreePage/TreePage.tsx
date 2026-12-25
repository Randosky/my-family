import { useMemo, type ReactElement } from "react";
import { FanChart } from "../../components/FanChart/FanChart";
import { TreeCanvas } from "../../components/TreeCanvas/TreeCanvas";
import { findKinshipPath } from "../../lib/familyGraph";
import {
  layoutClassicTree,
  layoutDescendants,
  layoutFamilyNetwork,
  layoutKinshipPath,
} from "../../lib/treeLayout";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import type { ChartMode } from "../../state/archiveUiContext";
import styles from "./TreePage.module.css";
import clsx from "clsx";

const MODES: Array<[ChartMode, string]> = [
  ["classic", "Классическое"],
  ["fan", "Веер"],
  ["descendants", "Потомки"],
  ["network", "Семейная сеть"],
  ["path", "Путь родства"],
];

/**
 * Страница родословной с переключаемыми режимами отображения.
 *
 * @returns {ReactElement} Холст выбранного режима.
 */
export const TreePage = (): ReactElement => {
  const archive = useArchiveData();
  const {
    rootPersonId,
    selectedPersonId,
    pathTargetId,
    generations,
    chartMode,
    setGenerations,
    setChartMode,
    setSelectedPersonId,
    setPathTargetId,
    showPersonInTree,
  } = useArchiveUi();
  const root = archive.people.find((person) => person.id === rootPersonId);

  const layout = useMemo(() => {
    if (chartMode === "classic") {
      return layoutClassicTree(rootPersonId, generations);
    }

    if (chartMode === "descendants") {
      return layoutDescendants(rootPersonId);
    }

    if (chartMode === "network") {
      return layoutFamilyNetwork(rootPersonId);
    }

    if (chartMode === "path") {
      const path = pathTargetId ? findKinshipPath(rootPersonId, pathTargetId) : [];
      return layoutKinshipPath(path);
    }

    return { nodes: [], edges: [], width: 0, height: 0 };
  }, [
    chartMode,
    generations,
    pathTargetId,
    rootPersonId,
    archive.people,
    archive.relationships,
  ]);

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <h1 className={styles.title}>
          {root ? `Родословная · ${root.displayName}` : "Родословная"}
        </h1>
        <div className={styles.segment} role="group" aria-label="Режим дерева">
          {MODES.map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              id={`chart-mode-${mode}`}
              className={clsx(
                styles.control,
                chartMode === mode && styles.controlActive,
              )}
              onClick={() => setChartMode(mode)}
            >
              {label}
            </button>
          ))}
        </div>
        {(chartMode === "classic" || chartMode === "fan") && (
          <div className={styles.segment} role="group" aria-label="Число поколений">
            {[3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                id={`generations-${value}`}
                className={clsx(
                  styles.control,
                  generations === value && styles.controlActive,
                )}
                onClick={() => setGenerations(value)}
              >
                {value} пок.
              </button>
            ))}
          </div>
        )}
      </div>
      {chartMode === "path" && (
        <div className={styles.pathBar}>
          <span>Путь от центра дерева до</span>
          <select
            className={styles.pathSelect}
            id="path-target-select"
            value={pathTargetId ?? ""}
            onChange={(event) => setPathTargetId(event.target.value || null)}
          >
            <option value="">Выберите человека</option>
            {archive.people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.displayName}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className={styles.stage} key={chartMode}>
        {chartMode === "fan" ? (
          <FanChart />
        ) : chartMode === "path" && layout.nodes.length === 0 ? (
          <p className={styles.empty}>
            Выберите второго человека, чтобы построить путь родства.
          </p>
        ) : (
          <TreeCanvas
            layout={layout}
            selectedPersonId={selectedPersonId}
            onSelect={setSelectedPersonId}
            onCenter={showPersonInTree}
          />
        )}
      </div>
    </div>
  );
};
