import { useMemo, useState, type ReactElement } from "react";
import { getLivePerson } from "@archive";
import { formatFactStatus } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../shared/pages.module.css";
import clsx from "clsx";

/**
 * Вертикальная хронология семейных событий.
 *
 * @returns {ReactElement} Страница событий.
 */
export const TimelinePage = (): ReactElement => {
  const archive = useArchiveData();
  const { setSelectedPersonId } = useArchiveUi();
  const [personId, setPersonId] = useState("all");

  const visible = useMemo(() => {
    const sorted = [...archive.events].sort((left, right) => left.year - right.year);

    if (personId === "all") {
      return sorted;
    }

    return sorted.filter((event) => event.personIds.includes(personId));
  }, [archive.events, personId]);

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>События</h1>
      <p className={styles.lead}>
        Хронология собрана только из датированных сведений сводки. Гипотезы сюда не
        внесены как факты.
      </p>
      <div className={styles.toolbar}>
        <button
          type="button"
          id="timeline-filter-all"
          className={clsx(styles.chip, personId === "all" && styles.chipActive)}
          onClick={() => setPersonId("all")}
        >
          Все люди
        </button>
        {archive.people.map((person) => (
          <button
            key={person.id}
            type="button"
            id={`timeline-filter-${person.id}`}
            className={clsx(styles.chip, personId === person.id && styles.chipActive)}
            onClick={() => setPersonId(person.id)}
          >
            {person.givenName ?? person.displayName}
          </button>
        ))}
      </div>
      <div className={styles.timeline}>
        {visible.map((event) => (
          <article className={styles.event} key={event.id} id={`event-${event.id}`}>
            <div className={styles.year}>{event.date?.display ?? event.year}</div>
            <div>
              <h2 className={styles.eventTitle}>{event.title}</h2>
              <p>{event.summary}</p>
              <p>{formatFactStatus(event.status)}</p>
              <p>
                {event.personIds.map((id) => {
                  const person = getLivePerson(id);

                  if (!person) {
                    return null;
                  }

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedPersonId(id)}
                      style={{ marginRight: 8, marginBottom: 8 }}
                    >
                      {person.displayName}
                    </button>
                  );
                })}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
