import { useCallback, type ReactElement } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getLivePerson } from "@archive";
import { FamilyMap } from "../../components/FamilyMap/FamilyMap";
import { formatFactStatus } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../shared/pages.module.css";

/**
 * География семьи: Яндекс Карта и карточка населённого пункта.
 *
 * @returns {ReactElement} Страница мест.
 */
export const PlacesPage = (): ReactElement => {
  const archive = useArchiveData();
  const { placeId } = useParams();
  const navigate = useNavigate();
  const { setSelectedPersonId } = useArchiveUi();
  const selected = placeId
    ? archive.places.find((place) => place.id === placeId)
    : archive.places[0];

  const handleSelectPlace = useCallback(
    (nextPlaceId: string) => {
      navigate(`/places/${nextPlaceId}`);
    },
    [navigate],
  );

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Места</h1>
      <p className={styles.lead}>
        Карта показывает населённые пункты из сводки. Координаты справочные и не
        заменяют архивную привязку. «Людкино село» на карту не нанесено: упоминание
        неясно.
      </p>
      <div className={styles.mapLayout}>
        <FamilyMap
          places={archive.places}
          selectedPlaceId={selected?.id}
          onSelectPlace={handleSelectPlace}
        />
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
                  const person = getLivePerson(personId);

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
          <ul className={styles.placeList}>
            {archive.places.map((place) => (
              <li key={place.id}>
                <Link
                  to={`/places/${place.id}`}
                  className={
                    selected?.id === place.id ? styles.placeLinkActive : undefined
                  }
                >
                  {place.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};
