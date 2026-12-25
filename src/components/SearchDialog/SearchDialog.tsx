import { useMemo, useState, type KeyboardEvent, type ReactElement } from "react";
import { useNavigate } from "react-router";
import { searchArchive } from "../../lib/archiveSearch";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./SearchDialog.module.css";
import clsx from "clsx";

/**
 * Диалог глобального поиска по архиву.
 *
 * @returns {ReactElement} Модальный поиск.
 */
export const SearchDialog = (): ReactElement => {
  const archive = useArchiveData();
  const navigate = useNavigate();
  const { setSearchOpen, setSelectedPersonId } = useArchiveUi();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const results = useMemo(() => searchArchive(archive, query), [archive, query]);

  const openHit = (index: number): void => {
    const hit = results[index];

    if (!hit) {
      return;
    }

    if (hit.kind === "person") {
      setSelectedPersonId(hit.id);
    }

    navigate(hit.href);
    setSearchOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => Math.min(results.length - 1, current + 1));
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(0, current - 1));
    }

    if (event.key === "Enter") {
      event.preventDefault();
      openHit(activeIndex);
    }
  };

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
          <h2 className={styles.title} id="search-dialog-title">
            Поиск по архиву
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            id="close-search-button"
            onClick={() => setSearchOpen(false)}
          >
            Esc
          </button>
        </div>
        <input
          className={styles.input}
          id="search-people-input"
          value={query}
          placeholder="Имя, место, событие или документ"
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        <ul className={styles.list}>
          {results.map((hit, index) => (
            <li key={`${hit.kind}-${hit.id}`}>
              <button
                type="button"
                className={clsx(
                  styles.itemButton,
                  index === activeIndex && styles.itemActive,
                )}
                id={`search-hit-${hit.kind}-${hit.id}`}
                onClick={() => openHit(index)}
              >
                <span className={styles.itemName}>{hit.title}</span>
                <span className={styles.itemMeta}>{hit.meta}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
