import Fuse from "fuse.js";
import type { ArchiveData } from "@archive";

/** Тип найденной записи архива. */
export type SearchHitKind = "person" | "place" | "event" | "artifact";

/** Результат глобального поиска. */
export type SearchHit = {
  id: string;
  kind: SearchHitKind;
  title: string;
  meta: string;
  href: string;
};

type SearchDoc = SearchHit & {
  haystack: string;
};

/**
 * Ищет по людям, местам, событиям и материалам архива.
 *
 * @param {ArchiveData} archive Текущий снимок архива.
 * @param {string} query Поисковая строка.
 * @returns {SearchHit[]} Подходящие записи.
 */
export const searchArchive = (archive: ArchiveData, query: string): SearchHit[] => {
  const docs: SearchDoc[] = [
    ...archive.people.map((person) => ({
      id: person.id,
      kind: "person" as const,
      title: person.displayName,
      meta: ["Человек", person.birth?.year, person.death?.year]
        .filter(Boolean)
        .join(" · "),
      href: `/people/${person.id}`,
      haystack: [
        person.displayName,
        person.maidenName,
        person.summary,
        person.biography.join(" "),
        person.notes.join(" "),
      ]
        .filter(Boolean)
        .join(" "),
    })),
    ...archive.places.map((place) => ({
      id: place.id,
      kind: "place" as const,
      title: place.name,
      meta: ["Место", place.region].filter(Boolean).join(" · "),
      href: `/places/${place.id}`,
      haystack: [place.name, place.region, place.summary].filter(Boolean).join(" "),
    })),
    ...archive.events.map((event) => ({
      id: event.id,
      kind: "event" as const,
      title: event.title,
      meta: ["Событие", event.date?.display ?? event.year].join(" · "),
      href: `/timeline#event-${event.id}`,
      haystack: [event.title, event.summary, String(event.year)].join(" "),
    })),
    ...archive.artifacts.map((artifact) => ({
      id: artifact.id,
      kind: "artifact" as const,
      title: artifact.title,
      meta: "Материал",
      href: `/artifacts/${artifact.id}`,
      haystack: [artifact.title, artifact.summary, artifact.body?.join(" ") ?? ""].join(
        " ",
      ),
    })),
  ];

  const normalized = query.trim();

  if (!normalized) {
    return docs.slice(0, 12).map(({ haystack: _haystack, ...hit }) => hit);
  }

  const fuse = new Fuse(docs, {
    keys: [
      { name: "title", weight: 2 },
      { name: "haystack", weight: 1 },
    ],
    threshold: 0.36,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });

  return fuse.search(normalized, { limit: 20 }).map((result) => {
    const { haystack: _haystack, ...hit } = result.item;
    return hit;
  });
};
