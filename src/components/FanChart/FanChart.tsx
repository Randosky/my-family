import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { select } from "d3-selection";
import { arc } from "d3-shape";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { getLivePerson } from "@archive";
import { buildFanSlots, getSlotLabelLayout, type FanSlot } from "../../lib/fanLayout";
import { getAuntsUncles, getSiblings } from "../../lib/familyGraph";
import { formatLifeYears, formatShortName } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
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
    k: Math.max(0.42, scale),
  };
};

/**
 * Возвращает короткую подпись сектора.
 *
 * @param {FanSlot} slot Сектор веера.
 * @returns {string} Текст подписи либо пустая строка.
 */
const getSlotLabel = (slot: FanSlot): string => {
  if (!slot.person || slot.generation === 0) {
    return "";
  }

  if (slot.generation <= 2) {
    return slot.person.givenName ?? formatShortName(slot.person);
  }

  return slot.person.givenName ?? slot.person.familyName ?? "";
};

/**
 * Интерактивный полувеер предков с масштабом и выбором человека.
 *
 * @returns {ReactElement} Полотно веерного дерева.
 */
export const FanChart = (): ReactElement => {
  const archive = useArchiveData();
  const { rootPersonId, selectedPersonId, generations, setSelectedPersonId } =
    useArchiveUi();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [zoomPercent, setZoomPercent] = useState(100);
  const [hoverPersonId, setHoverPersonId] = useState<string | null>(null);

  const slots = useMemo(
    () => buildFanSlots(rootPersonId, generations),
    [rootPersonId, generations, archive.people, archive.relationships],
  );
  const rootPerson = getLivePerson(rootPersonId);
  const hoverPerson = hoverPersonId ? getLivePerson(hoverPersonId) : undefined;
  const siblings = getSiblings(rootPersonId);
  const auntsUncles = getAuntsUncles(rootPersonId);

  /** Подключает панорамирование и масштаб к SVG. */
  useEffect(() => {
    const svgElement = svgRef.current;
    const wrapElement = wrapRef.current;

    if (!svgElement || !wrapElement) {
      return;
    }

    const svg = select(svgElement);
    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 4])
      .filter((event) => {
        const target = event.target as Element | null;
        return !target?.closest("button, select, input, a");
      })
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
    const observer = new ResizeObserver(fit);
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
    <div className={styles.page}>
      <div className={styles.wrap} ref={wrapRef}>
        <svg
          className={styles.svg}
          ref={svgRef}
          role="img"
          aria-label="Веерное дерево предков"
        >
          <defs>
            {slots.map((slot) => (
              <clipPath key={`clip-${slot.key}`} id={`clip-${slot.key}`}>
                <path d={arcGenerator(slot) ?? ""} />
              </clipPath>
            ))}
          </defs>
          <g
            transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}
          >
            {slots.map((slot) => {
              const path = arcGenerator(slot) ?? "";
              const isSelected = slot.person?.id === selectedPersonId;
              const label = getSlotLabel(slot);
              const layout = getSlotLabelLayout(slot, label);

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
                    onMouseEnter={() => setHoverPersonId(slot.person?.id ?? null)}
                    onMouseLeave={() => setHoverPersonId(null)}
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
                    <text
                      className={styles.rootLabel}
                      textAnchor="middle"
                      x={0}
                      y={-18}
                    >
                      {rootPerson.givenName ?? rootPerson.displayName}
                    </text>
                  )}
                  {layout.fits && (
                    <text
                      className={styles.label}
                      x={layout.x}
                      y={layout.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      clipPath={`url(#clip-${slot.key})`}
                    >
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        {hoverPerson && (
          <div className={styles.hoverCard} role="status">
            <strong>{hoverPerson.displayName}</strong>
            <span>{formatLifeYears(hoverPerson) || hoverPerson.summary}</span>
          </div>
        )}
      </div>
      <div className={styles.relatives}>
        <p className={styles.relativesTitle}>Рядом с выбранным человеком</p>
        <div className={styles.chips}>
          {siblings.map((person) => (
            <button
              key={person.id}
              type="button"
              className={styles.chip}
              id={`fan-sibling-${person.id}`}
              onClick={() => setSelectedPersonId(person.id)}
            >
              Брат или сестра · {person.givenName ?? person.displayName}
            </button>
          ))}
          {auntsUncles.map((person) => (
            <button
              key={person.id}
              type="button"
              className={styles.chip}
              id={`fan-aunt-${person.id}`}
              onClick={() => setSelectedPersonId(person.id)}
            >
              Тётя или дядя · {person.givenName ?? person.displayName}
            </button>
          ))}
          {siblings.length === 0 && auntsUncles.length === 0 && (
            <span className={styles.emptyRelatives}>
              Братья, сёстры, тёти и дяди для этого человека в реестре не указаны.
            </span>
          )}
        </div>
      </div>
      <div className={styles.zoomBar}>
        <button type="button" className={styles.chip} onClick={() => scaleBy(0.85)}>
          −
        </button>
        <button type="button" className={styles.chip} onClick={resetView}>
          {zoomPercent}%
        </button>
        <button type="button" className={styles.chip} onClick={() => scaleBy(1.15)}>
          +
        </button>
      </div>
    </div>
  );
};
