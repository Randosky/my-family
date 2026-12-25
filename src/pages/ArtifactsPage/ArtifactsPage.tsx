import { useMemo, useState, type ReactElement } from "react";
import { Link, useLocation, useParams } from "react-router";
import { getLiveArtifact, getLivePerson, getLiveSource } from "@archive";
import { formatFactStatus } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../shared/pages.module.css";
import clsx from "clsx";

const KIND_LABELS = {
  document: "Документ",
  photo: "Фотография",
  letter: "Переписка",
  research: "Исследование",
  card: "Архивная карточка",
};

/**
 * Галерея и карточка материалов архива.
 *
 * @returns {ReactElement} Страница архива.
 */
export const ArtifactsPage = (): ReactElement => {
  const archive = useArchiveData();
  const { artifactId } = useParams();
  const location = useLocation();
  const { setSelectedPersonId } = useArchiveUi();
  const routeKind =
    location.pathname === "/photos"
      ? "photo"
      : location.pathname === "/documents"
        ? "document"
        : location.pathname === "/research"
          ? "research"
          : "all";
  const [kind, setKind] = useState<string>("all");
  const activeKind = routeKind === "all" ? kind : routeKind;
  const selected = artifactId ? getLiveArtifact(artifactId) : undefined;

  const visible = useMemo(() => {
    if (activeKind === "all") {
      return archive.artifacts;
    }

    if (activeKind === "document") {
      return archive.artifacts.filter((artifact) =>
        ["document", "card", "letter"].includes(artifact.kind),
      );
    }

    return archive.artifacts.filter((artifact) => artifact.kind === activeKind);
  }, [archive.artifacts, activeKind]);

  if (selected) {
    return (
      <div className={styles.page}>
        <Link to="/artifacts">← Ко всем материалам</Link>
        <article className={styles.detail}>
          <p className={styles.cardKind}>{KIND_LABELS[selected.kind]}</p>
          <h1 className={styles.heading}>{selected.title}</h1>
          <p className={styles.lead}>{selected.summary}</p>
          {!selected.originalsAvailable && (
            <div className={styles.placeholder}>
              Оригинал не скачан и не просмотрен. На сайте хранится только описание.
            </div>
          )}
          {selected.body?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p>Статус: {formatFactStatus(selected.status)}</p>
          <h2>Связанные люди</h2>
          {selected.personIds.length === 0 && (
            <p>Люди на этом материале не установлены.</p>
          )}
          <ul>
            {selected.personIds.map((personId) => {
              const person = getLivePerson(personId);

              if (!person) {
                return null;
              }

              return (
                <li key={person.id}>
                  <button type="button" onClick={() => setSelectedPersonId(person.id)}>
                    {person.displayName}
                  </button>
                </li>
              );
            })}
          </ul>
          <h2>Источники</h2>
          <ul>
            {selected.sourceIds.map((sourceId) => {
              const source = getLiveSource(sourceId);
              return source ? <li key={source.id}>{source.citation}</li> : null;
            })}
          </ul>
        </article>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Архив</h1>
      <p className={styles.lead}>
        Документы, исследование, переписка и фотографии. Оригиналы снимков не скачаны:
        подписи сохранены в порядке переписки.
      </p>
      <div className={styles.toolbar}>
        {["all", "card", "research", "letter", "photo"].map((value) => (
          <button
            key={value}
            type="button"
            className={clsx(styles.chip, activeKind === value && styles.chipActive)}
            onClick={() => setKind(value)}
          >
            {value === "all" ? "Все" : KIND_LABELS[value as keyof typeof KIND_LABELS]}
          </button>
        ))}
      </div>
      <div className={styles.gallery}>
        {visible.map((artifact) => (
          <Link
            key={artifact.id}
            to={`/artifacts/${artifact.id}`}
            className={styles.card}
            id={`artifact-${artifact.id}`}
          >
            <div className={styles.placeholder}>
              {artifact.originalsAvailable ? "Материал" : "Оригинал не получен"}
            </div>
            <span className={styles.cardKind}>{KIND_LABELS[artifact.kind]}</span>
            <h2 className={styles.cardTitle}>{artifact.title}</h2>
            <p className={styles.cardText}>{artifact.summary}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};
