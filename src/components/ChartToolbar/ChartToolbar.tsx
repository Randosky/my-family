import type { ReactElement } from "react";
import type { ChartMode } from "../../state/archiveUiContext";
import styles from "./ChartToolbar.module.css";
import clsx from "clsx";

type ChartToolbarProps = {
  generations: number;
  chartMode: ChartMode;
  zoomPercent?: number;
  onGenerationsChange: (generations: number) => void;
  onChartModeChange: (mode: ChartMode) => void;
  onZoomOut?: () => void;
  onZoomReset?: () => void;
  onZoomIn?: () => void;
};

/**
 * Общие кнопки вида дерева, поколений и масштаба.
 *
 * @param {ChartToolbarProps} props Текущий режим и обработчики.
 * @returns {ReactElement} Панель управления деревом.
 */
export const ChartToolbar = ({
  generations,
  chartMode,
  zoomPercent,
  onGenerationsChange,
  onChartModeChange,
  onZoomOut,
  onZoomReset,
  onZoomIn,
}: ChartToolbarProps): ReactElement => {
  return (
    <div className={styles.toolbar}>
      <div className={styles.segment} role="group" aria-label="Вид дерева">
        {(
          [
            ["classic", "Классическое"],
            ["fan", "Веер"],
            ["descendants", "Потомки"],
            ["network", "Сеть"],
            ["path", "Путь"],
          ] as Array<[ChartMode, string]>
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            id={`chart-mode-${mode}`}
            className={clsx(styles.control, chartMode === mode && styles.controlActive)}
            onClick={() => onChartModeChange(mode)}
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
              onClick={() => onGenerationsChange(value)}
            >
              {value} пок.
            </button>
          ))}
        </div>
      )}
      <div className={styles.spacer} />
      {onZoomOut && onZoomReset && onZoomIn && (
        <div className={styles.segment} role="group" aria-label="Масштаб">
          <button
            type="button"
            className={styles.control}
            id="zoom-out-button"
            onClick={onZoomOut}
          >
            −
          </button>
          <button
            type="button"
            className={styles.control}
            id="zoom-reset-button"
            onClick={onZoomReset}
          >
            {zoomPercent ?? 100}%
          </button>
          <button
            type="button"
            className={styles.control}
            id="zoom-in-button"
            onClick={onZoomIn}
          >
            +
          </button>
        </div>
      )}
    </div>
  );
};
