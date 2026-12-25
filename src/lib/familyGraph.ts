import {
  getArchiveData,
  getLivePerson,
  type Person,
  type Relationship,
} from "@archive";

const getPerson = getLivePerson;

/** Связи, которые можно показывать как установленные или исследовательские. */
const VISIBLE_PARENT_STATUSES = new Set([
  "family",
  "research",
  "archive",
  "correspondence",
]);

/**
 * Возвращает все связи человека.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Relationship[]} Связи, где человек участвует.
 */
export const getPersonRelationships = (personId: string): Relationship[] => {
  return getArchiveData().relationships.filter(
    (relationship) =>
      relationship.fromId === personId || relationship.toId === personId,
  );
};

/**
 * Возвращает родителей человека. Гипотетические связи в веер не входят.
 *
 * @param {string} personId Идентификатор человека.
 * @param {boolean} includeHypotheses Включать ли гипотетические родительские связи.
 * @returns {{ father?: Person; mother?: Person; others: Person[] }} Родители по полу.
 */
export const getParents = (
  personId: string,
  includeHypotheses = false,
): { father?: Person; mother?: Person; others: Person[] } => {
  const parentLinks = getArchiveData().relationships.filter((relationship) => {
    if (relationship.type !== "parent" || relationship.toId !== personId) {
      return false;
    }

    if (includeHypotheses) {
      return true;
    }

    return VISIBLE_PARENT_STATUSES.has(relationship.status);
  });

  const parents = parentLinks
    .map((relationship) => getPerson(relationship.fromId))
    .filter((person): person is Person => Boolean(person));

  const father = parents.find((person) => person.sex === "male");
  const mother = parents.find((person) => person.sex === "female");
  const others = parents.filter((person) => person !== father && person !== mother);

  return { father, mother, others };
};

/**
 * Возвращает детей человека.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Person[]} Дети в порядке реестра.
 */
export const getChildren = (personId: string): Person[] => {
  const childIds = getArchiveData()
    .relationships.filter(
      (relationship) =>
        relationship.type === "parent" && relationship.fromId === personId,
    )
    .map((relationship) => relationship.toId);

  return getArchiveData().people.filter((person) => childIds.includes(person.id));
};

/**
 * Возвращает супругов человека.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Person[]} Супруги.
 */
export const getSpouses = (personId: string): Person[] => {
  const spouseIds = getArchiveData()
    .relationships.filter((relationship) => relationship.type === "spouse")
    .flatMap((relationship) => {
      if (relationship.fromId === personId) {
        return [relationship.toId];
      }

      if (relationship.toId === personId) {
        return [relationship.fromId];
      }

      return [];
    });

  return getArchiveData().people.filter((person) => spouseIds.includes(person.id));
};

/**
 * Возвращает братьев и сестёр по общим родителям.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Person[]} Сиблинги.
 */
export const getSiblings = (personId: string): Person[] => {
  const { father, mother, others } = getParents(personId, true);
  const parentIds = [
    father?.id,
    mother?.id,
    ...others.map((person) => person.id),
  ].filter((id): id is string => Boolean(id));

  if (parentIds.length === 0) {
    return [];
  }

  const siblingIds = new Set<string>();

  parentIds.forEach((parentId) => {
    getChildren(parentId).forEach((child) => {
      if (child.id !== personId) {
        siblingIds.add(child.id);
      }
    });
  });

  return getArchiveData().people.filter((person) => siblingIds.has(person.id));
};

/**
 * Возвращает братьев и сестёр родителей — тёть и дядь.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Person[]} Тёти и дяди.
 */
export const getAuntsUncles = (personId: string): Person[] => {
  const { father, mother, others } = getParents(personId, true);
  const parentIds = [
    father?.id,
    mother?.id,
    ...others.map((person) => person.id),
  ].filter((id): id is string => Boolean(id));
  const relativeIds = new Set<string>();

  parentIds.forEach((parentId) => {
    getSiblings(parentId).forEach((sibling) => relativeIds.add(sibling.id));
  });

  return getArchiveData().people.filter((person) => relativeIds.has(person.id));
};

