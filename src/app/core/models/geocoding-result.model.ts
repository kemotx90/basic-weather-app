/**
 * Interfaccia per il risultato del geocoding Open-Meteo
 */
export interface GeocodingResult {
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
  }