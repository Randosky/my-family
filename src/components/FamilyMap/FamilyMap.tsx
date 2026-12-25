import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import type { Place } from "@archive";
import {
  getPointsBounds,
  loadYandexMaps,
  type LngLat,
  type YandexDefaultMarker,
  type YandexMapInstance,
} from "../../lib/yandexMaps";
import styles from "./FamilyMap.module.css";

type FamilyMapProps = {
  places: Place[];
  selectedPlaceId?: string;
  onSelectPlace: (placeId: string) => void;
};

type MappedPlace = Place & {
  lat: number;
  lon: number;
};

/**
 * Проверяет, что у места есть справочные координаты.
 *
 * @param {Place} place Место архива.
 * @returns {place is MappedPlace} true, если широта и долгота заданы.
 */
const hasCoordinates = (place: Place): place is MappedPlace => {
  return place.lat !== undefined && place.lon !== undefined;
};

/**
 * Собирает содержимое всплывающего окна места.
 *
 * @param {MappedPlace} place Место с координатами.
 * @param {(placeId: string) => void} onSelectPlace Обработчик выбора места.
 * @returns {HTMLElement} Узел popup.
 */
const createPopupContent = (
  place: MappedPlace,
  onSelectPlace: (placeId: string) => void,
): HTMLElement => {
  const popup = document.createElement("div");
  popup.className = styles.popup;

  const title = document.createElement("strong");
  title.textContent = place.name;

  const text = document.createElement("p");
  text.textContent = place.summary;

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Открыть место";
  button.addEventListener("click", () => onSelectPlace(place.id));

  popup.append(title, text, button);
  return popup;
};

/**
 * Интерактивная Яндекс Карта с метками и всплывающими окнами.
 *
 * @param {FamilyMapProps} props Места, выбранная точка и обработчик выбора.
 * @returns {ReactElement} Контейнер карты.
 */
export const FamilyMap = ({
  places,
  selectedPlaceId,
  onSelectPlace,
}: FamilyMapProps): ReactElement => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<YandexMapInstance | null>(null);
  const markersRef = useRef<Map<string, YandexDefaultMarker>>(new Map());
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim() ?? "";
  const mappedPlaces = useMemo(() => places.filter(hasCoordinates), [places]);

  /** Создаёт карту, слои и метки с popup после загрузки JS API. */
  useEffect(() => {
    const container = containerRef.current;

    if (!container || !apiKey) {
      return;
    }

    let cancelled = false;
    let map: YandexMapInstance | null = null;
    const markers = new Map<string, YandexDefaultMarker>();

    const mountMap = async (): Promise<void> => {
      try {
        const ymaps3 = await loadYandexMaps(apiKey);
        const { YMapDefaultMarker } = await ymaps3.import(
          "@yandex/ymaps3-default-ui-theme",
        );

        if (cancelled || !containerRef.current) {
          return;
        }

        const points = mappedPlaces.map((place) => [place.lon, place.lat] as LngLat);
        const bounds = getPointsBounds(points);
        map = new ymaps3.YMap(
          containerRef.current,
          {
            location: {
              center: points[0] ?? [58.9794, 53.4072],
              zoom: 5,
            },
          },
          [new ymaps3.YMapDefaultSchemeLayer(), new ymaps3.YMapDefaultFeaturesLayer()],
        );

        mappedPlaces.forEach((place) => {
          const marker = new YMapDefaultMarker({
            coordinates: [place.lon, place.lat],
            title: place.name,
            subtitle: place.region,
            popup: {
              show: false,
              position: "top",
              content: () => createPopupContent(place, onSelectPlace),
            },
            onClick: () => {
              onSelectPlace(place.id);
              markers.forEach((item, placeId) => {
                item.update({ popup: { show: placeId === place.id } });
              });
            },
          });
          markers.set(place.id, marker);
          map?.addChild(marker);
        });

        if (bounds) {
          map.setLocation({ bounds, duration: 0 });
        }

        markersRef.current = markers;
        mapRef.current = map;
        setStatus("ready");
      } catch {
        if (!cancelled) {
          setStatus("error");
        }
      }
    };

    void mountMap();

    return () => {
      cancelled = true;
      markersRef.current = new Map();
      mapRef.current = null;
      map?.destroy();
      container.replaceChildren();
    };
  }, [apiKey, mappedPlaces, onSelectPlace]);

  /** Подводит карту к выбранному месту или ко всем точкам. */
  useEffect(() => {
    const map = mapRef.current;

    if (!map || status !== "ready") {
      return;
    }

    markersRef.current.forEach((marker, placeId) => {
      marker.update({ popup: { show: placeId === selectedPlaceId } });
    });

    const selected = mappedPlaces.find((place) => place.id === selectedPlaceId);

    if (selected) {
      map.setLocation({
        center: [selected.lon, selected.lat],
        zoom: 10,
        duration: 300,
      });
      return;
    }

    const bounds = getPointsBounds(
      mappedPlaces.map((place) => [place.lon, place.lat] as LngLat),
    );

    if (bounds) {
      map.setLocation({ bounds, duration: 300 });
    }
  }, [mappedPlaces, selectedPlaceId, status]);

  if (!apiKey) {
    return (
      <div className={styles.wrap}>
        <p className={styles.status}>
          Ключ Яндекс Карт не задан. Добавьте VITE_YANDEX_MAPS_API_KEY в локальный
          .env.local или в Build variables Cloudflare.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.wrap} id="family-yandex-map">
      <div className={styles.canvas} ref={containerRef} />
      {status === "loading" && <p className={styles.status}>Загружается карта…</p>}
      {status === "error" && (
        <p className={styles.status}>
          Не удалось загрузить Яндекс Карту. Проверьте ключ JavaScript API и ограничение
          по HTTP Referer для family.randosky.ru.
        </p>
      )}
    </div>
  );
};
