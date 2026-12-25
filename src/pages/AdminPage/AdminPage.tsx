import { useMemo, useState, type FormEvent, type ReactElement } from "react";
import { Link } from "react-router";
import {
  getArchiveData,
  replaceArchiveData,
  type ArchiveData,
  type FamilyEvent,
  type Person,
} from "@archive";
import { useArchiveData } from "../../state/useArchiveData";
import styles from "./AdminPage.module.css";
import clsx from "clsx";

const SESSION_KEY = "my-family-admin-session";

type AdminTab = "people" | "events" | "places" | "artifacts";

/**
 * Проверяет локальную админ-сессию.
 *
 * @returns {boolean} true, если вход уже выполнен.
 */
const hasAdminSession = (): boolean => {
  return sessionStorage.getItem(SESSION_KEY) === "ok";
};

/**
 * Считает простой отпечаток пароля для локальной проверки.
 * Это не серверная защита: Worker с секретом появится отдельно.
 *
 * @param {string} password Введённый пароль.
 * @returns {Promise<string>} hex-строка SHA-256.
 */
const hashPassword = async (password: string): Promise<string> => {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
};

/**
 * Админка семейного архива: вход по паролю и правка реестра.
 *
 * @returns {ReactElement} Страница администратора.
 */
export const AdminPage = (): ReactElement => {
  const archive = useArchiveData();
  const [authorized, setAuthorized] = useState(hasAdminSession);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<AdminTab>("people");
  const [selectedPersonId, setSelectedPersonId] = useState(archive.people[0]?.id ?? "");
  const selectedPerson = useMemo(
    () => archive.people.find((person) => person.id === selectedPersonId),
    [archive.people, selectedPersonId],
  );

  /**
   * Проверяет пароль и открывает админку.
   *
   * @param {FormEvent<HTMLFormElement>} event Событие формы.
   * @returns {Promise<void>}
   */
  const handleLogin = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const expected = import.meta.env.VITE_ADMIN_PASSWORD_HASH?.trim() ?? "";

    if (!expected) {
      setError(
        "Хеш пароля не задан. Добавьте VITE_ADMIN_PASSWORD_HASH в Build variables.",
      );
      return;
    }

    const actual = await hashPassword(password);

    if (actual !== expected) {
      setError("Неверный пароль.");
      return;
    }

    sessionStorage.setItem(SESSION_KEY, "ok");
    setAuthorized(true);
    setError("");
  };

  /**
   * Сохраняет изменённый снимок архива.
   *
   * @param {ArchiveData} next Новый снимок.
   * @returns {void}
   */
  const saveArchive = (next: ArchiveData): void => {
    replaceArchiveData(next, true);
  };

  /**
   * Обновляет выбранного человека.
   *
   * @param {Partial<Person>} patch Поля для записи.
   * @returns {void}
   */
  const updatePerson = (patch: Partial<Person>): void => {
    if (!selectedPerson) {
      return;
    }

    const next = structuredClone(getArchiveData());
    next.people = next.people.map((person) =>
      person.id === selectedPerson.id ? { ...person, ...patch } : person,
    );
    saveArchive(next);
  };

  /**
   * Добавляет пустую карточку нового родственника.
   *
   * @returns {void}
   */
  const addPerson = (): void => {
    const next = structuredClone(getArchiveData());
    const registryNumber = next.people.length + 1;
    const person: Person = {
      id: String(registryNumber),
      registryNumber,
      displayName: `Новый человек ${registryNumber}`,
      sex: "unknown",
      identification: "partial",
      lifeStatus: "unknown",
      summary: "Карточка создана в админке. Сведения нужно заполнить.",
      biography: [],
      notes: [],
      sourceIds: ["family"],
      factStatus: "family",
    };
    next.people.push(person);
    saveArchive(next);
    setSelectedPersonId(person.id);
  };

  /**
   * Добавляет новое событие в хронологию.
   *
   * @returns {void}
   */
  const addEvent = (): void => {
    const next = structuredClone(getArchiveData());
    const event: FamilyEvent = {
      id: `e-admin-${Date.now()}`,
      year: new Date().getFullYear(),
      title: "Новое событие",
      summary: "Описание нужно заполнить.",
      personIds: selectedPersonId ? [selectedPersonId] : [],
      sourceIds: ["family"],
      status: "family",
    };
    next.events.push(event);
    saveArchive(next);
  };

  if (!authorized) {
    return (
      <div className={styles.page}>
        <form className={styles.card} onSubmit={handleLogin}>
          <h1 className={styles.title}>Админка архива</h1>
          <p className={styles.lead}>
            Вход только по паролю. После сохранения изменения видны на этом устройстве.
          </p>
          <label className={styles.field}>
            Пароль
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && <p className={styles.error}>{error}</p>}
          <div className={styles.actions}>
            <button className={styles.button} type="submit" id="admin-login-button">
              Войти
            </button>
            <Link to="/">На сайт</Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.actions} style={{ marginBottom: 16 }}>
        <h1 className={styles.title}>Админка архива</h1>
        <Link to="/">Открыть сайт</Link>
        <button
          type="button"
          className={clsx(styles.button, styles.secondary)}
          onClick={() => {
            sessionStorage.removeItem(SESSION_KEY);
            setAuthorized(false);
          }}
        >
          Выйти
        </button>
      </div>
      <div className={styles.layout}>
        <nav className={styles.nav}>
          {(
            [
              ["people", "Люди"],
              ["events", "События"],
              ["places", "Места"],
              ["artifacts", "Материалы"],
            ] as Array<[AdminTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? styles.navActive : undefined}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <section className={styles.panel}>
          {tab === "people" && (
            <>
              <div className={styles.actions}>
                <button className={styles.button} type="button" onClick={addPerson}>
                  Добавить родственника
                </button>
              </div>
              <ul className={styles.list}>
                {archive.people.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedPersonId(person.id)}
                    >
                      {person.displayName}
                    </button>
                  </li>
                ))}
              </ul>
              {selectedPerson && (
                <>
                  <label className={styles.field}>
                    ФИО
                    <input
                      value={selectedPerson.displayName}
                      onChange={(event) =>
                        updatePerson({ displayName: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    Кратко
                    <input
                      value={selectedPerson.summary}
                      onChange={(event) =>
                        updatePerson({ summary: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    Биография, абзацы через пустую строку
                    <textarea
                      rows={8}
                      value={selectedPerson.biography.join("\n\n")}
                      onChange={(event) =>
                        updatePerson({
                          biography: event.target.value
                            .split(/\n\s*\n/)
                            .map((item) => item.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    Заметки, по одной на строку
                    <textarea
                      rows={4}
                      value={selectedPerson.notes.join("\n")}
                      onChange={(event) =>
                        updatePerson({
                          notes: event.target.value
                            .split("\n")
                            .map((item) => item.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </label>
                </>
              )}
            </>
          )}
          {tab === "events" && (
            <>
              <button className={styles.button} type="button" onClick={addEvent}>
                Добавить событие
              </button>
              <ul className={styles.list}>
                {archive.events.map((event) => (
                  <li key={event.id}>
                    <label className={styles.field}>
                      {event.year}
                      <input
                        value={event.title}
                        onChange={(changeEvent) => {
                          const next = structuredClone(getArchiveData());
                          next.events = next.events.map((item) =>
                            item.id === event.id
                              ? { ...item, title: changeEvent.target.value }
                              : item,
                          );
                          saveArchive(next);
                        }}
                      />
                      <textarea
                        rows={3}
                        value={event.summary}
                        onChange={(changeEvent) => {
                          const next = structuredClone(getArchiveData());
                          next.events = next.events.map((item) =>
                            item.id === event.id
                              ? { ...item, summary: changeEvent.target.value }
                              : item,
                          );
                          saveArchive(next);
                        }}
                      />
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          {tab === "places" && (
            <ul className={styles.list}>
              {archive.places.map((place) => (
                <li key={place.id}>
                  <label className={styles.field}>
                    {place.name}
                    <textarea
                      rows={3}
                      value={place.summary}
                      onChange={(changeEvent) => {
                        const next = structuredClone(getArchiveData());
                        next.places = next.places.map((item) =>
                          item.id === place.id
                            ? { ...item, summary: changeEvent.target.value }
                            : item,
                        );
                        saveArchive(next);
                      }}
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}
          {tab === "artifacts" && (
            <ul className={styles.list}>
              {archive.artifacts.map((artifact) => (
                <li key={artifact.id}>
                  <label className={styles.field}>
                    {artifact.title}
                    <textarea
                      rows={3}
                      value={artifact.summary}
                      onChange={(changeEvent) => {
                        const next = structuredClone(getArchiveData());
                        next.artifacts = next.artifacts.map((item) =>
                          item.id === artifact.id
                            ? { ...item, summary: changeEvent.target.value }
                            : item,
                        );
                        saveArchive(next);
                      }}
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
