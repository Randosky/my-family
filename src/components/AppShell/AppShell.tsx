import { useEffect, type CSSProperties, type ReactElement } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { archiveMeta } from "@archive";
import { useArchiveUi } from "../../state/useArchiveUi";
import { Inspector } from "../Inspector/Inspector";
import { SearchDialog } from "../SearchDialog/SearchDialog";
import styles from "./AppShell.module.css";
import clsx from "clsx";

const NAV_ITEMS = [
  { to: "/", label: "Обзор", icon: "⌂", end: true },
  { to: "/tree", label: "Родословная", icon: "⌘", end: false },
  { to: "/people", label: "Люди", icon: "☺", end: false },
  { to: "/timeline", label: "Хронология", icon: "☰", end: false },
  { to: "/places", label: "География", icon: "⌖", end: false },
  { to: "/photos", label: "Фотоархив", icon: "▣", end: false },
  { to: "/documents", label: "Документы", icon: "▤", end: false },
  { to: "/research", label: "Исследования", icon: "✎", end: false },
  { to: "/summary", label: "История", icon: "❦", end: false },
];

const BRANCHES = ["Овинкины", "Мастрюковы", "Семеновы", "Бутуевы"];

/**
 * Оболочка сайта: шапка, навигация, холст и инспектор.
 *
 * @returns {ReactElement} Каркас страниц архива.
 */
export const AppShell = (): ReactElement => {
  const navigate = useNavigate();
  const {
    searchOpen,
    setSearchOpen,
    selectedPersonId,
    setSelectedPersonId,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
  } = useArchiveUi();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target?.closest("input, textarea, select, [contenteditable='true']"),
      );

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setSidebarCollapsed(!sidebarCollapsed);
      }

      if (event.key === "Escape") {
        if (searchOpen) {
          setSearchOpen(false);
          return;
        }

        if (selectedPersonId) {
          setSelectedPersonId(null);
        }

        if (mobileNavOpen) {
          setMobileNavOpen(false);
        }
      }

      if (typing) {
        return;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    mobileNavOpen,
    searchOpen,
    selectedPersonId,
    setMobileNavOpen,
    setSearchOpen,
    setSelectedPersonId,
    setSidebarCollapsed,
    sidebarCollapsed,
  ]);

  const sidebarWidth = sidebarCollapsed
    ? "var(--sidebar-collapsed-width)"
    : "var(--sidebar-width)";

  return (
    <div
      className={styles.shell}
      style={
        {
          "--sidebar-current": sidebarWidth,
          "--inspector-current": selectedPersonId ? "var(--inspector-width)" : "0px",
        } as CSSProperties
      }
    >
      <header className={styles.header}>
        <button
          type="button"
          className={clsx(styles.iconButton, styles.mobileOnly)}
          id="open-mobile-nav"
          onClick={() => setMobileNavOpen(true)}
        >
          Меню
        </button>
        <NavLink to="/" className={styles.brand} id="brand-home-link">
          <span className={styles.brandTitle}>{archiveMeta.title}</span>
          <span className={styles.brandNote}>{archiveMeta.subtitle}</span>
        </NavLink>
        <button
          type="button"
          className={styles.searchButton}
          id="open-search-button"
          onClick={() => setSearchOpen(true)}
        >
          <span>Поиск по архиву</span>
          <span>Ctrl K</span>
        </button>
      </header>
      <div className={styles.workspace}>
        <aside
          className={clsx(
            styles.sidebar,
            sidebarCollapsed && styles.collapsed,
            !mobileNavOpen && styles.sidebarHidden,
          )}
        >
          <div className={styles.sidebarHeader}>
            <button
              type="button"
              className={styles.iconButton}
              id="toggle-sidebar-button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              {sidebarCollapsed ? "›" : "‹"}
            </button>
          </div>
          <div className={styles.sidebarContent}>
            <p className={styles.groupLabel}>Пространство</p>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                id={`nav-${item.label}`}
                title={item.label}
                className={({ isActive }) =>
                  clsx(styles.navLink, isActive && styles.navLinkActive)
                }
                onClick={() => setMobileNavOpen(false)}
              >
                <span className={styles.navIcon} aria-hidden="true">
                  {item.icon}
                </span>
                <span className={styles.navLabel}>{item.label}</span>
              </NavLink>
            ))}
            <p className={styles.groupLabel}>Ветви семьи</p>
            {BRANCHES.map((branch) => (
              <button
                key={branch}
                type="button"
                className={styles.branchButton}
                id={`branch-${branch}`}
                title={branch}
                onClick={() => {
                  navigate(`/people?branch=${encodeURIComponent(branch)}`);
                  setMobileNavOpen(false);
                }}
              >
                <span className={styles.navIcon} aria-hidden="true">
                  ●
                </span>
                <span className={styles.navLabel}>{branch}</span>
              </button>
            ))}
          </div>
          <div className={styles.sidebarFooter}>
            <NavLink to="/admin" className={styles.navLink} title="Настройки">
              <span className={styles.navIcon} aria-hidden="true">
                ⚙
              </span>
              <span className={styles.navLabel}>Настройки</span>
            </NavLink>
          </div>
        </aside>
        <main className={styles.main}>
          <div className={styles.mainScroll}>
            <Outlet />
          </div>
        </main>
        {selectedPersonId ? <Inspector key={selectedPersonId} /> : null}
      </div>
      {searchOpen && <SearchDialog />}
    </div>
  );
};
