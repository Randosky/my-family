import { useMemo, useState, type FormEvent, type ReactElement } from "react";
import { Link } from "react-router";
import {
  getArchiveData,
  isArchiveData,
  replaceArchiveData,
  resetArchiveData,
  type ArchiveData,
  type Artifact,
  type FactStatus,
  type FamilyEvent,
  type Person,
  type Place,
  type Relationship,
  type Sex,
} from "@archive";
import { useArchiveData } from "../../state/useArchiveData";
import styles from "./AdminPage.module.css";
import clsx from "clsx";

const SESSION_KEY = "my-family-admin-session";

type AdminTab = "people" | "relations" | "events" | "places" | "artifacts" | "archive";

const FACT_STATUSES: FactStatus[] = [
  "family",
  "research",
  "archive",
  "correspondence",
  "hypothesis",
  "unknown",
];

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
 * Превращает пустую строку в undefined.
 *
 * @param {string} value Введённый текст.
 * @returns {string | undefined} Текст либо undefined.
 */
const emptyToUndefined = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

/**
 * Читает необязательное целое число из поля.
 *
 * @param {string} value Введённый текст.
 * @returns {number | undefined} Число либо undefined.
 */
const parseOptionalNumber = (value: string): number | undefined => {
  if (!value.trim()) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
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
  const [selectedEventId, setSelectedEventId] = useState(archive.events[0]?.id ?? "");
  const [selectedPlaceId, setSelectedPlaceId] = useState(archive.places[0]?.id ?? "");
  const [selectedArtifactId, setSelectedArtifactId] = useState(
    archive.artifacts[0]?.id ?? "",
  );
  const selectedPerson = useMemo(
    () => archive.people.find((person) => person.id === selectedPersonId),
    [archive.people, selectedPersonId],
  );
  const selectedEvent = archive.events.find((event) => event.id === selectedEventId);
  const selectedPlace = archive.places.find((place) => place.id === selectedPlaceId);
  const selectedArtifact = archive.artifacts.find(
    (artifact) => artifact.id === selectedArtifactId,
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
   * Добавляет карточку нового родственника.
   *
   * @returns {void}
   */
  const addPerson = (): void => {
    const next = structuredClone(getArchiveData());
    const registryNumber =
      Math.max(0, ...next.people.map((person) => person.registryNumber)) + 1;
    const person: Person = {
      id: `person-${Date.now()}`,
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
   * Удаляет человека и связанные с ним родственные связи.
   *
   * @returns {void}
   */
  const deletePerson = (): void => {
    if (!selectedPerson || archive.people.length < 2) {
      return;
    }

    const next = structuredClone(getArchiveData());
    next.people = next.people.filter((person) => person.id !== selectedPerson.id);
    next.relationships = next.relationships.filter(
      (relationship) =>
        relationship.fromId !== selectedPerson.id &&
        relationship.toId !== selectedPerson.id,
    );
    next.events = next.events.map((event) => ({
      ...event,
      personIds: event.personIds.filter((id) => id !== selectedPerson.id),
    }));
    saveArchive(next);
    setSelectedPersonId(next.people[0]?.id ?? "");
  };

  /**
   * Добавляет родственную связь.
   *
   * @param {Relationship["type"]} type Тип связи.
   * @param {string} fromId Первый человек.
   * @param {string} toId Второй человек.
   * @returns {void}
   */
  const addRelationship = (
    type: Relationship["type"],
    fromId: string,
    toId: string,
  ): void => {
    if (!fromId || !toId || fromId === toId) {
      return;
    }

    const next = structuredClone(getArchiveData());
    const exists = next.relationships.some(
      (relationship) =>
        relationship.type === type &&
        relationship.fromId === fromId &&
        relationship.toId === toId,
    );

    if (exists) {
      return;
    }

    next.relationships.push({
      id: `rel-${Date.now()}`,
      type,
      fromId,
      toId,
      status: "family",
    });
    saveArchive(next);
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
    setSelectedEventId(event.id);
  };

  /**
   * Добавляет новое место.
   *
   * @returns {void}
   */
  const addPlace = (): void => {
    const next = structuredClone(getArchiveData());
    const place: Place = {
      id: `place-${Date.now()}`,
      name: "Новое место",
      summary: "Описание нужно заполнить.",
      status: "family",
      personIds: [],
    };
    next.places.push(place);
    saveArchive(next);
    setSelectedPlaceId(place.id);
  };

  /**
   * Скачивает текущий архив как JSON.
   *
   * @returns {void}
   */
  const downloadArchive = (): void => {
    const blob = new Blob([JSON.stringify(getArchiveData(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "family-archive.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  /**
   * Загружает архив из выбранного JSON-файла.
   *
   * @param {File} file Файл архива.
   * @returns {Promise<void>}
   */
  const importArchive = async (file: File): Promise<void> => {
    const parsed: unknown = JSON.parse(await file.text());

    if (!isArchiveData(parsed)) {
      setError("Файл не похож на снимок архива.");
      return;
    }

    saveArchive(parsed);
    setError("");
  };

  if (!authorized) {
    return (
      <div className={styles.page}>
        <form className={styles.card} onSubmit={handleLogin}>
          <h1 className={styles.title}>Админка архива</h1>
          <p className={styles.lead}>
            Вход только по паролю. После сохранения изменения сразу видны на сайте в
            этом браузере.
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
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.layout}>
        <nav className={styles.nav}>
          {(
            [
              ["people", "Люди"],
              ["relations", "Связи"],
              ["events", "События"],
              ["places", "Места"],
              ["artifacts", "Материалы"],
              ["archive", "Архив"],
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
            <div className={styles.split}>
              <div>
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
                        className={
                          person.id === selectedPersonId ? styles.listActive : undefined
                        }
                        onClick={() => setSelectedPersonId(person.id)}
                      >
                        {person.displayName}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {selectedPerson && (
                <div>
                  <label className={styles.field}>
                    ФИО
                    <input
                      value={selectedPerson.displayName}
                      onChange={(event) =>
                        updatePerson({ displayName: event.target.value })
                      }
                    />
                  </label>
                  <div className={styles.row}>
                    <label className={styles.field}>
                      Имя
                      <input
                        value={selectedPerson.givenName ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            givenName: emptyToUndefined(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      Отчество
                      <input
                        value={selectedPerson.patronymic ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            patronymic: emptyToUndefined(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      Фамилия
                      <input
                        value={selectedPerson.familyName ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            familyName: emptyToUndefined(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      Девичья фамилия
                      <input
                        value={selectedPerson.maidenName ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            maidenName: emptyToUndefined(event.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                  <div className={styles.row}>
                    <label className={styles.field}>
                      Пол
                      <select
                        value={selectedPerson.sex}
                        onChange={(event) =>
                          updatePerson({ sex: event.target.value as Sex })
                        }
                      >
                        <option value="male">мужской</option>
                        <option value="female">женский</option>
                        <option value="unknown">не указан</option>
                      </select>
                    </label>
                    <label className={styles.field}>
                      Статус жизни
                      <select
                        value={selectedPerson.lifeStatus}
                        onChange={(event) =>
                          updatePerson({
                            lifeStatus: event.target.value as Person["lifeStatus"],
                          })
                        }
                      >
                        <option value="living">жив</option>
                        <option value="deceased">умер</option>
                        <option value="unknown">не установлен</option>
                      </select>
                    </label>
                    <label className={styles.field}>
                      Статус сведений
                      <select
                        value={selectedPerson.factStatus}
                        onChange={(event) =>
                          updatePerson({
                            factStatus: event.target.value as FactStatus,
                          })
                        }
                      >
                        {FACT_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.field}>
                      Место рождения
                      <select
                        value={selectedPerson.birthPlaceId ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            birthPlaceId: emptyToUndefined(event.target.value),
                          })
                        }
                      >
                        <option value="">не указано</option>
                        {archive.places.map((place) => (
                          <option key={place.id} value={place.id}>
                            {place.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className={styles.row}>
                    <label className={styles.field}>
                      Рождение, как писать
                      <input
                        value={selectedPerson.birth?.display ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            birth: event.target.value
                              ? {
                                  ...selectedPerson.birth,
                                  display: event.target.value,
                                }
                              : undefined,
                          })
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      Год рождения
                      <input
                        value={selectedPerson.birth?.year ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            birth: {
                              display:
                                selectedPerson.birth?.display || event.target.value,
                              year: parseOptionalNumber(event.target.value),
                              month: selectedPerson.birth?.month,
                              day: selectedPerson.birth?.day,
                              note: selectedPerson.birth?.note,
                            },
                          })
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      Смерть, как писать
                      <input
                        value={selectedPerson.death?.display ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            death: event.target.value
                              ? {
                                  ...selectedPerson.death,
                                  display: event.target.value,
                                }
                              : undefined,
                          })
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      Год смерти
                      <input
                        value={selectedPerson.death?.year ?? ""}
                        onChange={(event) =>
                          updatePerson({
                            death: {
                              display:
                                selectedPerson.death?.display || event.target.value,
                              year: parseOptionalNumber(event.target.value),
                              month: selectedPerson.death?.month,
                              day: selectedPerson.death?.day,
                              note: selectedPerson.death?.note,
                            },
                          })
                        }
                      />
                    </label>
                  </div>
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
                  <button
                    type="button"
                    className={clsx(styles.button, styles.danger)}
                    onClick={deletePerson}
                  >
                    Удалить человека
                  </button>
                </div>
              )}
            </div>
          )}
          {tab === "relations" && (
            <>
              <p className={styles.note}>
                Для связи «родитель» первый человек — родитель, второй — ребёнок.
                Братья, тёти и дяди появятся на сайте сами, когда будут общие родители.
              </p>
              <RelationForm people={archive.people} onAdd={addRelationship} />
              <ul className={styles.list}>
                {archive.relationships.map((relationship) => {
                  const from = archive.people.find(
                    (person) => person.id === relationship.fromId,
                  );
                  const to = archive.people.find(
                    (person) => person.id === relationship.toId,
                  );

                  return (
                    <li key={relationship.id}>
                      <div className={styles.actions}>
                        <span>
                          {relationship.type === "parent" ? "Родитель" : "Супруги"}:{" "}
                          {from?.displayName ?? relationship.fromId} →{" "}
                          {to?.displayName ?? relationship.toId}
                        </span>
                        <button
                          type="button"
                          className={clsx(styles.button, styles.secondary)}
                          onClick={() => {
                            const next = structuredClone(getArchiveData());
                            next.relationships = next.relationships.filter(
                              (item) => item.id !== relationship.id,
                            );
                            saveArchive(next);
                          }}
                        >
                          Удалить
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {tab === "events" && (
            <div className={styles.split}>
              <div>
                <button className={styles.button} type="button" onClick={addEvent}>
                  Добавить событие
                </button>
                <ul className={styles.list}>
                  {archive.events.map((event) => (
                    <li key={event.id}>
                      <button
                        type="button"
                        className={
                          event.id === selectedEventId ? styles.listActive : undefined
                        }
                        onClick={() => setSelectedEventId(event.id)}
                      >
                        {event.year} · {event.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {selectedEvent && (
                <EventEditor
                  event={selectedEvent}
                  people={archive.people}
                  places={archive.places}
                  onChange={(patch) => {
                    const next = structuredClone(getArchiveData());
                    next.events = next.events.map((item) =>
                      item.id === selectedEvent.id ? { ...item, ...patch } : item,
                    );
                    saveArchive(next);
                  }}
                  onDelete={() => {
                    const next = structuredClone(getArchiveData());
                    next.events = next.events.filter(
                      (item) => item.id !== selectedEvent.id,
                    );
                    saveArchive(next);
                    setSelectedEventId(next.events[0]?.id ?? "");
                  }}
                />
              )}
            </div>
          )}
          {tab === "places" && (
            <div className={styles.split}>
              <div>
                <button className={styles.button} type="button" onClick={addPlace}>
                  Добавить место
                </button>
                <ul className={styles.list}>
                  {archive.places.map((place) => (
                    <li key={place.id}>
                      <button
                        type="button"
                        className={
                          place.id === selectedPlaceId ? styles.listActive : undefined
                        }
                        onClick={() => setSelectedPlaceId(place.id)}
                      >
                        {place.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {selectedPlace && (
                <PlaceEditor
                  place={selectedPlace}
                  people={archive.people}
                  onChange={(patch) => {
                    const next = structuredClone(getArchiveData());
                    next.places = next.places.map((item) =>
                      item.id === selectedPlace.id ? { ...item, ...patch } : item,
                    );
                    saveArchive(next);
                  }}
                />
              )}
            </div>
          )}
          {tab === "artifacts" && (
            <div className={styles.split}>
              <ul className={styles.list}>
                {archive.artifacts.map((artifact) => (
                  <li key={artifact.id}>
                    <button
                      type="button"
                      className={
                        artifact.id === selectedArtifactId
                          ? styles.listActive
                          : undefined
                      }
                      onClick={() => setSelectedArtifactId(artifact.id)}
                    >
                      {artifact.title}
                    </button>
                  </li>
                ))}
              </ul>
              {selectedArtifact && (
                <ArtifactEditor
                  artifact={selectedArtifact}
                  onChange={(patch) => {
                    const next = structuredClone(getArchiveData());
                    next.artifacts = next.artifacts.map((item) =>
                      item.id === selectedArtifact.id ? { ...item, ...patch } : item,
                    );
                    saveArchive(next);
                  }}
                />
              )}
            </div>
          )}
          {tab === "archive" && (
            <>
              <p className={styles.note}>
                Правки сохраняются в этом браузере и сразу меняют дерево, события, места
                и карточки. Чтобы перенести архив, скачайте JSON и загрузите его на
                другом устройстве.
              </p>
              <div className={styles.actions}>
                <button
                  className={styles.button}
                  type="button"
                  onClick={downloadArchive}
                >
                  Скачать JSON
                </button>
                <label className={clsx(styles.button, styles.secondary)}>
                  Загрузить JSON
                  <input
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        void importArchive(file);
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={clsx(styles.button, styles.danger)}
                  onClick={() => {
                    resetArchiveData();
                    setError("");
                  }}
                >
                  Вернуть исходный архив
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

type RelationFormProps = {
  people: Person[];
  onAdd: (type: Relationship["type"], fromId: string, toId: string) => void;
};

/**
 * Форма добавления родственной связи.
 *
 * @param {RelationFormProps} props Люди и обработчик добавления.
 * @returns {ReactElement} Форма связи.
 */
const RelationForm = ({ people, onAdd }: RelationFormProps): ReactElement => {
  const [type, setType] = useState<Relationship["type"]>("parent");
  const [fromId, setFromId] = useState(people[0]?.id ?? "");
  const [toId, setToId] = useState(people[1]?.id ?? people[0]?.id ?? "");

  return (
    <div className={styles.row}>
      <label className={styles.field}>
        Тип
        <select
          value={type}
          onChange={(event) => setType(event.target.value as Relationship["type"])}
        >
          <option value="parent">Родитель → ребёнок</option>
          <option value="spouse">Супруги</option>
        </select>
      </label>
      <label className={styles.field}>
        Первый человек
        <select value={fromId} onChange={(event) => setFromId(event.target.value)}>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.displayName}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Второй человек
        <select value={toId} onChange={(event) => setToId(event.target.value)}>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.displayName}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.field}>
        &nbsp;
        <button
          type="button"
          className={styles.button}
          onClick={() => onAdd(type, fromId, toId)}
        >
          Добавить связь
        </button>
      </div>
    </div>
  );
};

type EventEditorProps = {
  event: FamilyEvent;
  people: Person[];
  places: Place[];
  onChange: (patch: Partial<FamilyEvent>) => void;
  onDelete: () => void;
};

/**
 * Редактор одного события.
 *
 * @param {EventEditorProps} props Событие и обработчики.
 * @returns {ReactElement} Форма события.
 */
const EventEditor = ({
  event,
  people,
  places,
  onChange,
  onDelete,
}: EventEditorProps): ReactElement => {
  return (
    <div>
      <label className={styles.field}>
        Название
        <input
          value={event.title}
          onChange={(changeEvent) => onChange({ title: changeEvent.target.value })}
        />
      </label>
      <div className={styles.row}>
        <label className={styles.field}>
          Год
          <input
            value={event.year}
            onChange={(changeEvent) =>
              onChange({ year: Number(changeEvent.target.value) || event.year })
            }
          />
        </label>
        <label className={styles.field}>
          Дата, как писать
          <input
            value={event.date?.display ?? ""}
            onChange={(changeEvent) =>
              onChange({
                date: changeEvent.target.value
                  ? { ...event.date, display: changeEvent.target.value }
                  : undefined,
              })
            }
          />
        </label>
        <label className={styles.field}>
          Место
          <select
            value={event.placeId ?? ""}
            onChange={(changeEvent) =>
              onChange({ placeId: emptyToUndefined(changeEvent.target.value) })
            }
          >
            <option value="">не указано</option>
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={styles.field}>
        Описание
        <textarea
          rows={4}
          value={event.summary}
          onChange={(changeEvent) => onChange({ summary: changeEvent.target.value })}
        />
      </label>
      <fieldset className={styles.field}>
        <legend>Люди</legend>
        {people.map((person) => (
          <label key={person.id}>
            <input
              type="checkbox"
              checked={event.personIds.includes(person.id)}
              onChange={(changeEvent) => {
                const personIds = changeEvent.target.checked
                  ? [...event.personIds, person.id]
                  : event.personIds.filter((id) => id !== person.id);
                onChange({ personIds });
              }}
            />{" "}
            {person.displayName}
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className={clsx(styles.button, styles.danger)}
        onClick={onDelete}
      >
        Удалить событие
      </button>
    </div>
  );
};

type PlaceEditorProps = {
  place: Place;
  people: Person[];
  onChange: (patch: Partial<Place>) => void;
};

/**
 * Редактор одного места.
 *
 * @param {PlaceEditorProps} props Место и обработчик записи.
 * @returns {ReactElement} Форма места.
 */
const PlaceEditor = ({ place, people, onChange }: PlaceEditorProps): ReactElement => {
  return (
    <div>
      <label className={styles.field}>
        Название
        <input
          value={place.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </label>
      <label className={styles.field}>
        Регион
        <input
          value={place.region ?? ""}
          onChange={(event) =>
            onChange({ region: emptyToUndefined(event.target.value) })
          }
        />
      </label>
      <label className={styles.field}>
        Описание
        <textarea
          rows={4}
          value={place.summary}
          onChange={(event) => onChange({ summary: event.target.value })}
        />
      </label>
      <div className={styles.row}>
        <label className={styles.field}>
          Широта
          <input
            value={place.lat ?? ""}
            onChange={(event) =>
              onChange({ lat: parseOptionalNumber(event.target.value) })
            }
          />
        </label>
        <label className={styles.field}>
          Долгота
          <input
            value={place.lon ?? ""}
            onChange={(event) =>
              onChange({ lon: parseOptionalNumber(event.target.value) })
            }
          />
        </label>
      </div>
      <fieldset className={styles.field}>
        <legend>Люди</legend>
        {people.map((person) => (
          <label key={person.id}>
            <input
              type="checkbox"
              checked={place.personIds.includes(person.id)}
              onChange={(event) => {
                const personIds = event.target.checked
                  ? [...place.personIds, person.id]
                  : place.personIds.filter((id) => id !== person.id);
                onChange({ personIds });
              }}
            />{" "}
            {person.displayName}
          </label>
        ))}
      </fieldset>
    </div>
  );
};

type ArtifactEditorProps = {
  artifact: Artifact;
  onChange: (patch: Partial<Artifact>) => void;
};

/**
 * Редактор одного материала архива.
 *
 * @param {ArtifactEditorProps} props Материал и обработчик записи.
 * @returns {ReactElement} Форма материала.
 */
const ArtifactEditor = ({ artifact, onChange }: ArtifactEditorProps): ReactElement => {
  return (
    <div>
      <label className={styles.field}>
        Название
        <input
          value={artifact.title}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </label>
      <label className={styles.field}>
        Кратко
        <textarea
          rows={3}
          value={artifact.summary}
          onChange={(event) => onChange({ summary: event.target.value })}
        />
      </label>
      <label className={styles.field}>
        Текст, абзацы через пустую строку
        <textarea
          rows={8}
          value={(artifact.body ?? []).join("\n\n")}
          onChange={(event) =>
            onChange({
              body: event.target.value
                .split(/\n\s*\n/)
                .map((item) => item.trim())
                .filter(Boolean),
            })
          }
        />
      </label>
    </div>
  );
};
