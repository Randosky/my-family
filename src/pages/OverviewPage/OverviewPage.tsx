import { useMemo, type ReactElement } from "react";
import { Link, useNavigate } from "react-router";
import { getPersonBranches } from "../../lib/personView";
import { useArchiveData } from "../../state/useArchiveData";
import styles from "./OverviewPage.module.css";

/**
 * Считает глубину поколений по родительским связям.
 *
 * @param {string} personId Корневой человек.
 * @param {Map<string, string[]>} parentsByChild Родители по ребёнку.
 * @returns {number} Число поколений, включая корень.
 */
const countGenerations = (
  personId: string,
  parentsByChild: Map<string, string[]>,
): number => {
  const parents = parentsByChild.get(personId) ?? [];

  if (parents.length === 0) {
    return 1;
  }

  return (
    1 +
    Math.max(...parents.map((parentId) => countGenerations(parentId, parentsByChild)))
  );
};

/**
 * Главная страница: обзор архива и ключевые события.
 *
 * @returns {ReactElement} Обзор семьи.
 */
export const OverviewPage = (): ReactElement => {
  const archive = useArchiveData();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const parentsByChild = new Map<string, string[]>();
    archive.relationships
      .filter((relationship) => relationship.type === "parent")
      .forEach((relationship) => {
        const list = parentsByChild.get(relationship.toId) ?? [];
        list.push(relationship.fromId);
        parentsByChild.set(relationship.toId, list);
      });

    const branches = new Set(
      archive.people.flatMap((person) => getPersonBranches(person)),
    );
    const years = [
      ...archive.people.flatMap((person) =>
        [person.birth?.year, person.death?.year].filter(
          (year): year is number => typeof year === "number",
        ),
      ),
      ...archive.events.map((event) => event.year),
    ];

    return {
      people: archive.people.length,
      generations: countGenerations(archive.meta.defaultRootPersonId, parentsByChild),
      branches: branches.size,
      earliest: years.length > 0 ? Math.min(...years) : null,
    };
  }, [archive]);

  const branchCards = ["Овинкины", "Мастрюковы", "Семеновы", "Бутуевы"].map(
    (branch) => ({
      branch,
      count: archive.people.filter((person) =>
        getPersonBranches(person).includes(
          branch as ReturnType<typeof getPersonBranches>[number],
        ),
      ).length,
    }),
  );

  const events = [...archive.events].sort((left, right) => left.year - right.year);

  return (
    <div className={styles.page}>
      <p className={styles.kicker}>Семейное наследие</p>
      <h1 className={styles.title}>История нашей семьи</h1>
      <p className={styles.lead}>{archive.meta.sourceNote}</p>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <strong>{stats.people}</strong>
          <span>Человек в архиве</span>
        </div>
        <div className={styles.stat}>
          <strong>{stats.generations}</strong>
          <span>Поколений</span>
        </div>
        <div className={styles.stat}>
          <strong>{stats.branches}</strong>
          <span>Фамильные ветви</span>
        </div>
        <div className={styles.stat}>
          <strong>{stats.earliest ?? "—"}</strong>
          <span>Ранняя известная дата</span>
        </div>
      </div>
      <section className={styles.section}>
        <h2>История фамильных ветвей</h2>
        <div className={styles.grid}>
          {branchCards.map((item) => (
            <button
              key={item.branch}
              type="button"
              className={styles.branch}
              onClick={() =>
                navigate(`/people?branch=${encodeURIComponent(item.branch)}`)
              }
            >
              <strong>{item.branch}</strong>
              <div>{item.count} человек</div>
            </button>
          ))}
        </div>
      </section>
      <section className={styles.section}>
        <h2>Важные события</h2>
        <div className={styles.grid}>
          {events.slice(0, 6).map((event) => (
            <Link key={event.id} className={styles.event} to="/timeline">
              <div className={styles.eventYear}>
                {event.date?.display ?? event.year}
              </div>
              <strong>{event.title}</strong>
              <p>{event.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
