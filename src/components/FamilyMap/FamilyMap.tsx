import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import type { Place } from "@archive";
import {
  getPointsBounds,
  loadYandexMaps,
  type LngLat,
  type YandexMapInstance,
} from "../../lib/yandexMaps";
import styles from "./FamilyMap.module.css";
import clsx from "clsx";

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
 * Собирает DOM-кнопку метки для Яндекс Карты.
 *
 * @param {MappedPlace} place Место с координатами.
 * @param {boolean} isActive Выбрано ли место сейчас.
 * @param {(placeId: string) => void} onSelectPlace Обработчик выбора места.
 * @returns {HTMLButtonElement} Кнопка метки.
 */
const createMarkerElement = (
  place: MappedPlace,
  isActive: boolean,
  onSelectPlace: (placeId: string) => void,
): HTMLButtonElement => {
  const marker = document.createElement("button");
  marker.type = "button";
  marker.className = clsx(
    styles.marker,
    place.status === "hypothesis" && styles.markerHypothesis,
    isActive && styles.markerActive,
  );
  marker.id = `map-marker-${place.id}`;
  marker.dataset.placeId = place.id;
  marker.setAttribute("aria-label", place.name);

  const dot = document.createElement("span");
  dot.className = styles.markerDot;
  const label = document.createElement("span");
  label.className = styles.markerLabel;
  label.textContent = place.name;
  marker.append(dot, label);
  marker.addEventListener("click", () => onSelectPlace(place.id));

  return marker;
};

/**
 * Интерактивная Яндекс Карта с метками семейных мест.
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
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim() ?? "";
  const mappedPlaces = useMemo(() => places.filter(hasCoordinates), [places]);

  /** Создаёт карту, слои и метки после загрузки JS API. */
  useEffect(() => {
    const container = containerRef.current;

    if (!container || !apiKey) {
      return;
    }

    let cancelled = false;
    let map: YandexMapInstance | null = null;

    const mountMap = async (): Promise<void> => {
      try {
        const ymaps3 = await loadYandexMaps(apiKey);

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
          map?.addChild(
            new ymaps3.YMapMarker(
              {
                coordinates: [place.lon, place.lat],
              },
              createMarkerElement(place, false, onSelectPlace),
            ),
          );
        });

        if (bounds) {
          map.setLocation({ bounds, duration: 0 });
        }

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

  /** Обновляет вид меток без пересоздания карты. */
  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    mappedPlaces.forEach((place) => {
      const marker = container.querySelector<HTMLButtonElement>(
        `#map-marker-${place.id}`,
      );

      if (!marker) {
        return;
      }

      marker.className = clsx(
        styles.marker,
        place.status === "hypothesis" && styles.markerHypothesis,
        place.id === selectedPlaceId && styles.markerActive,
      );
    });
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
          Не удалось загрузить Яндекс Карту. Проверьте ключ и ограничение по HTTP
          Referer.
        </p>
      )}
    </div>
  );
};
