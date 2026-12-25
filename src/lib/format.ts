import type { FactStatus, Person } from "@archive";

const STATUS_LABELS: Record<FactStatus, string> = {
  family: "Семейное свидетельство",
  research: "Семейное исследование",
  archive: "Архивная запись",
  correspondence: "Переписка",
  hypothesis: "Гипотеза",
  unknown: "Неизвестно",
};

/**
 * Возвращает человекочитаемую подпись статуса факта.
 *
 * @param {FactStatus} status Статус сведения.
 * @returns {string} Подпись для интерфейса.
 */
export const formatFactStatus = (status: FactStatus): string => {
  return STATUS_LABELS[status];
};

/**
 * Собирает годы жизни для карточки, не выдумывая отсутствующие даты.
 *
 * @param {Person} person Человек реестра.
 * @returns {string} Строка дат либо пустая строка.
 */
export const formatLifeYears = (person: Person): string => {
  const birthYear = person.birth?.year;
  const deathYear = person.death?.year;

  if (birthYear && deathYear) {
    return `${birthYear}–${deathYear}`;
  }

  if (birthYear) {
    return String(birthYear);
  }

  if (deathYear) {
    return `?–${deathYear}`;
  }

  return "";
};

/**
 * Возвращает инициалы для аватара без фотографии.
 *
 * @param {Person} person Человек реестра.
 * @returns {string} Одна или две буквы.
 */
export const formatInitials = (person: Person): string => {
  const first = person.givenName?.[0] ?? person.displayName[0] ?? "?";
  const second = person.familyName?.[0] ?? person.patronymic?.[0] ?? "";
  return `${first}${second}`.toUpperCase();
};

/**
 * Короткое имя для тесного сектора веера.
 *
 * @param {Person} person Человек реестра.
 * @returns {string} Имя и фамилия, если они известны.
 */
export const formatShortName = (person: Person): string => {
  if (person.givenName && person.familyName) {
    return `${person.givenName} ${person.familyName}`;
  }

  return person.displayName;
};
