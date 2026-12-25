import { useMemo, useState, type ReactElement } from "react";
import { events, getPerson, people } from "@archive";
import { formatFactStatus } from "../../lib/format";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../shared/pages.module.css";

/**
 * Вертикальная хронология семейных событий.
 *
 * @returns {ReactElement} Страница событий.
 */
export const TimelinePage = (): ReactElement => {
  const { setSelectedPersonId } = useArchiveUi();
  const [personId, setPersonId] = useState("all");

  const visible = useMemo(() => {
    const sorted = [...events].sort((left, right) => left.year - right.year);

    if (personId === "all") {
      return sorted;
    }

    return sorted.filter((event) => event.personIds.includes(personId));
  }, [personId]);

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>События</h1>
      <p className={styles.lead}>
        Хронология собрана только из датированных сведений сводки. Гипотезы сюда не
        внесены как факты.
      </p>
      <div className={styles.toolbar}>
        <select
          className={styles.filter}
          id="timeline-person-filter"
          value={personId}
          onChange={(event) => setPersonId(event.target.value)}
        >
          <option value="all">Все люди</option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.displayName}
            </option>
          ))}
        </select>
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
                  const person = getPerson(id);

                  if (!person) {
                    return null;
                  }

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedPersonId(id)}
                      style={{ marginRight: 8 }}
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
