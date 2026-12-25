import { useMemo, useState, type ReactElement } from "react";
import { Link, useParams } from "react-router";
import { getLivePerson, getLiveSource } from "@archive";
import {
  getChildren,
  getParents,
  getSiblings,
  getSpouses,
} from "../../lib/familyGraph";
import { formatFactStatus } from "../../lib/format";
import { getPersonCardModel } from "../../lib/personView";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../OverviewPage/OverviewPage.module.css";
import clsx from "clsx";

type PersonTab = "bio" | "family" | "timeline" | "archive" | "sources";

/**
 * Персональная страница родственника.
 *
 * @returns {ReactElement} Биография и связанные разделы.
 */
export const PersonPage = (): ReactElement => {
  const archive = useArchiveData();
  const { personId } = useParams();
  const { setSelectedPersonId, showPersonInTree } = useArchiveUi();
  const [tab, setTab] = useState<PersonTab>("bio");
  const person = personId ? getLivePerson(personId) : undefined;

  const family = useMemo(() => {
    if (!person) {
      return null;
    }

    const parents = getParents(person.id, true);
    return {
      parents: [parents.father, parents.mother, ...parents.others].filter(Boolean),
      spouses: getSpouses(person.id),
      siblings: getSiblings(person.id),
      children: getChildren(person.id),
    };
  }, [person, archive.people, archive.relationships]);

  if (!person || !family) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Человек не найден</h1>
        <Link to="/people">К каталогу</Link>
      </div>
    );
  }

  const model = getPersonCardModel(person);
  const events = archive.events.filter((event) => event.personIds.includes(person.id));
  const artifacts = archive.artifacts.filter((artifact) =>
    artifact.personIds.includes(person.id),
  );

  return (
    <div className={styles.page}>
      <p className={styles.kicker}>{model.branch}</p>
      <h1 className={styles.title}>{model.displayName}</h1>
      <p className={styles.lead}>
        {[model.years, model.birthPlace, model.residence].filter(Boolean).join(" · ")}
      </p>
      <div className={styles.grid}>
        <button
          type="button"
          className={styles.branch}
          onClick={() => showPersonInTree(person.id)}
        >
          Показать в дереве
        </button>
        <button
          type="button"
          className={styles.branch}
          onClick={() => setSelectedPersonId(person.id)}
        >
          Открыть карточку
        </button>
      </div>
      <div className={styles.grid} style={{ margin: "24px 0" }}>
        {(
          [
            ["bio", "Биография"],
            ["family", "Семья"],
            ["timeline", "Хронология"],
            ["archive", "Архив"],
            ["sources", "Источники"],
          ] as Array<[PersonTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={clsx(styles.branch, tab === id && styles.event)}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "bio" && (
        <section className={styles.section}>
          {person.biography.map((paragraph) => (
            <p key={paragraph} style={{ maxWidth: "72ch", lineHeight: 1.65 }}>
              {paragraph}
            </p>
          ))}
        </section>
      )}
      {tab === "family" && (
        <section className={styles.section}>
          {(
            [
              ["Родители", family.parents],
              ["Супруги", family.spouses],
              ["Братья и сёстры", family.siblings],
              ["Дети", family.children],
            ] as Array<[string, Array<{ id: string; displayName: string } | undefined>]>
          ).map(([title, people]) => (
            <div key={title}>
              <h2>{title}</h2>
              {people.filter(Boolean).map((relative) => (
                <p key={relative!.id}>
                  <Link to={`/people/${relative!.id}`}>{relative!.displayName}</Link>
                </p>
              ))}
            </div>
          ))}
        </section>
      )}
      {tab === "timeline" && (
        <section className={styles.section}>
          {events.map((event) => (
            <article key={event.id} className={styles.event}>
              <div className={styles.eventYear}>
                {event.date?.display ?? event.year}
              </div>
              <strong>{event.title}</strong>
              <p>{event.summary}</p>
            </article>
          ))}
        </section>
      )}
      {tab === "archive" && (
        <section className={styles.section}>
          {artifacts.map((artifact) => (
            <p key={artifact.id}>
              <Link to={`/artifacts/${artifact.id}`}>{artifact.title}</Link>
            </p>
          ))}
        </section>
      )}
      {tab === "sources" && (
        <section className={styles.section}>
          {person.sourceIds.map((sourceId) => {
            const source = getLiveSource(sourceId);
            return source ? (
              <p key={source.id}>
                <strong>{source.title}</strong>
                <br />
                {source.citation}
                <br />
                {formatFactStatus(source.kind)}
              </p>
            ) : null;
          })}
        </section>
      )}
    </div>
  );
};