/**
 * Строит таблицу предков Ahnentafel для веера.
 * Индекс 1 — корневой человек, 2 — отец, 3 — мать.
 *
 * @param {string} rootPersonId Корневой человек.
 * @param {number} generations Число поколений предков, не считая корня.
 * @returns {Array<Person | null>} Массив длиной 2^(generations+1).
 */
export const buildAhnentafel = (
  rootPersonId: string,
  generations: number,
): Array<Person | null> => {
  const size = 2 ** (generations + 1);
  const table: Array<Person | null> = Array.from({ length: size }, () => null);
  table[1] = getPerson(rootPersonId) ?? null;

  for (let index = 1; index < 2 ** generations; index += 1) {
    const person = table[index];

    if (!person) {
      continue;
    }

    const { father, mother } = getParents(person.id);
    table[index * 2] = father ?? null;
    table[index * 2 + 1] = mother ?? null;
  }

  return table;
};

/**
 * Возвращает всех потомков человека в ширину.
 *
 * @param {string} personId Идентификатор предка.
 * @returns {Person[]} Потомки без самого предка.
 */
export const getDescendants = (personId: string): Person[] => {
  const result: Person[] = [];
  const queue = [...getChildren(personId)];
  const seen = new Set<string>([personId]);

  while (queue.length > 0) {
    const person = queue.shift();

    if (!person || seen.has(person.id)) {
      continue;
    }

    seen.add(person.id);
    result.push(person);
    queue.push(...getChildren(person.id));
  }

  return result;
};

/**
 * Ищет кратчайший путь родства по родительским и супружеским связям.
 *
 * @param {string} fromId Начальный человек.
 * @param {string} toId Конечный человек.
 * @returns {Person[]} Цепочка людей либо пустой массив.
 */
export const findKinshipPath = (fromId: string, toId: string): Person[] => {
  if (fromId === toId) {
    const person = getPerson(fromId);
    return person ? [person] : [];
  }

  const neighbors = (personId: string): string[] => {
    const ids = new Set<string>();
    const parents = getParents(personId, true);
    [parents.father, parents.mother, ...parents.others].forEach((person) => {
      if (person) {
        ids.add(person.id);
      }
    });
    getChildren(personId).forEach((person) => ids.add(person.id));
    getSpouses(personId).forEach((person) => ids.add(person.id));
    getSiblings(personId).forEach((person) => ids.add(person.id));
    return [...ids];
  };

  const queue = [fromId];
  const previous = new Map<string, string | null>([[fromId, null]]);

  while (queue.length > 0) {
    const current = queue.shift();

    if (!current) {
      break;
    }

    for (const nextId of neighbors(current)) {
      if (previous.has(nextId)) {
        continue;
      }

      previous.set(nextId, current);

      if (nextId === toId) {
        const path: Person[] = [];
        let cursor: string | null = toId;

        while (cursor) {
          const person = getPerson(cursor);

          if (person) {
            path.unshift(person);
          }

          cursor = previous.get(cursor) ?? null;
        }

        return path;
      }

      queue.push(nextId);
    }
  }

  return [];
};

/**
 * Подписывает соседнюю связь в пути родства.
 *
 * @param {Person} from Первый человек.
 * @param {Person} to Второй человек.
 * @returns {string} Краткая подпись связи.
 */
export const describeAdjacentKinship = (from: Person, to: Person): string => {
  if (getSpouses(from.id).some((person) => person.id === to.id)) {
    return "супруги";
  }

  if (getChildren(from.id).some((person) => person.id === to.id)) {
    return "родитель";
  }

  if (getParents(from.id, true).father?.id === to.id) {
    return "отец";
  }

  if (getParents(from.id, true).mother?.id === to.id) {
    return "мать";
  }

  if (getSiblings(from.id).some((person) => person.id === to.id)) {
    return "брат или сестра";
  }

  return "родственная связь";
};

/**
 * Ищет людей, места и события по строке.
 *
 * @param {string} query Поисковая строка.
 * @returns {Person[]} Подходящие люди.
 */
export const searchPeople = (query: string): Person[] => {
  const normalized = query.trim().toLocaleLowerCase("ru");
  const registry = getArchiveData().people;

  if (!normalized) {
    return registry;
  }

  return registry.filter((person) => {
    const haystack = [
      person.displayName,
      person.maidenName,
      person.summary,
      person.biography.join(" "),
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("ru");

    return haystack.includes(normalized);
  });
};
