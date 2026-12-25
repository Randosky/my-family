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
