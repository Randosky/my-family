/** Координаты Яндекс Карт: долгота, затем широта. */
export type LngLat = [number, number];

/** Минимальный контракт карты, нужный странице мест. */
export type YandexMapInstance = {
  addChild: (child: unknown) => void;
  setLocation: (location: {
    center?: LngLat;
    zoom?: number;
    bounds?: [LngLat, LngLat];
    duration?: number;
  }) => void;
  destroy: () => void;
};

/** Маркер с всплывающим окном из пакета default-ui-theme. */
export type YandexDefaultMarker = {
  update: (props: { popup?: { show?: boolean } }) => void;
};

/** Конструктор маркера с popup. */
export type YandexDefaultMarkerConstructor = new (props: {
  coordinates: LngLat;
  title?: string;
  subtitle?: string;
  onClick?: () => void;
  popup?: {
    show?: boolean;
    position?: "top" | "right" | "bottom" | "left";
    content: () => HTMLElement;
  };
}) => YandexDefaultMarker;

/** Минимальный контракт JS API Яндекс Карт 3.0. */
export type YandexMapsApi = {
  ready: Promise<void>;
  import: (moduleName: string) => Promise<{
    YMapDefaultMarker: YandexDefaultMarkerConstructor;
  }>;
  YMap: new (
    element: HTMLElement,
    props: { location: { center: LngLat; zoom: number } },
    children?: unknown[],
  ) => YandexMapInstance;
  YMapDefaultSchemeLayer: new (props?: Record<string, never>) => unknown;
  YMapDefaultFeaturesLayer: new (props?: Record<string, never>) => unknown;
};

declare global {
  interface Window {
    ymaps3?: YandexMapsApi;
  }
}

const SCRIPT_ID = "yandex-maps-v3";

let loader: Promise<YandexMapsApi> | null = null;

/**
 * Загружает JS API Яндекс Карт один раз на страницу.
 *
 * @param {string} apiKey Ключ JavaScript API.
 * @returns {Promise<YandexMapsApi>} Готовый объект ymaps3.
 */
export const loadYandexMaps = (apiKey: string): Promise<YandexMapsApi> => {
  if (window.ymaps3) {
    return window.ymaps3.ready.then(() => window.ymaps3 as YandexMapsApi);
  }

  if (loader) {
    return loader;
  }

  loader = new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);

    if (existing) {
      existing.addEventListener("load", () => {
        if (!window.ymaps3) {
          reject(new Error("JS API Яндекс Карт не инициализировался"));
          return;
        }

        window.ymaps3.ready
          .then(() => resolve(window.ymaps3 as YandexMapsApi))
          .catch(reject);
      });
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.onload = () => {
      if (!window.ymaps3) {
        loader = null;
        reject(new Error("JS API Яндекс Карт не инициализировался"));
        return;
      }

      window.ymaps3.ready
        .then(() => resolve(window.ymaps3 as YandexMapsApi))
        .catch((error) => {
          loader = null;
          reject(error);
        });
    };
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
 * @param {LngLat[]} points Точки в порядке долгота-широта.
 * @returns {[LngLat, LngLat] | null} Границы либо null, если точек нет.
 */
export const getPointsBounds = (points: LngLat[]): [LngLat, LngLat] | null => {
  if (points.length === 0) {
    return null;
  }

  const lons = points.map(([lon]) => lon);
  const lats = points.map(([, lat]) => lat);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const lonPad = Math.max((maxLon - minLon) * 0.18, 0.35);
  const latPad = Math.max((maxLat - minLat) * 0.18, 0.25);

  return [
    [minLon - lonPad, minLat - latPad],
    [maxLon + lonPad, maxLat + latPad],
  ];
};
