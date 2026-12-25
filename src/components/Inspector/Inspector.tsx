import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { Link } from "react-router";
import { getArchiveData, getLivePerson, getLiveSource } from "@archive";
import {
  getAuntsUncles,
  getChildren,
  getParents,
  getSiblings,
  getSpouses,
} from "../../lib/familyGraph";
import { formatFactStatus } from "../../lib/format";
import { getPersonCardModel } from "../../lib/personView";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./Inspector.module.css";
import clsx from "clsx";

type InspectorTab = "facts" | "family" | "archive";

const TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: "facts", label: "Сведения" },
  { id: "family", label: "Семья" },
  { id: "archive", label: "Архив" },
];

/**
 * Правая контекстная панель выбранного человека.
 *
 * @returns {ReactElement} Инспектор.
 */
export const Inspector = (): ReactElement => {
  const archive = useArchiveData();
  const { selectedPersonId, setSelectedPersonId, showPersonInTree } = useArchiveUi();
  const [tab, setTab] = useState<InspectorTab>("facts");
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const person = selectedPersonId ? getLivePerson(selectedPersonId) : undefined;

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [selectedPersonId]);

  const family = useMemo(() => {
    if (!person) {
      return null;
    }

    const parents = getParents(person.id, true);
    return {
      parents: [parents.father, parents.mother, ...parents.others].filter(Boolean),
      spouses: getSpouses(person.id),
      siblings: getSiblings(person.id),
      auntsUncles: getAuntsUncles(person.id),
      children: getChildren(person.id),
    };
  }, [person, archive.people, archive.relationships]);

  if (!person || !family) {
    return (
      <aside className={styles.inspector} aria-label="Карточка человека">
        <div className={styles.empty}>Выберите человека на схеме или в каталоге.</div>
      </aside>
    );
  }

  const model = getPersonCardModel(person);
  const relatedArtifacts = getArchiveData().artifacts.filter((artifact) =>
    artifact.personIds.includes(person.id),
  );
  const facts = [
    ["Дата рождения", model.birthLabel],
    ["Место рождения", model.birthPlace],
    ["Место проживания", model.residence],
    ["Дата смерти", model.deathLabel],
    ["Девичья фамилия", model.maidenName],
    ["Ветвь", model.branch],
    ["Статус сведений", formatFactStatus(person.factStatus)],
  ].filter((item) => item[1]);

  return (
    <aside className={styles.inspector} aria-label={`Карточка: ${person.displayName}`}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <div className={styles.avatar} aria-hidden="true">
            {model.initials}
          </div>
          <div className="flex-content">
            <h2 className={styles.name}>{model.displayName}</h2>
            <p className={styles.meta}>
              {[model.years, model.birthPlace].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={styles.close}
          id="close-person-panel"
          aria-label="Закрыть карточку"
          onClick={() => setSelectedPersonId(null)}
        >
          ×
        </button>
      </div>
      <div className={styles.tabs} role="tablist">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`person-tab-${item.id}`}
            aria-selected={tab === item.id}
            className={clsx(styles.tab, tab === item.id && styles.tabActive)}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className={styles.body} ref={bodyRef}>
        {tab === "facts" && (
          <>
            <dl className={styles.facts}>
              {facts.map(([label, value]) => (
                <div className={styles.fact} key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {person.biography.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </>
        )}
        {tab === "family" && (
          <>
            {(
              [
                ["Родители", family.parents],
                ["Супруги", family.spouses],
                ["Братья и сёстры", family.siblings],
                ["Тёти и дяди", family.auntsUncles],
                ["Дети", family.children],
              ] as Array<
                [string, Array<{ id: string; displayName: string } | undefined>]
              >
            ).map(([title, people]) => (
              <section key={title}>
                <h3 className={styles.sectionTitle}>{title}</h3>
                <ul className={styles.relList}>
                  {people.filter(Boolean).map((relative) => (
                    <li key={relative!.id}>
                      <button
                        type="button"
                        className={styles.relButton}
                        onClick={() => setSelectedPersonId(relative!.id)}
                      >
                        {relative!.displayName}
                      </button>
                    </li>
                  ))}
                  {people.filter(Boolean).length === 0 && (
                    <li>В реестре не указаны.</li>
                  )}
                </ul>
              </section>
            ))}
          </>
        )}
        {tab === "archive" && (
          <>
            {relatedArtifacts.length === 0 && <p>Связанных материалов нет.</p>}
            <ul className={styles.relList}>
              {relatedArtifacts.map((artifact) => (
                <li key={artifact.id}>
                  <Link className={styles.relButton} to={`/artifacts/${artifact.id}`}>
                    {artifact.title}
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className={styles.sectionTitle}>Источники</h3>
            <ul className={styles.relList}>
              {person.sourceIds.map((sourceId) => {
                const source = getLiveSource(sourceId);
                return source ? (
                  <li key={source.id}>
                    <strong>{source.title}</strong>
                    <div>{source.citation}</div>
                  </li>
                ) : null;
              })}
            </ul>
          </>
        )}
      </div>
      <div className={styles.footer}>
        <button
          type="button"
          className={styles.action}
          id="show-person-in-tree"
          onClick={() => showPersonInTree(person.id)}
        >
          Сделать центром
        </button>
        <Link
          className={clsx(styles.action, styles.secondary)}
          to={`/people/${person.id}`}
        >
          Открыть профиль
        </Link>
      </div>
    </aside>
  );
};
