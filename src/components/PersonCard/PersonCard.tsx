import type { ReactElement } from "react";
import type { Person } from "@archive";
import { getBranchColor, getPersonCardModel } from "../../lib/personView";
import styles from "./PersonCard.module.css";
import clsx from "clsx";

type PersonCardProps = {
  person: Person | null;
  role?: string;
  selected?: boolean;
  variant?: "node" | "catalog";
  onSelect?: (personId: string) => void;
  onCenter?: (personId: string) => void;
};

/**
 * Компактная карточка человека для дерева и каталога.
 *
 * @param {PersonCardProps} props Человек, роль и обработчики.
 * @returns {ReactElement} Карточка.
 */
export const PersonCard = ({
  person,
  role,
  selected = false,
  variant = "node",
  onSelect,
  onCenter,
}: PersonCardProps): ReactElement => {
  if (!person) {
    return (
      <div className={clsx(styles.card, styles.cardUnknown)}>
        <div className={styles.avatar}>?</div>
        <div className={styles.body}>
          <span className={styles.role}>{role ?? "Предок"}</span>
          <span className={styles.name}>Не установлено</span>
        </div>
      </div>
    );
  }

  const model = getPersonCardModel(person);

  return (
    <button
      type="button"
      className={clsx(
        styles.card,
        variant === "catalog" && styles.catalog,
        selected && styles.cardSelected,
      )}
      id={`person-card-${person.id}`}
      onClick={() => onSelect?.(person.id)}
      onDoubleClick={() => onCenter?.(person.id)}
    >
      <span
        className={styles.avatar}
        style={{ background: getBranchColor(model.branch) }}
        aria-hidden="true"
      >
        {model.initials}
      </span>
      <span className={styles.body}>
        <span className={styles.role}>{role ?? model.branch}</span>
        <span className={styles.name}>{model.displayName}</span>
        <span className={styles.meta}>
          {[
            model.years,
            model.maidenName ? `урожд. ${model.maidenName}` : "",
            variant === "node" ? model.birthPlace : "",
          ]
            .filter(Boolean)
            .join(" · ") || (variant === "catalog" ? model.summary : "")}
        </span>
      </span>
    </button>
  );
};
