import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";

export default function HeatmapLayer({ points = [], visible = true }) {
  const map = useMap();

  useEffect(() => {
    if (!visible || !points || points.length === 0 || typeof L.heatLayer !== "function") {
      return;
    }

    const heat = L.heatLayer(points, {
      radius: 32,
      blur: 22,
      maxZoom: 14,
      max: 1.0,
      gradient: {
        0.2: "#0284c7",
        0.5: "#f59e0b",
        0.8: "#ea580c",
        1.0: "#dc2626",
      },
    }).addTo(map);

    return () => {
      if (map.hasLayer(heat)) {
        map.removeLayer(heat);
      }
    };
  }, [map, points, visible]);

  return null;
}
