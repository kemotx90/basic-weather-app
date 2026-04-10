/**
 * Interfaccia risposta meteo Open-Meteo (semplificata)
 */
export interface WeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current_weather?: {
    temperature: number;
    windspeed: number;
    weathercode: number;
    time: string;
    winddirection: number;
  };
  current_weather_units?: {
    temperature: string;
    windspeed: string;
    weathercode: string;
    time: string;
    winddirection: string;
  };
}