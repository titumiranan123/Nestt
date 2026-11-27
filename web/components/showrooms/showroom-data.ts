export type MapPoint = { x: number; y: number };
export type GeographicPoint = { latitude: number; longitude: number };

export type Showroom = {
  id: string;
  displayNumber: number;
  name: string;
  district: string;
  area: string;
  hours: string | null;
  mapPoint?: MapPoint;
  coordinates?: GeographicPoint;
  phone?: string | null;
  mapUrl?: string;
  mapEmbedUrl?: string | null;
};

// Sample branches and neighbourhood coordinates for the illustrative locator.
export const sampleShowrooms: Showroom[] = [
  {
    id: "sample-gulshan",
    displayNumber: 1,
    name: "Nestt Gulshan",
    district: "Dhaka",
    area: "Gulshan Avenue, Dhaka",
    hours: "Daily · 10 AM–8 PM",
    mapPoint: { x: 65, y: 44.5 },
    coordinates: { latitude: 23.7937, longitude: 90.414 },
  },
  {
    id: "sample-banani",
    displayNumber: 2,
    name: "Nestt Banani",
    district: "Dhaka",
    area: "Banani, Dhaka",
    hours: "Daily · 10 AM–8 PM",
    mapPoint: { x: 47, y: 24 },
    coordinates: { latitude: 23.7938, longitude: 90.4043 },
  },
  {
    id: "sample-dhanmondi",
    displayNumber: 3,
    name: "Nestt Dhanmondi",
    district: "Dhaka",
    area: "Dhanmondi, Dhaka",
    hours: "Daily · 10 AM–8 PM",
    mapPoint: { x: 25, y: 71 },
    coordinates: { latitude: 23.7462, longitude: 90.3742 },
  },
];

// Compare great-circle distances without converting them to kilometres.
export function areaDistance(origin: GeographicPoint, area: GeographicPoint) {
  const radians = Math.PI / 180;
  const latitude = (area.latitude - origin.latitude) * radians;
  const longitude = (area.longitude - origin.longitude) * radians;
  return Math.sin(latitude / 2) ** 2
    + Math.cos(origin.latitude * radians) * Math.cos(area.latitude * radians) * Math.sin(longitude / 2) ** 2;
}
