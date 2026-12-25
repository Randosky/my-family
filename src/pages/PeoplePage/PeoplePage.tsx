import { useMemo, type ReactElement } from "react";
import { useSearchParams } from "react-router";
import { PersonCard } from "../../components/PersonCard/PersonCard";
import { getPersonBranches } from "../../lib/personView";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../OverviewPage/OverviewPage.module.css";

/**
 * Каталог людей архива с фильтром по фамильной ветви.
 *
 * @returns {ReactElement} Список людей.
 */
export const PeoplePage = (): ReactElement => {
  const archive = useArchiveData();
  const { setSelectedPersonId } = useArchiveUi();
  const [params] = useSearchParams();
  const branch = params.get("branch");

  const people = useMemo(() => {
    if (!branch) {
      return archive.people;
    }

    return archive.people.filter((person) =>
      getPersonBranches(person).includes(branch as ReturnType<typeof getPersonBranches>[number]),
    );
  }, [archive.people, branch]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{branch ?? "Люди"}</h1>
      <p className={styles.lead}>
        {people.length} человек в текущем списке. Нажмите карточку, чтобы открыть
        сведения.
      </p>
      <div className={styles.grid}>
        {people.map((person) => (
          <PersonCard
            key={person.id}
            person={person}
            variant="catalog"
            onSelect={setSelectedPersonId}
          />
        ))}
      </div>
    </div>
  );
};
