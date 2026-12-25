export async function searchPlaceNominatim(query) {
  const trimmed = (query || "").trim();
  if (!trimmed) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
    trimmed
  )}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    throw new Error("Location search service is temporarily unavailable.");
  }
  const results = await res.json();
  return (results || []).map((item) => ({
    display_name: item.display_name,
    lat: Number(Number(item.lat).toFixed(6)),
    lng: Number(Number(item.lon).toFixed(6)),
  }));
}
