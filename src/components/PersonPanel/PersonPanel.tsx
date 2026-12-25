import { useMemo, useState, type ReactElement } from "react";
import { Link } from "react-router";
import { getArchiveData, getLivePerson, getLivePlace, getLiveSource } from "@archive";
import {
  getAuntsUncles,
  getChildren,
  getParents,
  getSiblings,
  getSpouses,
} from "../../lib/familyGraph";
import { formatFactStatus, formatInitials, formatLifeYears } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./PersonPanel.module.css";
import clsx from "clsx";

type PanelTab = "story" | "family" | "sources" | "notes";

const TABS: Array<{ id: PanelTab; label: string }> = [
  { id: "story", label: "История" },
  { id: "family", label: "Семья" },
  { id: "sources", label: "Источники" },
  { id: "notes", label: "Заметки" },
];

/**
 * Боковая карточка выбранного человека.
 *
 * @returns {ReactElement | null} Панель либо ничего, если человек не найден.
 */
export const PersonPanel = (): ReactElement | null => {
  const archive = useArchiveData();
  const { selectedPersonId, setSelectedPersonId, showPersonInTree } = useArchiveUi();
  const [tab, setTab] = useState<PanelTab>("story");
  const person = selectedPersonId ? getLivePerson(selectedPersonId) : undefined;

  const family = useMemo(() => {
    if (!person) {
      return null;
    }

    const parents = getParents(person.id, true);
    const parentLinks = getArchiveData().relationships.filter(
      (relationship) =>
        relationship.type === "parent" && relationship.toId === person.id,
    );

    return {
      parents,
      parentLinks,
      spouses: getSpouses(person.id),
      siblings: getSiblings(person.id),
      auntsUncles: getAuntsUncles(person.id),
      children: getChildren(person.id),
    };
  }, [person, archive.relationships, archive.people]);

  if (!person || !family) {
    return null;
  }

  const birthPlace = person.birthPlaceId
    ? getLivePlace(person.birthPlaceId)
    : undefined;
  const relatedArtifacts = getArchiveData().artifacts.filter((artifact) =>
    artifact.personIds.includes(person.id),
  );

  return (
    <aside className={styles.panel} aria-label={`Карточка: ${person.displayName}`}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <div className={styles.avatar} aria-hidden="true">
            {formatInitials(person)}
          </div>
          <div>
            <h2 className={styles.name}>{person.displayName}</h2>
            <p className={styles.meta}>
              {[
                formatLifeYears(person),
                person.maidenName ? `урожд. ${person.maidenName}` : "",
                birthPlace?.name,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <span className={styles.badge}>{formatFactStatus(person.factStatus)}</span>
          </div>
        </div>
        <button
          type="button"
          className={styles.closeButton}
          id="close-person-panel"
          aria-label="Закрыть карточку"
          onClick={() => setSelectedPersonId(null)}
        >
          ×
        </button>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.actionButton}
          id="show-person-in-tree"
          onClick={() => showPersonInTree(person.id)}
        >
          Показать в дереве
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
      <div className={styles.body}>
        {tab === "story" && (
          <>
            {person.biography.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {person.birth && <p>Рождение: {person.birth.display}</p>}
            {person.birth?.note && <p>{person.birth.note}</p>}
            {person.death && <p>Смерть: {person.death.display}</p>}
            {relatedArtifacts.length > 0 && (
              <>
                <h3 className={styles.sectionTitle}>Материалы</h3>
                <ul className={styles.plainList}>
                  {relatedArtifacts.map((artifact) => (
                    <li key={artifact.id}>
                      <Link to={`/artifacts/${artifact.id}`}>{artifact.title}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {tab === "family" && (
          <>
            <h3 className={styles.sectionTitle}>Родители</h3>
            <ul className={styles.relList}>
              {[family.parents.father, family.parents.mother, ...family.parents.others]
                .filter(Boolean)
                .map((relative) => {
                  const link = family.parentLinks.find(
                    (relationship) => relationship.fromId === relative!.id,
                  );

                  return (
                    <li key={relative!.id}>
                      <button
                        type="button"
                        className={styles.relButton}
                        onClick={() => setSelectedPersonId(relative!.id)}
                      >
                        {relative!.displayName}
                        {link?.status === "hypothesis" ? " · гипотеза" : ""}
                        {link?.note ? ` · ${link.note}` : ""}
                      </button>
                    </li>
                  );
                })}
              {!family.parents.father && !family.parents.mother && (
                <li className={styles.plainItem}>Родители в реестре не установлены.</li>
              )}
            </ul>
            <h3 className={styles.sectionTitle}>Супруги</h3>
            <ul className={styles.relList}>
              {family.spouses.map((relative) => (
                <li key={relative.id}>
                  <button
                    type="button"
                    className={styles.relButton}
                    onClick={() => setSelectedPersonId(relative.id)}
                  >
                    {relative.displayName}
                  </button>
                </li>
              ))}
              {family.spouses.length === 0 && (
                <li className={styles.plainItem}>Супруги в реестре не указаны.</li>
              )}
            </ul>
            <h3 className={styles.sectionTitle}>Братья и сёстры</h3>
            <ul className={styles.relList}>
              {family.siblings.map((relative) => (
                <li key={relative.id}>
                  <button
                    type="button"
                    className={styles.relButton}
                    onClick={() => setSelectedPersonId(relative.id)}
                  >
                    {relative.displayName}
                  </button>
                </li>
              ))}
              {family.siblings.length === 0 && (
                <li className={styles.plainItem}>
                  Братья и сёстры в реестре не указаны.
                </li>
              )}
            </ul>
            <h3 className={styles.sectionTitle}>Тёти и дяди</h3>
            <ul className={styles.relList}>
              {family.auntsUncles.map((relative) => (
                <li key={relative.id}>
                  <button
                    type="button"
                    className={styles.relButton}
                    onClick={() => setSelectedPersonId(relative.id)}
                  >
                    {relative.displayName}
                  </button>
                </li>
              ))}
              {family.auntsUncles.length === 0 && (
                <li className={styles.plainItem}>Тёти и дяди в реестре не указаны.</li>
              )}
            </ul>
            <h3 className={styles.sectionTitle}>Дети</h3>
            <ul className={styles.relList}>
              {family.children.map((relative) => (
                <li key={relative.id}>
                  <button
                    type="button"
                    className={styles.relButton}
                    onClick={() => setSelectedPersonId(relative.id)}
                  >
                    {relative.displayName}
                  </button>
                </li>
              ))}
              {family.children.length === 0 && (
                <li className={styles.plainItem}>Дети в реестре не указаны.</li>
              )}
            </ul>
          </>
        )}
        {tab === "sources" && (
          <ul className={styles.plainList}>
            {person.sourceIds.map((sourceId) => {
              const source = getLiveSource(sourceId);

              if (!source) {
                return null;
              }

              return (
                <li key={source.id} className={styles.plainItem}>
                  <strong>{source.title}</strong>
                  <div>{source.citation}</div>
                  {source.url && (
                    <a href={source.url} target="_blank" rel="noreferrer">
                      {source.url}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {tab === "notes" && (
          <>
            {person.notes.length === 0 && <p>Отдельных заметок нет.</p>}
            {person.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
            <p>
              Статус жизни:{" "}
              {person.lifeStatus === "living"
                ? "жив"
                : person.lifeStatus === "deceased"
                  ? "умер"
                  : "не установлен"}
              .
            </p>
          </>
        )}
      </div>
    </aside>
  );
};
