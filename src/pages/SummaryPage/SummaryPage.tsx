import type { ReactElement } from "react";
import { getLivePerson } from "@archive";
import { useArchiveData } from "../../state/useArchiveData";
import { useArchiveUi } from "../../state/useArchiveUi";
import styles from "../shared/pages.module.css";

/**
 * Семейная книга и список нерешённых вопросов.
 *
 * @returns {ReactElement} Страница истории.
 */
export const SummaryPage = (): ReactElement => {
  const archive = useArchiveData();
  const { setSelectedPersonId } = useArchiveUi();

  /**
   * Скачивает текст книги как Markdown.
   *
   * @returns {void}
   */
  const downloadBook = (): void => {
    const markdown = [
      `# ${archive.meta.title}`,
      "",
      archive.meta.privacyNotice,
      "",
      ...archive.bookChapters.flatMap((chapter) => [
        `## ${chapter.title}`,
        "",
        ...chapter.paragraphs,
        "",
      ]),
    ].join("\n");

    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "semeinyi-arhiv-ovinkinyh.md";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.page}>
      <div className={styles.book}>
        <p className={styles.kicker}>{archive.meta.subtitle}</p>
        <h1 className={styles.heading}>История семьи</h1>
        <p className={styles.lead}>{archive.meta.sourceNote}</p>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.chip}
            id="download-book-button"
            onClick={downloadBook}
          >
            Скачать текст
          </button>
        </div>
        <nav className={styles.toc} aria-label="Главы">
          {archive.bookChapters.map((chapter) => (
            <a key={chapter.id} className={styles.chip} href={`#${chapter.id}`}>
              {chapter.title}
            </a>
          ))}
        </nav>
        {archive.bookChapters.map((chapter) => (
          <article className={styles.chapter} id={chapter.id} key={chapter.id}>
            <p className={styles.kicker}>{chapter.kicker}</p>
            <h2>{chapter.title}</h2>
            {chapter.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>
              {chapter.personIds.map((personId) => {
                const person = getLivePerson(personId);

                if (!person) {
                  return null;
                }

                return (
                  <button
                    key={personId}
                    type="button"
                    className={styles.chip}
                    onClick={() => setSelectedPersonId(personId)}
                    style={{ marginRight: 8, marginBottom: 8 }}
                  >
                    {person.displayName}
                  </button>
                );
              })}
            </p>
          </article>
        ))}
        <article className={styles.chapter} id="open-questions">
          <p className={styles.kicker}>Рабочий список</p>
          <h2>Гипотезы и вопросы</h2>
          {archive.questions.map((question) => (
            <section key={question.id}>
              <h3>{question.title}</h3>
              <p>{question.detail}</p>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
};
