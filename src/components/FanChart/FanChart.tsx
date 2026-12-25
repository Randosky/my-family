import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { select } from "d3-selection";
import { arc } from "d3-shape";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { getPerson } from "@archive";
import { buildFanSlots, getSlotLabelPoint, type FanSlot } from "../../lib/fanLayout";
import { formatShortName } from "../../lib/format";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./FanChart.module.css";
import clsx from "clsx";

const BRANCH_FILL: Record<FanSlot["branch"], string> = {
  self: "var(--branch-self)",
  father: "var(--branch-father)",
  mother: "var(--branch-mother)",
  paternalGrandfather: "var(--branch-pgf)",
  paternalGrandmother: "var(--branch-pgm)",
  maternalGrandfather: "var(--branch-mgf)",
  maternalGrandmother: "var(--branch-mgm)",
};

const INNER_HOLE = 62;
const RING_WIDTH = 86;

const arcGenerator = arc<FanSlot>()
  .innerRadius((slot) => slot.innerRadius)
  .outerRadius((slot) => slot.outerRadius)
  .startAngle((slot) => slot.startAngle)
  .endAngle((slot) => slot.endAngle)
  .padAngle(0.008);

/**
 * Считает посадку веера в текущий размер полотна.
 *
 * @param {number} width Ширина SVG.
 * @param {number} height Высота SVG.
 * @param {number} generations Число поколений предков.
 * @returns {{ x: number; y: number; k: number }} Начальный transform.
 */
const getFitTransform = (
  width: number,
  height: number,
  generations: number,
): { x: number; y: number; k: number } => {
  const outerRadius = INNER_HOLE + generations * RING_WIDTH;
  const scale = Math.min(
    (width * 0.9) / (outerRadius * 2),
    (height * 0.78) / outerRadius,
  );

  return {
    x: width / 2,
    y: height * (width < 720 ? 0.7 : 0.86),
    k: Math.max(0.45, scale),
  };
};

/**
 * Возвращает подпись сектора, если она помещается.
 *
 * @param {FanSlot} slot Сектор веера.
 * @returns {string} Текст подписи либо пустая строка.
 */
const getSlotLabel = (slot: FanSlot): string => {
  if (!slot.person || slot.generation === 0) {
    return "";
  }

  if (slot.generation <= 2) {
    return formatShortName(slot.person);
  }

  if (slot.generation === 3) {
    return slot.person.givenName ?? slot.person.displayName;
  }

  return slot.person.familyName ?? slot.person.givenName ?? "";
};

/**
 * Интерактивный полувеер предков с масштабом и выбором человека.
 *
 * @returns {ReactElement} Полотно веерного дерева.
 */
export const FanChart = (): ReactElement => {
  const {
    rootPersonId,
    selectedPersonId,
    generations,
    setGenerations,
    setSelectedPersonId,
    setChartMode,
    chartMode,
  } = useArchiveUi();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [zoomPercent, setZoomPercent] = useState(100);

  const slots = useMemo(
    () => buildFanSlots(rootPersonId, generations),
    [rootPersonId, generations],
  );
  const rootPerson = getPerson(rootPersonId);

  /** Подключает панорамирование, масштаб и повторную посадку при изменении размера. */
  useEffect(() => {
    const svgElement = svgRef.current;
    const wrapElement = wrapRef.current;

    if (!svgElement || !wrapElement) {
      return;
    }

    const svg = select(svgElement);
    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 4])
      .on("zoom", (event) => {
        setTransform({
          x: event.transform.x,
          y: event.transform.y,
          k: event.transform.k,
        });
        setZoomPercent(Math.round(event.transform.k * 100));
      });

    zoomRef.current = zoomBehavior;
    svg.call(zoomBehavior);

    const fit = (): void => {
      const width = wrapElement.clientWidth;
      const height = wrapElement.clientHeight;
      svgElement.setAttribute("width", String(width));
      svgElement.setAttribute("height", String(height));
      const next = getFitTransform(width, height, generations);
      svg.call(
        zoomBehavior.transform,
        zoomIdentity.translate(next.x, next.y).scale(next.k),
      );
    };

    fit();

    const observer = new ResizeObserver(() => {
      fit();
    });
    observer.observe(wrapElement);

    return () => {
      observer.disconnect();
      svg.on(".zoom", null);
    };
  }, [generations, rootPersonId]);

  /**
   * Меняет масштаб кнопками управления.
   *
   * @param {number} factor Множитель текущего масштаба.
   * @returns {void}
   */
  const scaleBy = (factor: number): void => {
    const svgElement = svgRef.current;
    const zoomBehavior = zoomRef.current;

    if (!svgElement || !zoomBehavior) {
      return;
    }

    select(svgElement).call(zoomBehavior.scaleBy, factor);
  };

  /** Возвращает веер к исходному положению. */
  const resetView = (): void => {
    const svgElement = svgRef.current;
    const wrapElement = wrapRef.current;
    const zoomBehavior = zoomRef.current;

    if (!svgElement || !wrapElement || !zoomBehavior) {
      return;
    }

    const next = getFitTransform(
      wrapElement.clientWidth,
      wrapElement.clientHeight,
      generations,
    );
    select(svgElement).call(
      zoomBehavior.transform,
      zoomIdentity.translate(next.x, next.y).scale(next.k),
    );
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <svg
        className={styles.svg}
        ref={svgRef}
        role="img"
        aria-label="Веерное дерево предков"
      >
        <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
          {slots.map((slot) => {
            const path = arcGenerator(slot) ?? "";
            const labelPoint = getSlotLabelPoint(slot);
            const isSelected = slot.person?.id === selectedPersonId;
            const degrees = (labelPoint.angle * 180) / Math.PI;
            const flip = labelPoint.angle > 0;
            const rotation = flip ? degrees - 90 : degrees + 90;
            const label = getSlotLabel(slot);

            return (
              <g key={slot.key}>
                <path
                  d={path}
                  className={clsx(
                    styles.slot,
                    !slot.person && styles.slotUnknown,
                    isSelected && styles.slotSelected,
                  )}
                  fill={slot.person ? BRANCH_FILL[slot.branch] : undefined}
                  onClick={() => {
                    if (slot.person) {
                      setSelectedPersonId(slot.person.id);
                    }
                  }}
                >
                  <title>
                    {slot.person
                      ? slot.person.displayName
                      : "Предок в этой позиции не установлен"}
                  </title>
                </path>
                {slot.generation === 0 && rootPerson && (
                  <text className={styles.rootLabel} textAnchor="middle" x={0} y={-22}>
                    {rootPerson.givenName ?? rootPerson.displayName}
                  </text>
                )}
                {label && (
                  <text
                    className={styles.label}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`translate(${labelPoint.x} ${labelPoint.y}) rotate(${rotation})`}
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className={styles.controls}>
        <select
          className={styles.select}
          id="generations-select"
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
          id="chart-mode-select"
          value={chartMode}
          onChange={(event) =>
            setChartMode(event.target.value === "pedigree" ? "pedigree" : "fan")
          }
        >
          <option value="fan">Веер</option>
          <option value="pedigree">Родословная схема</option>
        </select>
        <button
          type="button"
          className={styles.control}
          id="zoom-out-button"
          onClick={() => scaleBy(0.85)}
        >
          −
        </button>
        <button
          type="button"
          className={styles.control}
          id="zoom-reset-button"
          onClick={resetView}
        >
          {zoomPercent}%
        </button>
        <button
          type="button"
          className={styles.control}
          id="zoom-in-button"
          onClick={() => scaleBy(1.15)}
        >
          +
        </button>
      </div>
    </div>
  );
};
