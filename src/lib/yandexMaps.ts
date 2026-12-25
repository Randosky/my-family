/** Координаты Яндекс Карт 2.1: широта, затем долгота. */
export type LatLon = [number, number];

/** Минимальный контракт карты JS API 2.1. */
export type YandexMapInstance = {
  geoObjects: {
    add: (child: unknown) => void;
  };
  setBounds: (
    bounds: [LatLon, LatLon],
    options?: { checkZoomRange?: boolean; zoomMargin?: number; duration?: number },
  ) => void;
  setCenter: (
    center: LatLon,
    zoom?: number,
    options?: { duration?: number },
  ) => void;
  destroy: () => void;
};

/** Метка с балуном. */
export type YandexPlacemark = {
  balloon: {
    open: () => void;
    close: () => void;
  };
  events: {
    add: (eventName: string, handler: () => void) => void;
  };
};

/** Минимальный контракт JS API Яндекс Карт 2.1. */
export type YandexMapsApi = {
  ready: (callback: () => void) => void;
  Map: new (
    element: HTMLElement,
    state: { center: LatLon; zoom: number; controls?: string[] },
    options?: { suppressMapOpenBlock?: boolean },
  ) => YandexMapInstance;
  Placemark: new (
    coordinates: LatLon,
    properties?: {
      balloonContentHeader?: string;
      balloonContentBody?: string;
      hintContent?: string;
    },
    options?: {
      preset?: string;
      iconColor?: string;
    },
  ) => YandexPlacemark;
};

declare global {
  interface Window {
    ymaps?: YandexMapsApi;
  }
}

const SCRIPT_ID = "yandex-maps-v21";

let loader: Promise<YandexMapsApi> | null = null;

/**
 * Экранирует текст для содержимого балуна.
 *
 * @param {string} value Исходная строка.
 * @returns {string} Безопасный HTML-текст.
 */
export const escapeMapText = (value: string): string => {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
};

/**
 * Загружает JS API Яндекс Карт 2.1 один раз на страницу.
 *
 * @param {string} apiKey Ключ JavaScript API.
 * @returns {Promise<YandexMapsApi>} Готовый объект ymaps.
 */
export const loadYandexMaps = (apiKey: string): Promise<YandexMapsApi> => {
  if (window.ymaps) {
    return new Promise((resolve) => {
      window.ymaps?.ready(() => resolve(window.ymaps as YandexMapsApi));
    });
  }

  if (loader) {
    return loader;
  }

  loader = new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);

    const finish = (): void => {
      if (!window.ymaps) {
        loader = null;
        reject(new Error("JS API Яндекс Карт не инициализировался"));
        return;
      }

      window.ymaps.ready(() => resolve(window.ymaps as YandexMapsApi));
    };

    if (existing) {
      existing.addEventListener("load", finish);
      existing.addEventListener("error", () => {
        loader = null;
        reject(new Error("Не удалось загрузить JS API Яндекс Карт"));
      });
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.onload = finish;
    script.onerror = () => {
      loader = null;
      reject(new Error("Не удалось загрузить JS API Яндекс Карт"));
    };
    document.head.appendChild(script);
  });

  return loader;
};

/**
 * Считает рамку карты по списку точек с небольшим запасом.
 *
 * @param {LatLon[]} points Точки в порядке широта-долгота.
 * @returns {[LatLon, LatLon] | null} Границы либо null, если точек нет.
 */
export const getPointsBounds = (points: LatLon[]): [LatLon, LatLon] | null => {
  if (points.length === 0) {
    return null;
  }

  const lats = points.map(([lat]) => lat);
  const lons = points.map(([, lon]) => lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const latPad = Math.max((maxLat - minLat) * 0.18, 0.25);
  const lonPad = Math.max((maxLon - minLon) * 0.18, 0.35);

  return [
    [minLat - latPad, minLon - lonPad],
    [maxLat + latPad, maxLon + lonPad],
  ];
};
