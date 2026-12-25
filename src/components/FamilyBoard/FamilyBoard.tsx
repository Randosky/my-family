import type { ReactElement } from "react";
import type { Person } from "@archive";
import {
  getAuntsUncles,
  getChildren,
  getParents,
  getSiblings,
  getSpouses,
} from "../../lib/familyGraph";
import { formatLifeYears } from "../../lib/format";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "./FamilyBoard.module.css";

type PersonGroupProps = {
  title: string;
  people: Person[];
  emptyText: string;
  onSelect: (personId: string) => void;
};

/**
 * Рисует группу родственников карточками.
 *
 * @param {PersonGroupProps} props Заголовок, люди и обработчик выбора.
 * @returns {ReactElement} Секция группы.
 */
const PersonGroup = ({
  title,
  people,
  emptyText,
  onSelect,
}: PersonGroupProps): ReactElement => {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {people.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        <div className={styles.grid}>
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              className={styles.card}
              id={`family-card-${person.id}`}
              onClick={() => onSelect(person.id)}
            >
              <span className={styles.name}>{person.displayName}</span>
              <span className={styles.meta}>
                {formatLifeYears(person) || person.summary}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

/**
 * Показывает всех близких родственников корневого человека и полный реестр.
 *
 * @returns {ReactElement} Доска семьи.
 */
export const FamilyBoard = (): ReactElement => {
  const archive = useArchiveData();
  const { rootPersonId, setSelectedPersonId, setChartMode } = useArchiveUi();
  const root = archive.people.find((person) => person.id === rootPersonId);
  const parents = root ? getParents(root.id, true) : { others: [] };
  const parentPeople = [parents.father, parents.mother, ...parents.others].filter(
    (person): person is Person => Boolean(person),
  );

  return (
    <div className={styles.wrap}>
      <h1 className={styles.heading}>Семья</h1>
      <p className={styles.lead}>
        Здесь видны не только предки, но и братья, сёстры, тёти, дяди и остальные люди
        реестра. Веер по-прежнему показывает только предков.
      </p>
      <div>
        <button type="button" onClick={() => setChartMode("fan")}>
          Вернуться к вееру
        </button>
      </div>
      {root && (
        <>
          <PersonGroup
            title="Выбранный человек"
            people={[root]}
            emptyText=""
            onSelect={setSelectedPersonId}
          />
          <PersonGroup
            title="Родители"
            people={parentPeople}
            emptyText="Родители в реестре не установлены."
            onSelect={setSelectedPersonId}
          />
          <PersonGroup
            title="Супруги"
            people={getSpouses(root.id)}
            emptyText="Супруги в реестре не указаны."
            onSelect={setSelectedPersonId}
          />
          <PersonGroup
            title="Братья и сёстры"
            people={getSiblings(root.id)}
            emptyText="Братья и сёстры в реестре не указаны."
            onSelect={setSelectedPersonId}
          />
          <PersonGroup
            title="Тёти и дяди"
            people={getAuntsUncles(root.id)}
            emptyText="Тёти и дяди в реестре не указаны."
            onSelect={setSelectedPersonId}
          />
          <PersonGroup
            title="Дети"
            people={getChildren(root.id)}
            emptyText="Дети в реестре не указаны."
            onSelect={setSelectedPersonId}
          />
        </>
      )}
      <PersonGroup
        title="Весь реестр"
        people={archive.people}
        emptyText="Реестр пуст."
        onSelect={setSelectedPersonId}
      />
    </div>
  );
};
