import type { ReactElement } from "react";
import { NavLink, Outlet } from "react-router";
import { archiveMeta } from "@archive";
import { useArchiveUi } from "../../state/useArchiveUi";
import { PersonPanel } from "../PersonPanel/PersonPanel";
import { SearchDialog } from "../SearchDialog/SearchDialog";
import styles from "./AppShell.module.css";
import clsx from "clsx";

const NAV_ITEMS = [
  { to: "/", label: "Дерево", end: true },
  { to: "/artifacts", label: "Архив", end: false },
  { to: "/timeline", label: "События", end: false },
  { to: "/places", label: "Места", end: false },
  { to: "/summary", label: "История", end: false },
];

/**
 * Оболочка сайта: шапка, навигация, карточка человека и поиск.
 *
 * @returns {ReactElement} Каркас страниц архива.
 */
export const AppShell = (): ReactElement => {
  const { searchOpen, setSearchOpen, selectedPersonId } = useArchiveUi();

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <NavLink to="/" className={styles.brand} id="brand-home-link">
            <span className={styles.brandTitle}>Семейный архив</span>
            <span className={styles.brandNote}>Овинкины · частная сводка</span>
          </NavLink>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.searchButton}
              id="open-search-button"
              onClick={() => setSearchOpen(true)}
              aria-label="Поиск"
            >
              <span>Поиск</span>
              <span aria-hidden="true">⌕</span>
            </button>
          </div>
        </header>
        <main className={styles.main}>
          <Outlet />
        </main>
        <nav className={styles.nav} aria-label="Разделы архива">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              id={`nav-${item.label}`}
              className={({ isActive }) =>
                clsx(styles.navLink, isActive && styles.navLinkActive)
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className={styles.privacy}>{archiveMeta.privacyNotice}</p>
        {selectedPersonId && <PersonPanel />}
        {searchOpen && <SearchDialog />}
      </div>
    </div>
  );
};
