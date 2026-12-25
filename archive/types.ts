/** Статус достоверности сведения. */
export type FactStatus =
  "family" | "research" | "archive" | "correspondence" | "hypothesis" | "unknown";

/** Пол человека, если он известен по имени или семейным сведениям. */
export type Sex = "male" | "female" | "unknown";

/** Насколько полно установлен человек. */
export type Identification = "identified" | "partial" | "unnamed";

/** Дата с известной точностью. Неизвестные части не заполняются. */
export type FlexibleDate = {
  year?: number;
  month?: number;
  day?: number;
  display: string;
  note?: string;
};

/** Человек семейного реестра. */
export type Person = {
  id: string;
  registryNumber: number;
  displayName: string;
  givenName?: string;
  patronymic?: string;
  familyName?: string;
  maidenName?: string;
  sex: Sex;
  identification: Identification;
  lifeStatus: "living" | "deceased" | "unknown";
  birth?: FlexibleDate;
  death?: FlexibleDate;
  birthPlaceId?: string;
  residencePlaceIds?: string[];
  summary: string;
  biography: string[];
  notes: string[];
  sourceIds: string[];
  factStatus: FactStatus;
};

/** Базовая родственная связь. Братья, бабушки и кузены вычисляются. */
export type Relationship = {
  id: string;
  type: "parent" | "spouse";
  fromId: string;
  toId: string;
  status: FactStatus;
  note?: string;
};

/** Населённый пункт или территория. */
export type Place = {
  id: string;
  name: string;
  region?: string;
  summary: string;
  lat?: number;
  lon?: number;
  coordinateNote?: string;
  status: FactStatus;
  personIds: string[];
};

/** Событие семейной хронологии. */
export type FamilyEvent = {
  id: string;
  year: number;
  date?: FlexibleDate;
  title: string;
  summary: string;
  personIds: string[];
  placeId?: string;
  artifactIds?: string[];
  sourceIds: string[];
  status: FactStatus;
};

/** Источник сведений. */
export type Source = {
  id: string;
  title: string;
  kind: FactStatus;
  citation: string;
  url?: string;
};

/** Материал архива: документ, фотография или запись. */
export type Artifact = {
  id: string;
  title: string;
  kind: "document" | "photo" | "letter" | "research" | "card";
  summary: string;
  body?: string[];
  dateLabel?: string;
  personIds: string[];
  sourceIds: string[];
  status: FactStatus;
  originalsAvailable: boolean;
  groupNote?: string;
};

/** Гипотеза или открытый вопрос. */
export type OpenQuestion = {
  id: string;
  title: string;
  detail: string;
  personIds: string[];
  status: "hypothesis" | "unresolved";
};

/** Глава семейной книги. */
export type BookChapter = {
  id: string;
  kicker: string;
  title: string;
  paragraphs: string[];
  personIds: string[];
  artifactIds?: string[];
};

/** Служебные сведения архива. */
export type ArchiveMeta = {
  title: string;
  subtitle: string;
  compiledOn: string;
  privacyNotice: string;
  sourceNote: string;
  defaultRootPersonId: string;
  registryCount: number;
  deepestGenerationCount: number;
};
