import { useMemo, type ReactElement } from "react";
import { buildAhnentafel } from "../../lib/familyGraph";
import { formatLifeYears } from "../../lib/format";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./PedigreeChart.module.css";

/**
 * Классическая схема предков по поколениям.
 *
 * @returns {ReactElement} Колонки родословной схемы.
 */
export const PedigreeChart = (): ReactElement => {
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
  }, [rootPersonId, generations]);

  return (
    <div className={styles.wrap}>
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
      <div className={styles.controls}>
        <select
          className={styles.select}
          id="pedigree-generations-select"
          value={generations}
          onChange={(event) => setGenerations(Number(event.target.value))}
        >
          {[3, 4, 5].map((value) => (
            <option key={value} value={value}>
              {value} поколений
            </option>
          ))}
        </select>
        <select
          className={styles.select}
          id="pedigree-mode-select"
          value={chartMode}
          onChange={(event) =>
            setChartMode(
              event.target.value === "pedigree" || event.target.value === "family"
                ? event.target.value
                : "fan",
            )
          }
        >
          <option value="fan">Веер</option>
          <option value="pedigree">Родословная схема</option>
          <option value="family">Семья</option>
        </select>
      </div>
    </div>
  );
};
