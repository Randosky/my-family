import { hierarchy, tree, type HierarchyPointNode } from "d3-hierarchy";
import type { Person } from "@archive";
import {
  getAuntsUncles,
  getChildren,
  getParents,
  getSiblings,
  getSpouses,
} from "./familyGraph";
import { getLivePerson } from "@archive";

export const CARD_WIDTH = 220;
export const CARD_HEIGHT = 108;
export const NODE_GAP_X = 28;
export const NODE_GAP_Y = 84;

/** Узел схемы с координатами карточки. */
export type LayoutNode = {
  id: string;
  person: Person | null;
  x: number;
  y: number;
  role: string;
};

/** Ребро между двумя узлами. */
export type LayoutEdge = {
  id: string;
  fromId: string;
  toId: string;
};

/** Готовая раскладка холста. */
export type TreeLayout = {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  width: number;
  height: number;
};

type AncestorDatum = {
  id: string;
  person: Person | null;
  role: string;
  children: AncestorDatum[];
};

/**
 * Строит иерархию предков для классического дерева.
 *
 * @param {string} personId Корневой человек.
 * @param {number} generations Глубина предков.
 * @param {string} role Роль узла.
 * @returns {AncestorDatum} Корень иерархии.
 */
const buildAncestorDatum = (
  personId: string,
  generations: number,
  role: string,
): AncestorDatum => {
  const person = getLivePerson(personId) ?? null;
  const children: AncestorDatum[] = [];

  if (generations > 0 && person) {
    const parents = getParents(person.id);
    const slots: Array<[Person | undefined, string]> = [
      [parents.father, "Отец"],
      [parents.mother, "Мать"],
    ];

    slots.forEach(([parent, parentRole]) => {
      if (parent) {
        children.push(buildAncestorDatum(parent.id, generations - 1, parentRole));
      }
    });
  }

  return {
    id: person?.id ?? personId,
    person,
    role,
    children,
  };
};

/**
 * Раскладывает классическое дерево предков.
 *
 * @param {string} rootPersonId Корневой человек.
 * @param {number} generations Число поколений предков.
 * @returns {TreeLayout} Узлы и связи.
 */
export const layoutClassicTree = (
  rootPersonId: string,
  generations: number,
): TreeLayout => {
  const root = hierarchy(
    buildAncestorDatum(rootPersonId, generations, "Выбранный человек"),
  );
  const laid = tree<AncestorDatum>().nodeSize([
    CARD_WIDTH + NODE_GAP_X,
    CARD_HEIGHT + NODE_GAP_Y,
  ])(root) as HierarchyPointNode<AncestorDatum>;

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = 0;

  laid.each((node) => {
    const x = node.x;
    const y = node.y;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    nodes.push({
      id: node.data.id,
      person: node.data.person,
      x: x - CARD_WIDTH / 2,
      y,
      role: node.data.role,
    });

    if (node.parent) {
      edges.push({
        id: `${node.parent.data.id}-${node.data.id}`,
        fromId: node.parent.data.id,
        toId: node.data.id,
      });
    }
  });

  const offsetX = -minX + CARD_WIDTH;
  nodes.forEach((node) => {
    node.x += offsetX;
    node.y = maxY - node.y;
  });

  return {
    nodes,
    edges,
    width: maxX - minX + CARD_WIDTH * 2,
    height: maxY + CARD_HEIGHT + 48,
  };
}

type DescendantDatum = {
  id: string;
  person: Person;
  children: DescendantDatum[];
};

/**
 * Раскладывает дерево потомков выбранного человека.
 *
 * @param {string} rootPersonId Предок, от которого строится схема.
 * @returns {TreeLayout} Узлы и связи.
 */
export const layoutDescendants = (rootPersonId: string): TreeLayout => {
  const rootPerson = getLivePerson(rootPersonId);

  if (!rootPerson) {
    return { nodes: [], edges: [], width: 0, height: 0 };
  }

  const build = (person: Person, seen: Set<string>): DescendantDatum => {
    seen.add(person.id);
    return {
      id: person.id,
      person,
      children: getChildren(person.id)
        .filter((child) => !seen.has(child.id))
        .map((child) => build(child, seen)),
    };
  };

  const root = hierarchy(build(rootPerson, new Set()));
  const laid = tree<DescendantDatum>().nodeSize([
    CARD_WIDTH + NODE_GAP_X,
    CARD_HEIGHT + NODE_GAP_Y,
  ])(root);

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = 0;

  laid.each((node) => {
    minX = Math.min(minX, node.x);
    maxX = Math.max(maxX, node.x);
    maxY = Math.max(maxY, node.y);
    nodes.push({
      id: node.data.id,
      person: node.data.person,
      x: node.x - CARD_WIDTH / 2,
      y: node.y,
      role: node.depth === 0 ? "Предок" : "Потомок",
    });

    if (node.parent) {
      edges.push({
        id: `${node.parent.data.id}-${node.data.id}`,
        fromId: node.parent.data.id,
        toId: node.data.id,
      });
    }
  });

  const offsetX = -minX + CARD_WIDTH;
  nodes.forEach((node) => {
    node.x += offsetX;
  });

  return {
    nodes,
    edges,
    width: Math.max(maxX - minX + CARD_WIDTH * 2, CARD_WIDTH + 48),
    height: maxY + CARD_HEIGHT + 48,
  };
};

