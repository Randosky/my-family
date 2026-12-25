import { useMemo, type ReactElement } from "react";
import { Link, useParams } from "react-router";
import { getPerson, getPlace, places } from "@archive";
import { formatFactStatus } from "../../lib/format";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../shared/pages.module.css";

const BOUNDS = {
  minLon: 45.2,
  maxLon: 62.2,
  minLat: 52.6,
  maxLat: 57.6,
};

/**
 * Переводит широту и долготу в координаты учебной схемы.
 *
 * @param {number} lat Широта.
 * @param {number} lon Долгота.
 * @returns {{ x: number; y: number }} Точка на схеме 800×520.
 */
const project = (lat: number, lon: number): { x: number; y: number } => {
  const x = ((lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * 760 + 20;
  const y = ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 480 + 20;
  return { x, y };
};

/**
 * География семьи: схема мест и карточка населённого пункта.
 *
 * @returns {ReactElement} Страница мест.
 */
export const PlacesPage = (): ReactElement => {
  const { placeId } = useParams();
  const { setSelectedPersonId } = useArchiveUi();
  const selected = placeId ? getPlace(placeId) : places[0];

  const points = useMemo(
    () =>
      places
        .filter((place) => place.lat !== undefined && place.lon !== undefined)
        .map((place) => ({
          place,
          ...project(place.lat!, place.lon!),
        })),
    [],
  );

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Места</h1>
      <p className={styles.lead}>
        Схема показывает населённые пункты из сводки. Координаты справочные и не
        заменяют архивную привязку. «Людкино село» на карту не нанесено: упоминание
        неясно.
      </p>
      <div className={styles.mapLayout}>
        <svg
          className={styles.map}
          viewBox="0 0 800 520"
          role="img"
          aria-label="Схема мест семьи"
        >
          <rect width="800" height="520" fill="#eef3f4" />
          <path
            d="M70 210 C 160 180, 210 250, 280 230 S 390 160, 470 190 S 620 250, 740 210"
            fill="none"
            stroke="#c5d5dc"
            strokeWidth="18"
          />
          <text x="28" y="36" fill="#3d4038" fontSize="13">
            Поволжье — Южный Урал
          </text>
          {points.map(({ place, x, y }) => (
            <Link key={place.id} to={`/places/${place.id}`}>
              <circle
                cx={x}
                cy={y}
                r={selected?.id === place.id ? 16 : 12}
                fill={place.status === "hypothesis" ? "#8a6a3d" : "#1c1e19"}
              />
              <text x={x + 16} y={y + 4} fill="#1c1e19" fontSize="13" fontWeight="700">
                {place.name}
              </text>
            </Link>
          ))}
        </svg>
        <aside className={styles.placePanel}>
          {selected ? (
            <>
              <h2 className={styles.eventTitle}>{selected.name}</h2>
              {selected.region && <p>{selected.region}</p>}
              <p>{selected.summary}</p>
              {selected.coordinateNote && <p>{selected.coordinateNote}</p>}
              <p>{formatFactStatus(selected.status)}</p>
              <h3>Люди</h3>
              <ul>
                {selected.personIds.map((personId) => {
                  const person = getPerson(personId);

                  if (!person) {
                    return null;
                  }

                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedPersonId(person.id)}
                      >
                        {person.displayName}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p>Место не найдено.</p>
          )}
          <h3>Все места</h3>
          <ul>
            {places.map((place) => (
              <li key={place.id}>
                <Link to={`/places/${place.id}`}>{place.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};
