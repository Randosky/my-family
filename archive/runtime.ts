import { artifacts } from "./artifacts";
import { bookChapters } from "./book";
import { events } from "./events";
import { archiveMeta } from "./meta";
import { people } from "./people";
import { places } from "./places";
import { questions } from "./questions";
import { relationships } from "./relationships";
import { sources } from "./sources";
import type {
  ArchiveMeta,
  Artifact,
  BookChapter,
  FamilyEvent,
  OpenQuestion,
  Person,
  Place,
  Relationship,
  Source,
} from "./types";

/** Полный снимок архива, с которым работает сайт и админка. */
export type ArchiveData = {
  meta: ArchiveMeta;
  people: Person[];
  relationships: Relationship[];
  places: Place[];
  events: FamilyEvent[];
  sources: Source[];
  artifacts: Artifact[];
  questions: OpenQuestion[];
  bookChapters: BookChapter[];
};

const STORAGE_KEY = "my-family-archive-v1";

const seedArchive: ArchiveData = {
  meta: archiveMeta,
  people,
  relationships,
  places,
  events,
  sources,
  artifacts,
  questions,
  bookChapters,
};

let current: ArchiveData = structuredClone(seedArchive);
let version = 0;
const listeners = new Set<() => void>();

let peopleById = new Map<string, Person>();
let placesById = new Map<string, Place>();
let sourcesById = new Map<string, Source>();
let artifactsById = new Map<string, Artifact>();
let eventsById = new Map<string, FamilyEvent>();

/**
 * Пересобирает индексы после замены снимка архива.
 *
 * @returns {void}
 */
const rebuildIndexes = (): void => {
  peopleById = new Map(current.people.map((person) => [person.id, person]));
  placesById = new Map(current.places.map((place) => [place.id, place]));
  sourcesById = new Map(current.sources.map((source) => [source.id, source]));
  artifactsById = new Map(current.artifacts.map((artifact) => [artifact.id, artifact]));
  eventsById = new Map(current.events.map((event) => [event.id, event]));
};

rebuildIndexes();

/**
 * Уведомляет подписчиков об изменении архива.
 *
 * @returns {void}
 */
const emit = (): void => {
  version += 1;
  listeners.forEach((listener) => listener());
};

/**
 * Возвращает текущий снимок архива.
 *
 * @returns {ArchiveData} Актуальные данные.
 */
export const getArchiveData = (): ArchiveData => {
  return current;
};

/**
 * Возвращает версию снимка для React-подписки.
 *
 * @returns {number} Номер версии.
 */
export const getArchiveVersion = (): number => {
  return version;
};

/**
 * Подписывает слушатель на изменения архива.
 *
 * @param {() => void} listener Колбэк обновления.
 * @returns {() => void} Функция отписки.
 */
export const subscribeArchive = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

/**
 * Заменяет снимок архива и сохраняет его локально.
 *
 * @param {ArchiveData} next Новый снимок.
 * @param {boolean} persist Писать ли копию в localStorage.
 * @returns {void}
 */
export const replaceArchiveData = (next: ArchiveData, persist = true): void => {
  current = structuredClone(next);
  current.meta.registryCount = current.people.length;
  rebuildIndexes();

  if (persist && typeof localStorage !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  }

  emit();
};

/**
 * Проверяет, что значение похоже на снимок архива.
 *
 * @param {unknown} value Прочитанные данные.
 * @returns {boolean} true, если снимок можно использовать.
 */
export const isArchiveData = (value: unknown): value is ArchiveData => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const data = value as ArchiveData;
  return (
    Array.isArray(data.people) &&
    Array.isArray(data.relationships) &&
    Array.isArray(data.places) &&
    Array.isArray(data.events) &&
    Array.isArray(data.artifacts)
  );
};

/**
 * Возвращает исходный снимок архива из файлов репозитория.
 *
 * @returns {ArchiveData} Копия исходных данных.
 */
export const getSeedArchive = (): ArchiveData => {
  return structuredClone(seedArchive);
};

/**
 * Сбрасывает локальные правки и возвращает исходный архив.
 *
 * @returns {void}
 */
export const resetArchiveData = (): void => {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
  }

  replaceArchiveData(getSeedArchive(), false);
};

/**
 * Читает локально сохранённый архив, если он есть.
 *
 * @returns {ArchiveData | null} Сохранённый снимок либо null.
 */
export const readStoredArchive = (): ArchiveData | null => {
  if (typeof localStorage === "undefined") {
    return null;
  }

  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return isArchiveData(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Возвращает человека по идентификатору из текущего снимка.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Person | undefined} Запись либо undefined.
 */
export const getLivePerson = (personId: string): Person | undefined => {
  return peopleById.get(personId);
};

/**
 * Возвращает место по идентификатору из текущего снимка.
 *
 * @param {string} placeId Идентификатор места.
 * @returns {Place | undefined} Запись либо undefined.
 */
export const getLivePlace = (placeId: string): Place | undefined => {
  return placesById.get(placeId);
};

/**
 * Возвращает источник по идентификатору из текущего снимка.
 *
 * @param {string} sourceId Идентификатор источника.
 * @returns {Source | undefined} Запись либо undefined.
 */
export const getLiveSource = (sourceId: string): Source | undefined => {
  return sourcesById.get(sourceId);
};

/**
 * Возвращает материал по идентификатору из текущего снимка.
 *
 * @param {string} artifactId Идентификатор материала.
 * @returns {Artifact | undefined} Запись либо undefined.
 */
export const getLiveArtifact = (artifactId: string): Artifact | undefined => {
  return artifactsById.get(artifactId);
};

/**
 * Возвращает событие по идентификатору из текущего снимка.
 *
 * @param {string} eventId Идентификатор события.
 * @returns {FamilyEvent | undefined} Запись либо undefined.
 */
export const getLiveEvent = (eventId: string): FamilyEvent | undefined => {
  return eventsById.get(eventId);
};
