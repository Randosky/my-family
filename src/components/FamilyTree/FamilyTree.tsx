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
import { ChartToolbar } from "../ChartToolbar/ChartToolbar";
import styles from "./FamilyTree.module.css";
import clsx from "clsx";

type PersonCardProps = {
  person: Person;
  role: string;
  active: boolean;
  onSelect: (personId: string) => void;
  onFocus: (personId: string) => void;
};

/**
 * Карточка родственника с выбором и сменой центра дерева.
 *
 * @param {PersonCardProps} props Человек, роль и обработчики.
 * @returns {ReactElement} Карточка.
 */
const PersonCard = ({
  person,
  role,
  active,
  onSelect,
  onFocus,
}: PersonCardProps): ReactElement => {
  return (
    <div>
      <button
        type="button"
        className={clsx(styles.card, active && styles.cardActive)}
        id={`family-card-${person.id}`}
        onClick={() => onSelect(person.id)}
      >
        <span className={styles.role}>{role}</span>
        <span className={styles.name}>{person.displayName}</span>
        <span className={styles.meta}>{formatLifeYears(person) || person.summary}</span>
      </button>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.focusButton}
          id={`family-focus-${person.id}`}
          onClick={() => onFocus(person.id)}
        >
          Сделать центром
        </button>
      </div>
    </div>
  );
};

type PersonGroupProps = {
  title: string;
  role: string;
  people: Person[];
  emptyText: string;
  activeId: string;
  onSelect: (personId: string) => void;
  onFocus: (personId: string) => void;
};

/**
 * Рисует группу родственников карточками.
 *
 * @param {PersonGroupProps} props Заголовок, люди и обработчики.
 * @returns {ReactElement} Секция группы.
 */
const PersonGroup = ({
  title,
  role,
  people,
  emptyText,
  activeId,
  onSelect,
  onFocus,
}: PersonGroupProps): ReactElement => {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {people.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        <div className={styles.grid}>
          {people.map((person) => (
            <PersonCard
              key={person.id}
              person={person}
              role={role}
              active={person.id === activeId}
              onSelect={onSelect}
              onFocus={onFocus}
            />
          ))}
        </div>
      )}
    </section>
  );
};

/**
 * Показывает близких родственников корневого человека и полный реестр.
 *
 * @returns {ReactElement} Интерактивная доска семьи.
 */
export const FamilyTree = (): ReactElement => {
  const archive = useArchiveData();
  const {
    rootPersonId,
    selectedPersonId,
    generations,
    chartMode,
    setGenerations,
    setChartMode,
    setSelectedPersonId,
    showPersonInTree,
  } = useArchiveUi();
  const root = archive.people.find((person) => person.id === rootPersonId);
  const parents = root ? getParents(root.id, true) : { others: [] };
  const parentPeople = [parents.father, parents.mother, ...parents.others].filter(
    (person): person is Person => Boolean(person),
  );
  const grandparents = parentPeople.flatMap((parent) => {
    const next = getParents(parent.id, true);
    return [next.father, next.mother, ...next.others].filter(
      (person): person is Person => Boolean(person),
    );
  });

  return (
    <div className={styles.page}>
      <ChartToolbar
        generations={generations}
        chartMode={chartMode}
        onGenerationsChange={setGenerations}
        onChartModeChange={setChartMode}
      />
      <div className={styles.scroll}>
        <h1 className={styles.heading}>Семья</h1>
        <p className={styles.lead}>
          Здесь видны родители, братья, сёстры, тёти, дяди, супруги и дети. Нажмите
          карточку, чтобы открыть сведения, или сделайте человека центром дерева.
        </p>
        {root && (
          <>
            <PersonGroup
              title="Центр дерева"
              role="Выбранный человек"
              people={[root]}
              emptyText=""
              activeId={selectedPersonId ?? root.id}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
            <PersonGroup
              title="Родители"
              role="Родитель"
              people={parentPeople}
              emptyText="Родители в реестре не установлены."
              activeId={selectedPersonId ?? ""}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
            <PersonGroup
              title="Бабушки и дедушки"
              role="Бабушка или дедушка"
              people={grandparents}
              emptyText="Бабушки и дедушки в реестре не установлены."
              activeId={selectedPersonId ?? ""}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
            <PersonGroup
              title="Братья и сёстры"
              role="Брат или сестра"
              people={getSiblings(root.id)}
              emptyText="Братья и сёстры в реестре не указаны."
              activeId={selectedPersonId ?? ""}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
            <PersonGroup
              title="Тёти и дяди"
              role="Тётя или дядя"
              people={getAuntsUncles(root.id)}
              emptyText="Тёти и дяди в реестре не указаны."
              activeId={selectedPersonId ?? ""}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
            <PersonGroup
              title="Супруги"
              role="Супруг или супруга"
              people={getSpouses(root.id)}
              emptyText="Супруги в реестре не указаны."
              activeId={selectedPersonId ?? ""}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
            <PersonGroup
              title="Дети"
              role="Ребёнок"
              people={getChildren(root.id)}
              emptyText="Дети в реестре не указаны."
              activeId={selectedPersonId ?? ""}
              onSelect={setSelectedPersonId}
              onFocus={showPersonInTree}
            />
          </>
        )}
        <PersonGroup
          title="Весь реестр"
          role="Человек реестра"
          people={archive.people}
          emptyText="Реестр пуст."
          activeId={selectedPersonId ?? ""}
          onSelect={setSelectedPersonId}
          onFocus={showPersonInTree}
        />
      </div>
    </div>
  );
};