/**
 * Раскладывает семейную сеть вокруг выбранного человека.
 *
 * @param {string} rootPersonId Центр сети.
 * @returns {TreeLayout} Узлы и связи.
 */
export const layoutFamilyNetwork = (rootPersonId: string): TreeLayout => {
  const root = getLivePerson(rootPersonId);

  if (!root) {
    return { nodes: [], edges: [], width: 0, height: 0 };
  }

  const parents = getParents(root.id, true);
  const parentPeople = [parents.father, parents.mother, ...parents.others].filter(
    (person): person is Person => Boolean(person),
  );
  const grandparents = parentPeople.flatMap((parent) => {
    const next = getParents(parent.id, true);
    return [next.father, next.mother, ...next.others].filter(
      (person): person is Person => Boolean(person),
    );
  });
  const auntsUncles = getAuntsUncles(root.id);
  const paternalAunts = parents.father
    ? getSiblings(parents.father.id)
    : [];
  const maternalAunts = parents.mother
    ? getSiblings(parents.mother.id)
    : [];
  const rows: Array<{ role: string; people: Person[] }> = [
    { role: "Бабушка или дедушка", people: uniquePeople(grandparents) },
    {
      role: "Родитель",
      people: uniquePeople([
        ...paternalAunts,
        ...parentPeople,
        ...maternalAunts,
      ]),
    },
    {
      role: "Семья",
      people: uniquePeople([...getSiblings(root.id), root, ...getSpouses(root.id)]),
    },
    { role: "Ребёнок", people: getChildren(root.id) },
  ].filter((row) => row.people.length > 0);

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  const column = CARD_WIDTH + NODE_GAP_X;
  let maxCount = 1;

  rows.forEach((row) => {
    maxCount = Math.max(maxCount, row.people.length);
  });

  const width = maxCount * column + 48;

  rows.forEach((row, rowIndex) => {
    const rowWidth = row.people.length * column;
    const startX = (width - rowWidth) / 2 + CARD_WIDTH / 2;

    row.people.forEach((person, index) => {
      nodes.push({
        id: person.id,
        person,
        x: startX + index * column - CARD_WIDTH / 2,
        y: 24 + rowIndex * (CARD_HEIGHT + NODE_GAP_Y),
        role:
          person.id === root.id
            ? "Выбранный человек"
            : auntsUncles.some((item) => item.id === person.id)
              ? "Тётя или дядя"
              : getSiblings(root.id).some((item) => item.id === person.id)
                ? "Брат или сестра"
                : row.role,
      });
    });
  });

  const nodeIds = new Set(nodes.map((node) => node.id));
  nodes.forEach((node) => {
    if (!node.person) {
      return;
    }

    getChildren(node.person.id).forEach((child) => {
      if (nodeIds.has(child.id)) {
        edges.push({
          id: `${node.id}-${child.id}`,
          fromId: node.id,
          toId: child.id,
        });
      }
    });
  });

  return {
    nodes,
    edges,
    width,
    height: rows.length * (CARD_HEIGHT + NODE_GAP_Y) + 24,
  };
};

/**
 * Раскладывает путь родства вертикальной цепочкой.
 *
 * @param {Person[]} path Люди пути.
 * @returns {TreeLayout} Узлы и связи.
 */
export const layoutKinshipPath = (path: Person[]): TreeLayout => {
  const nodes = path.map((person, index) => ({
    id: person.id,
    person,
    x: 48,
    y: 24 + index * (CARD_HEIGHT + 56),
    role: index === 0 ? "Начало" : index === path.length - 1 ? "Конец" : "Связь",
  }));
  const edges = path.slice(1).map((person, index) => ({
    id: `${path[index].id}-${person.id}`,
    fromId: path[index].id,
    toId: person.id,
  }));

  return {
    nodes,
    edges,
    width: CARD_WIDTH + 96,
    height: Math.max(path.length, 1) * (CARD_HEIGHT + 56) + 24,
  };
};

/**
 * Убирает повторы людей, сохраняя порядок.
 *
 * @param {Person[]} people Исходный список.
 * @returns {Person[]} Список без повторов.
 */
const uniquePeople = (people: Person[]): Person[] => {
  const seen = new Set<string>();
  return people.filter((person) => {
    if (seen.has(person.id)) {
      return false;
    }

    seen.add(person.id);
    return true;
  });
};
