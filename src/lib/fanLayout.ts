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
 * Строит дугу для подписи внутри сектора.
 *
 * @param {FanSlot} slot Сектор веера.
 * @returns {string} SVG-путь дуги.
 */
export const getSlotLabelArc = (slot: FanSlot): string => {
  const radius = (slot.innerRadius + slot.outerRadius) / 2;
  const startX = Math.sin(slot.startAngle) * radius;
  const startY = -Math.cos(slot.startAngle) * radius;
  const endX = Math.sin(slot.endAngle) * radius;
  const endY = -Math.cos(slot.endAngle) * radius;
  const largeArc = slot.endAngle - slot.startAngle > Math.PI ? 1 : 0;

  return `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY}`;
};

/**
 * Проверяет, помещается ли подпись в сектор.
 *
 * @param {FanSlot} slot Сектор веера.
 * @param {string} label Текст подписи.
 * @returns {boolean} true, если текст можно показать внутри дуги.
 */
export const canFitSlotLabel = (slot: FanSlot, label: string): boolean => {
  if (!label || slot.generation === 0) {
    return false;
  }

  const radius = (slot.innerRadius + slot.outerRadius) / 2;
  const arcLength = radius * (slot.endAngle - slot.startAngle);
  return label.length * 6.4 < arcLength - 8;
};
