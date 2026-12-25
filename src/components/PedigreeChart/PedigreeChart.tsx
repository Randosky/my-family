import { useMemo, type ReactElement } from "react";
import { buildAhnentafel } from "../../lib/familyGraph";
import { formatLifeYears } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import { ChartToolbar } from "../ChartToolbar/ChartToolbar";
import styles from "./PedigreeChart.module.css";

/**
 * Классическая схема предков по поколениям.
 *
 * @returns {ReactElement} Колонки родословной схемы.
 */
export const PedigreeChart = (): ReactElement => {
  const archive = useArchiveData();
  const {
    rootPersonId,
    generations,
    setGenerations,
    setSelectedPersonId,
    setChartMode,
    chartMode,
  } = useArchiveUi();

  const columns = useMemo(() => {
    const table = buildAhnentafel(rootPersonId, generations);
    return Array.from({ length: generations + 1 }, (_, generation) => {
      const start = 2 ** generation;
      const end = 2 ** (generation + 1);
      return table.slice(start, end);
    });
  }, [rootPersonId, generations, archive.people, archive.relationships]);

  return (
    <div className={styles.wrap}>
      <ChartToolbar
        generations={generations}
        chartMode={chartMode}
        onGenerationsChange={setGenerations}
        onChartModeChange={setChartMode}
      />
      <div className={styles.board}>
        {columns.map((column, generation) => (
          <div className={styles.column} key={generation}>
            {column.map((person, index) =>
              person ? (
                <button
                  type="button"
                  className={styles.card}
                  key={person.id + String(index)}
                  onClick={() => setSelectedPersonId(person.id)}
                >
                  <span className={styles.name}>{person.displayName}</span>
                  <span className={styles.meta}>
                    {formatLifeYears(person) || "даты не указаны"}
                  </span>
                </button>
              ) : (
                <div className={styles.empty} key={`empty-${generation}-${index}`}>
                  Не установлено
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
