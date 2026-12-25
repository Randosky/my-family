import type { Person } from "@archive";
import { buildAhnentafel } from "./familyGraph";

/** Ветвь веера относительно корневого человека. */
export type FanBranch =
  | "self"
  | "father"
  | "mother"
  | "paternalGrandfather"
  | "paternalGrandmother"
  | "maternalGrandfather"
  | "maternalGrandmother";

/** Сектор веера, готовый к отрисовке. */
export type FanSlot = {
  key: string;
  generation: number;
  index: number;
  ahnentafel: number;
  person: Person | null;
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  branch: FanBranch;
};

/** Посадка подписи внутри сектора. */
export type SlotLabelLayout = {
  x: number;
  y: number;
  fits: boolean;
};

const BRANCH_BY_GRANDPARENT: FanBranch[] = [
  "paternalGrandfather",
  "paternalGrandmother",
  "maternalGrandfather",
  "maternalGrandmother",
];

/**
 * Определяет цвет ветви по позиции в таблице предков.
 *
 * @param {number} ahnentafel Номер Ahnentafel.
 * @returns {FanBranch} Ветвь для окраски сектора.
 */
export const getFanBranch = (ahnentafel: number): FanBranch => {
  if (ahnentafel === 1) {
    return "self";
  }

  if (ahnentafel === 2) {
    return "father";
  }

  if (ahnentafel === 3) {
    return "mother";
  }

  let cursor = ahnentafel;

  while (cursor > 7) {
    cursor = Math.floor(cursor / 2);
  }

  return BRANCH_BY_GRANDPARENT[cursor - 4] ?? "self";
};

/**
 * Строит геометрию полувеера предков.
 *
 * @param {string} rootPersonId Корневой человек.
 * @param {number} generations Число поколений предков.
 * @returns {FanSlot[]} Сектора от корня к внешнему кольцу.
 */
export const buildFanSlots = (rootPersonId: string, generations: number): FanSlot[] => {
  const ahnentafel = buildAhnentafel(rootPersonId, generations);
  const slots: FanSlot[] = [];
  const innerHole = 62;
  const ringWidth = 86;

  slots.push({
    key: "root",
    generation: 0,
    index: 0,
    ahnentafel: 1,
    person: ahnentafel[1],
    startAngle: -Math.PI / 2,
    endAngle: Math.PI / 2,
    innerRadius: 0,
    outerRadius: innerHole,
    branch: "self",
  });

  for (let generation = 1; generation <= generations; generation += 1) {
    const count = 2 ** generation;
    const span = Math.PI / count;
    const innerRadius = innerHole + (generation - 1) * ringWidth;
    const outerRadius = innerRadius + ringWidth;

    for (let index = 0; index < count; index += 1) {
      const number = count + index;
      const startAngle = -Math.PI / 2 + index * span;
      const endAngle = startAngle + span;

      slots.push({
        key: `${generation}-${index}`,
        generation,
        index,
        ahnentafel: number,
        person: ahnentafel[number] ?? null,
        startAngle,
        endAngle,
        innerRadius,
        outerRadius,
        branch: getFanBranch(number),
      });
    }
  }

  return slots;
};

/**
 * Возвращает точку на середине сектора для подписи.
 *
 * @param {FanSlot} slot Сектор веера.
 * @returns {{ x: number; y: number; angle: number }} Координаты и угол подписи.
 */
export const getSlotLabelPoint = (
  slot: FanSlot,
): { x: number; y: number; angle: number } => {
  const angle = (slot.startAngle + slot.endAngle) / 2;
  const radius = (slot.innerRadius + slot.outerRadius) / 2;

  return {
    x: Math.sin(angle) * radius,
    y: -Math.cos(angle) * radius,
    angle,
  };
};

/**
 * Оценивает, помещается ли горизонтальная подпись в сектор.
 *
 * @param {FanSlot} slot Сектор веера.
 * @param {string} label Текст подписи.
 * @returns {SlotLabelLayout} Координаты и признак, что текст можно показать.
 */
export const getSlotLabelLayout = (slot: FanSlot, label: string): SlotLabelLayout => {
  const point = getSlotLabelPoint(slot);

  if (!label || slot.generation === 0) {
    return { x: point.x, y: point.y, fits: false };
  }

  const span = slot.endAngle - slot.startAngle;
  const radius = (slot.innerRadius + slot.outerRadius) / 2;
  const radial = slot.outerRadius - slot.innerRadius;
  const tangential = radius * span;
  const horizontalRoom =
    Math.abs(Math.sin(point.angle)) * radial * 0.86 +
    Math.abs(Math.cos(point.angle)) * tangential * 0.72;
  const estimatedWidth = label.length * 7.2;

  return {
    x: point.x,
    y: point.y,
    fits: estimatedWidth + 8 < horizontalRoom && radial >= 28,
  };
};
