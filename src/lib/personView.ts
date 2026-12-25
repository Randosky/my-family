import type { Person } from "@archive";
import { getLivePlace } from "@archive";
import { formatInitials, formatLifeYears } from "./format";

/** Фамильная ветвь для окраски и фильтров. */
export type FamilyBranch =
  "Овинкины" | "Мастрюковы" | "Семеновы" | "Бутуевы" | "Другие";

const BRANCH_BY_NAME: Array<[RegExp, FamilyBranch]> = [
  [/овинкин/i, "Овинкины"],
  [/мастрюков/i, "Мастрюковы"],
  [/семенов|семёнов/i, "Семеновы"],
  [/бутуев/i, "Бутуевы"],
];

/**
 * Определяет фамильную ветвь человека по фамилии и девичьей фамилии.
 *
 * @param {Person} person Человек реестра.
 * @returns {FamilyBranch} Название ветви.
 */
export const getPersonBranch = (person: Person): FamilyBranch => {
  return getPersonBranches(person)[0] ?? "Другие";
};

/**
 * Возвращает все фамильные ветви человека, включая девичью фамилию.
 *
 * @param {Person} person Человек реестра.
 * @returns {FamilyBranch[]} Ветви без повторов.
 */
export const getPersonBranches = (person: Person): FamilyBranch[] => {
  const haystack = [person.familyName, person.maidenName, person.displayName]
    .filter(Boolean)
    .join(" ");
  const branches = BRANCH_BY_NAME.filter(([pattern]) => pattern.test(haystack)).map(
    ([, branch]) => branch,
  );

  return branches.length > 0 ? branches : ["Другие"];
};

/**
 * Возвращает цвет подложки ветви.
 *
 * @param {FamilyBranch} branch Фамильная ветвь.
 * @returns {string} CSS-цвет.
 */
export const getBranchColor = (branch: FamilyBranch): string => {
  if (branch === "Овинкины") {
    return "var(--branch-ovinkin)";
  }

  if (branch === "Мастрюковы") {
    return "var(--branch-mastryukov)";
  }

  if (branch === "Семеновы") {
    return "var(--branch-semenov)";
  }

  if (branch === "Бутуевы") {
    return "var(--branch-butuev)";
  }

  return "var(--branch-other)";
};

/** Краткая модель человека для карточек и инспектора. */
export type PersonCardModel = {
  id: string;
  displayName: string;
  givenName: string;
  initials: string;
  years: string;
  birthLabel: string;
  deathLabel: string;
  birthPlace: string;
  residence: string;
  maidenName: string;
  branch: FamilyBranch;
  summary: string;
};

/**
 * Собирает представление человека без выдуманных полей.
 *
 * @param {Person} person Человек реестра.
 * @returns {PersonCardModel} Данные для карточки.
 */
export const getPersonCardModel = (person: Person): PersonCardModel => {
  const birthPlace = person.birthPlaceId
    ? (getLivePlace(person.birthPlaceId)?.name ?? "")
    : "";
  const residence = (person.residencePlaceIds ?? [])
    .map((placeId) => getLivePlace(placeId)?.name ?? "")
    .filter(Boolean)
    .join(", ");

  return {
    id: person.id,
    displayName: person.displayName,
    givenName: person.givenName ?? person.displayName,
    initials: formatInitials(person),
    years: formatLifeYears(person),
    birthLabel: person.birth?.display ?? "",
    deathLabel: person.death?.display ?? "",
    birthPlace,
    residence,
    maidenName: person.maidenName ?? "",
    branch: getPersonBranch(person),
    summary: person.summary,
  };
};
