import * as Location from 'expo-location';

export type Weather = { temperature: number; description: string; precipitation_chance: number; icon: string };

const CODES: [number[], string, string][] = [
  [[0], 'zonnig', 'sunny-outline'],
  [[1, 2], 'licht bewolkt', 'partly-sunny-outline'],
  [[3], 'bewolkt', 'cloudy-outline'],
  [[45, 48], 'mistig', 'cloudy-outline'],
  [[51, 53, 55, 56, 57], 'motregen', 'rainy-outline'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'regen', 'rainy-outline'],
  [[71, 73, 75, 77, 85, 86], 'sneeuw', 'snow-outline'],
  [[95, 96, 99], 'onweer', 'thunderstorm-outline'],
];

/**
 * Current weather at the user's location via Open-Meteo (free, no API key).
 * Only called when the user allowed location-based weather in their privacy settings.
 */
export async function getWeather(): Promise<Weather | null> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) return null;
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  // Round to ~1 km: we don't need (or send) the exact location.
  const lat = pos.coords.latitude.toFixed(2);
  const lon = pos.coords.longitude.toFixed(2);
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,weather_code&daily=precipitation_probability_max&forecast_days=1&timezone=auto',
  );
  if (!res.ok) return null;
  const data = await res.json();
  const code: number = data.current?.weather_code ?? 0;
  const match = CODES.find(([codes]) => codes.includes(code));
  return {
    temperature: Math.round(data.current?.temperature_2m ?? 0),
    description: match?.[1] ?? 'wisselvallig',
    icon: match?.[2] ?? 'partly-sunny-outline',
    precipitation_chance: data.daily?.precipitation_probability_max?.[0] ?? 0,
  };
}
