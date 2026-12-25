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

export type {
  ArchiveMeta,
  Artifact,
  BookChapter,
  FactStatus,
  FamilyEvent,
  FlexibleDate,
  Identification,
  OpenQuestion,
  Person,
  Place,
  Relationship,
  Sex,
  Source,
} from "./types";

export {
  archiveMeta,
  artifacts,
  bookChapters,
  events,
  people,
  places,
  questions,
  relationships,
  sources,
};

export {
  getArchiveData,
  getArchiveVersion,
  getLiveArtifact,
  getLiveEvent,
  getLivePerson,
  getLivePlace,
  getLiveSource,
  getSeedArchive,
  isArchiveData,
  readStoredArchive,
  replaceArchiveData,
  resetArchiveData,
  subscribeArchive,
} from "./runtime";
export type { ArchiveData } from "./runtime";

const peopleById = new Map(people.map((person) => [person.id, person]));
const placesById = new Map(places.map((place) => [place.id, place]));
const sourcesById = new Map(sources.map((source) => [source.id, source]));
const artifactsById = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
const eventsById = new Map(events.map((event) => [event.id, event]));

/**
 * Возвращает человека по идентификатору реестра.
 *
 * @param {string} personId Идентификатор человека.
 * @returns {Person | undefined} Запись реестра либо undefined.
 */
export const getPerson = (personId: string): Person | undefined => {
  return peopleById.get(personId);
};

/**
 * Возвращает место по идентификатору.
 *
 * @param {string} placeId Идентификатор места.
 * @returns {Place | undefined} Запись места либо undefined.
 */
export const getPlace = (placeId: string): Place | undefined => {
  return placesById.get(placeId);
};

/**
 * Возвращает источник по идентификатору.
 *
 * @param {string} sourceId Идентификатор источника.
 * @returns {Source | undefined} Запись источника либо undefined.
 */
export const getSource = (sourceId: string): Source | undefined => {
  return sourcesById.get(sourceId);
};

/**
 * Возвращает материал архива по идентификатору.
 *
 * @param {string} artifactId Идентификатор материала.
 * @returns {Artifact | undefined} Запись материала либо undefined.
 */
export const getArtifact = (artifactId: string): Artifact | undefined => {
  return artifactsById.get(artifactId);
};

/**
 * Возвращает событие по идентификатору.
 *
 * @param {string} eventId Идентификатор события.
 * @returns {FamilyEvent | undefined} Запись события либо undefined.
 */
export const getEvent = (eventId: string): FamilyEvent | undefined => {
  return eventsById.get(eventId);
};

/** Полный снимок архива для отладки и экспорта. */
export const archiveSnapshot: {
  meta: ArchiveMeta;
  people: Person[];
  relationships: Relationship[];
  places: Place[];
  events: FamilyEvent[];
  sources: Source[];
  artifacts: Artifact[];
  questions: OpenQuestion[];
  bookChapters: BookChapter[];
} = {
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
