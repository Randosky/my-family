import { useMemo, useState, type ReactElement } from "react";
import { searchPeople } from "../../lib/familyGraph";
import { formatLifeYears } from "../../lib/format";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./SearchDialog.module.css";

/**
 * Диалог поиска по реестру людей.
 *
 * @returns {ReactElement} Модальный поиск.
 */
export const SearchDialog = (): ReactElement => {
  const { setSearchOpen, setSelectedPersonId } = useArchiveUi();
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchPeople(query), [query]);

  return (
    <div
      className={styles.overlay}
      role="presentation"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.closeRow}>
          <button
            type="button"
            className={styles.closeButton}
            id="close-search-button"
            onClick={() => setSearchOpen(false)}
          >
            Закрыть
          </button>
        </div>
        <h2 className={styles.title} id="search-dialog-title">
          Поиск по архиву
        </h2>
        <input
          className={styles.input}
          id="search-people-input"
          value={query}
          placeholder="Имя, фамилия или девичья фамилия"
          onChange={(event) => setQuery(event.target.value)}
          autoFocus
        />
        <ul className={styles.list}>
          {results.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                className={styles.itemButton}
                id={`search-person-${person.id}`}
                onClick={() => {
                  setSelectedPersonId(person.id);
                  setSearchOpen(false);
                }}
              >
                <span className={styles.itemName}>{person.displayName}</span>
                <span className={styles.itemMeta}>
                  {[formatLifeYears(person), person.summary]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
