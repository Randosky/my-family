import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import type { Place } from "@archive";
import {
  escapeMapText,
  getPointsBounds,
  loadYandexMaps,
  type LatLon,
  type YandexMapInstance,
  type YandexPlacemark,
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
 * Интерактивная Яндекс Карта с метками и балунами.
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
  const markersRef = useRef<Map<string, YandexPlacemark>>(new Map());
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim() ?? "";
  const mappedPlaces = useMemo(() => places.filter(hasCoordinates), [places]);

  /** Создаёт карту и метки после загрузки JS API 2.1. */
  useEffect(() => {
    const container = containerRef.current;

    if (!container || !apiKey) {
      return;
    }

    let cancelled = false;
    let map: YandexMapInstance | null = null;
    const markers = new Map<string, YandexPlacemark>();

    const mountMap = async (): Promise<void> => {
      try {
        const ymaps = await loadYandexMaps(apiKey);

        if (cancelled || !containerRef.current) {
          return;
        }

        const points = mappedPlaces.map((place) => [place.lat, place.lon] as LatLon);
        map = new ymaps.Map(
          containerRef.current,
          {
            center: points[0] ?? [53.4072, 58.9794],
            zoom: 5,
            controls: ["zoomControl"],
          },
          { suppressMapOpenBlock: true },
        );

        mappedPlaces.forEach((place) => {
          const marker = new ymaps.Placemark(
            [place.lat, place.lon],
            {
              balloonContentHeader: escapeMapText(place.name),
              balloonContentBody: escapeMapText(place.summary),
              hintContent: escapeMapText(place.name),
            },
            {
              preset: "islands#circleDotIcon",
              iconColor: "#28543d",
            },
          );

          marker.events.add("click", () => {
            onSelectPlace(place.id);
            markers.forEach((item, placeId) => {
              if (placeId === place.id) {
                item.balloon.open();
                return;
              }

              item.balloon.close();
            });
          });
          markers.set(place.id, marker);
          map?.geoObjects.add(marker);
        });

        const bounds = getPointsBounds(points);

        if (bounds) {
          map.setBounds(bounds, { checkZoomRange: true, zoomMargin: 36, duration: 0 });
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
      if (placeId === selectedPlaceId) {
        marker.balloon.open();
        return;
      }

      marker.balloon.close();
    });

    const selected = mappedPlaces.find((place) => place.id === selectedPlaceId);

    if (selected) {
      map.setCenter([selected.lat, selected.lon], 10, { duration: 300 });
      return;
    }

    const bounds = getPointsBounds(
      mappedPlaces.map((place) => [place.lat, place.lon] as LatLon),
    );

    if (bounds) {
      map.setBounds(bounds, { checkZoomRange: true, zoomMargin: 36, duration: 300 });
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
          по HTTP Referer для family.randosky.ru и localhost.
        </p>
      )}
    </div>
  );
};
