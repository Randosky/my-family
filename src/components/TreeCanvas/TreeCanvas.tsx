import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
  type WheelEvent,
} from "react";
import { CARD_HEIGHT, CARD_WIDTH, type TreeLayout } from "../../lib/treeLayout";
import { PersonCard } from "../PersonCard/PersonCard";
import styles from "./TreeCanvas.module.css";

type TreeCanvasProps = {
  layout: TreeLayout;
  selectedPersonId: string | null;
  focusPersonId?: string | null;
  onSelect: (personId: string) => void;
  onCenter: (personId: string) => void;
};

type ViewTransform = {
  x: number;
  y: number;
  k: number;
};

/**
 * Интерактивный холст схемы: панорама, масштаб и карточки.
 *
 * @param {TreeCanvasProps} props Раскладка и обработчики выбора.
 * @returns {ReactElement} Холст дерева.
 */
export const TreeCanvas = ({
  layout,
  selectedPersonId,
  focusPersonId,
  onSelect,
  onCenter,
}: TreeCanvasProps): ReactElement => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null,
  );
  const [transform, setTransform] = useState<ViewTransform>({ x: 40, y: 40, k: 1 });
  const nodeById = useMemo(
    () => new Map(layout.nodes.map((node) => [node.id, node])),
    [layout.nodes],
  );

  const fitView = useCallback(() => {
    const canvas = canvasRef.current;

    if (!canvas || layout.width === 0) {
      return;
    }

    const scale = Math.min(
      (canvas.clientWidth - 48) / layout.width,
      (canvas.clientHeight - 48) / layout.height,
      1.15,
    );
    const k = Math.max(0.78, Math.min(scale, 1.05));
    setTransform({
      k,
      x: (canvas.clientWidth - layout.width * k) / 2,
      y: (canvas.clientHeight - layout.height * k) / 2,
    });
  }, [layout.height, layout.width]);

  const centerOn = useCallback(
    (personId: string) => {
      const canvas = canvasRef.current;
      const node = layout.nodes.find((item) => item.person?.id === personId);

      if (!canvas || !node) {
        return;
      }

      setTransform((current) => ({
        ...current,
        x: canvas.clientWidth / 2 - (node.x + CARD_WIDTH / 2) * current.k,
        y: canvas.clientHeight / 2 - (node.y + CARD_HEIGHT / 2) * current.k,
      }));
    },
    [layout.nodes],
  );

  useEffect(() => {
    fitView();
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const observer = new ResizeObserver(() => fitView());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [fitView]);

  useEffect(() => {
    if (focusPersonId) {
      centerOn(focusPersonId);
    }
  }, [centerOn, focusPersonId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;

      if (target?.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }

      if (event.key === "+" || event.key === "=") {
        setTransform((current) => ({ ...current, k: Math.min(2.4, current.k * 1.12) }));
      }

      if (event.key === "-" || event.key === "_") {
        setTransform((current) => ({
          ...current,
          k: Math.max(0.35, current.k / 1.12),
        }));
      }

      if (event.key === "0") {
        fitView();
      }

      if (event.key === "f" && !event.shiftKey && selectedPersonId) {
        centerOn(selectedPersonId);
      }

      if (event.key === "F" && event.shiftKey) {
        fitView();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [centerOn, fitView, selectedPersonId]);

  const zoomAt = (clientX: number, clientY: number, factor: number): void => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const cursorX = clientX - rect.left;
    const cursorY = clientY - rect.top;

    setTransform((current) => {
      const nextK = Math.min(2.4, Math.max(0.35, current.k * factor));
      const worldX = (cursorX - current.x) / current.k;
      const worldY = (cursorY - current.y) / current.k;
      return {
        k: nextK,
        x: cursorX - worldX * nextK,
        y: cursorY - worldY * nextK,
      };
    });
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>): void => {
    event.preventDefault();
    zoomAt(event.clientX, event.clientY, event.deltaY > 0 ? 0.92 : 1.08);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if ((event.target as HTMLElement).closest("button")) {
      return;
    }

    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: transform.x,
      panY: transform.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;

    if (!drag) {
      return;
    }

    setTransform((current) => ({
      ...current,
      x: drag.panX + (event.clientX - drag.x),
      y: drag.panY + (event.clientY - drag.y),
    }));
  };

  const handlePointerUp = (): void => {
    dragRef.current = null;
  };

  return (
    <div
      className={styles.canvas}
      ref={canvasRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <div
        className={styles.world}
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
        }}
      >
        <svg
          className={styles.edges}
          width={layout.width}
          height={layout.height}
          aria-hidden="true"
        >
          {layout.edges.map((edge) => {
            const from = nodeById.get(edge.fromId);
            const to = nodeById.get(edge.toId);

            if (!from || !to) {
              return null;
            }

            const upper = from.y <= to.y ? from : to;
            const lower = from.y <= to.y ? to : from;
            const x1 = upper.x + CARD_WIDTH / 2;
            const y1 = upper.y + CARD_HEIGHT;
            const x2 = lower.x + CARD_WIDTH / 2;
            const y2 = lower.y;
            const midY = (y1 + y2) / 2;

            return (
              <path
                key={edge.id}
                className={styles.edge}
                d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
              />
            );
          })}
        </svg>
        {layout.nodes.map((node) => (
          <div
            key={node.id}
            className={styles.node}
            style={{ left: node.x, top: node.y }}
          >
            <PersonCard
              person={node.person}
              role={node.role}
              selected={node.person?.id === selectedPersonId}
              onSelect={onSelect}
              onCenter={onCenter}
            />
          </div>
        ))}
      </div>
      <div className={styles.minimap} aria-hidden="true">
        {layout.nodes.map((node) => (
          <span
            key={node.id}
            className={styles.minimapNode}
            style={{
              left: `${(node.x / Math.max(layout.width, 1)) * 100}%`,
              top: `${(node.y / Math.max(layout.height, 1)) * 100}%`,
            }}
          />
        ))}
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.control}
          id="zoom-out-button"
          onClick={() =>
            setTransform((current) => ({
              ...current,
              k: Math.max(0.35, current.k / 1.12),
            }))
          }
        >
          −
        </button>
        <button
          type="button"
          className={styles.control}
          id="zoom-reset-button"
          onClick={fitView}
        >
          {Math.round(transform.k * 100)}%
        </button>
        <button
          type="button"
          className={styles.control}
          id="zoom-in-button"
          onClick={() =>
            setTransform((current) => ({
              ...current,
              k: Math.min(2.4, current.k * 1.12),
            }))
          }
        >
          +
        </button>
        <button
          type="button"
          className={styles.control}
          id="fit-tree-button"
          onClick={fitView}
        >
          Вписать
        </button>
      </div>
    </div>
  );
};
