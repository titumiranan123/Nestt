import Image from "next/image";
import { useState } from "react";
import type { MapPoint, Showroom } from "./showroom-data";

const mapLabels = [
  { name: "Dhaka", x: 37, y: 43, className: "showroom-city-label" },
  { name: "Banani", x: 47, y: 31 },
  { name: "Gulshan", x: 65, y: 53 },
  { name: "Dhanmondi", x: 25, y: 79 },
  { name: "Hatirjheel", x: 77, y: 72, className: "showroom-water-label" },
];

export function ShowroomMap({ showrooms, selected, sample, onSelect }: {
  showrooms: Showroom[];
  selected: Showroom | undefined;
  sample: boolean;
  onSelect: (id: string) => void;
}) {
  const [zoomLevel, setZoomLevel] = useState(0);
  const zoom = 1 + zoomLevel * 0.3;
  const center = selected?.mapPoint ?? { x: 50, y: 50 };

  function position(point: MapPoint) {
    return {
      left: `${center.x + (point.x - center.x) * zoom}%`,
      top: `${center.y + (point.y - center.y) * zoom}%`,
    };
  }

  if (!sample) {
    const mapQuery = selected?.coordinates
      ? `${selected.coordinates.latitude},${selected.coordinates.longitude}`
      : `${selected?.area}, ${selected?.district}, Bangladesh`;
    return (
      <div className="showroom-map">
        {selected ? (
          <iframe className="showroom-live-map" title={`Map of ${selected.name}`}
            src={selected.mapEmbedUrl || `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
            loading="lazy" referrerPolicy="no-referrer" allowFullScreen />
        ) : <p className="showroom-map-empty">Select a showroom to see its location.</p>}
      </div>
    );
  }

  return (
    <div className="showroom-map" role="group" aria-label="Illustrative map of showroom locations">
      <Image
        className="showroom-map-image"
        src="/assets/showrooms/dhaka-map.webp"
        alt=""
        fill
        sizes="(max-width: 860px) 100vw, 60vw"
        style={{ transform: `scale(${zoom})`, transformOrigin: `${center.x}% ${center.y}%` }}
      />
      {mapLabels.map((label) => (
        <span
          key={label.name}
          aria-hidden="true"
          className={`showroom-map-label ${label.className ?? ""}`}
          style={position(label)}
        >
          {label.name}
        </span>
      ))}
      {showrooms.map((showroom) => {
        if (!showroom.mapPoint) return null;
        const active = showroom.id === selected?.id;
        const point = position(showroom.mapPoint);
        // Keep off-map pins out of the tab order when zoomed in.
        if (parseFloat(point.left) < 4 || parseFloat(point.left) > 96 || parseFloat(point.top) < 7 || parseFloat(point.top) > 93) {
          return null;
        }
        return (
          <div key={showroom.id} className="showroom-map-marker" data-active={active} style={point}>
            {active && <span aria-hidden="true" className="showroom-map-popup">{showroom.name}</span>}
            <button
              type="button"
              aria-label={`Show ${showroom.name} details`}
              aria-pressed={active}
              onClick={() => onSelect(showroom.id)}
            >
              {showroom.displayNumber}
            </button>
          </div>
        );
      })}
      <div className="showroom-map-controls">
        <button type="button" aria-label="Zoom in" disabled={zoomLevel === 2} onClick={() => setZoomLevel(zoomLevel + 1)}>+</button>
        <button type="button" aria-label="Zoom out" disabled={zoomLevel === 0} onClick={() => setZoomLevel(zoomLevel - 1)}>−</button>
      </div>
      <span className="showroom-map-key">Illustrative map</span>
    </div>
  );
}
