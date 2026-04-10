import { GeocodingResult } from "./geocoding-result.model";

export type GeocodingResponse = {
    results: Array<GeocodingResult>;
};