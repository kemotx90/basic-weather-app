import { GeocodingResponse } from "./geocoding-response.model";
import { WeatherResponse } from "./weather-response.model";

export interface CachedEntry {
    geocodingResponse?: GeocodingResponse;
    weatherResponse?: WeatherResponse;
    cachedAt: number;
}