import { Injectable } from "@angular/core";
import { WeatherResponse } from "../models/weather-response.model";
import { CachedEntry } from "../models/cached-entry.model";
import { GeocodingResponse } from "../models/geocoding-response.model";

@Injectable({
    providedIn: 'root',
})
export class WeatherCacheService {
    #cache: Map<string, CachedEntry> = new Map();
    readonly #TTL_MS = 60 * 60 * 1000

    /**
    * Salva in cache un risultato (geocoding o meteo) associato a una chiave testuale.
    *
    * La chiave è `key` normalizzata con `trim()`. In base a `type` viene scritto
    * nell’entry solo il ramo corrispondente (`geocodingResponse` oppure
    * `weatherResponse`) insieme a `cachedAt` (timestamp della scrittura).
    * Ogni chiamata sostituisce l’intera voce per quella chiave.
    *
    * @param {string} key - Identificatore logico (es. nome città); se assente,
    * solo spazi o stringa vuota dopo trim, non viene scritto nulla.
    * @param {'GeocodingResponse' | 'WeatherResponse'} type - Discriminante che
    * indica quale campo dell’entry `CachedEntry` popolare.
    * @param {WeatherResponse | GeocodingResponse | undefined} response - Payload
    * da memorizzare; se `undefined` o valore falsy, la funzione termina senza
    * modificare la cache.
    *
    * @returns {void} Nessun valore di ritorno; effetto collaterale: `Map#set` su
    * `#cache` oppure uscita anticipata se gli input non sono validi.
    *
    * @example
    * // Cache geocoding dopo una chiamata API riuscita
    * this.putOnMap('  Roma  ', 'GeocodingResponse', geoJson);
    *
    * @example
    * // Cache meteo per la stessa chiave (sovrascrive l’intera entry)
    * this.putOnMap('Roma', 'WeatherResponse', weatherJson);
    *
    * @example
    * // Nessuna scrittura
    * this.putOnMap('', 'WeatherResponse', data);
    * this.putOnMap('Milano', 'WeatherResponse', undefined);
    */
    putOnMap(key: string, type: 'GeocodingResponse' | 'WeatherResponse', response: WeatherResponse | GeocodingResponse | undefined): void {
        if (!key || key.trim().length === 0 || !response) return;

        const selectedCity = key.trim();
        if (type === 'GeocodingResponse') this.#cache.set(selectedCity, { geocodingResponse: response as GeocodingResponse, cachedAt: Date.now() });
        else if (type === 'WeatherResponse') this.#cache.set(selectedCity, { weatherResponse: response as WeatherResponse, cachedAt: Date.now() });
        else return;
    }

    /**
    * Recupera dalla cache un payload salvato con `putOnMap`, rispettando il TTL.
    *
    * La chiave è `key` normalizzata con `trim()`. Se la voce è assente o più vecchia
    * di `#TTL_MS`, viene restituito `undefined` e, in caso di scadenza, la chiave
    * viene rimossa dalla mappa.
    *
    * Quando l’entry è valida, la funzione restituisce prima `weatherResponse` se
    * presente, altrimenti `geocodingResponse`; se nessuno dei due è valorizzato,
    * restituisce `undefined`.
    *
    * @param {string} key - Chiave di lookup (es. nome città). Stringhe vuote o
    * composte solo da spazi producono `undefined` senza interrogare la cache.
    *
    * @returns {WeatherResponse | GeocodingResponse | undefined}
    * - il meteo in cache, se presente nell’entry e non scaduta;
    * - altrimenti il geocoding in cache, se presente e non scaduto;
    * - `undefined` se non c’è hit, l’input non è valido, la voce è scaduta o
    *   l’entry non contiene né `weatherResponse` né `geocodingResponse`.
    *
    * @example
    * this.putOnMap('Roma', 'WeatherResponse', weatherJson);
    * const meteo = this.getFromMap('  Roma  '); // stessa chiave: "Roma"
    *
    * @example
    * this.putOnMap('Milano', 'GeocodingResponse', geoJson);
    * const geo = this.getFromMap('Milano');
    *
    * @example
    * // Nessun risultato
    * this.getFromMap('');        // undefined
    * this.getFromMap('Torino');  // undefined se mai in cache o TTL scaduto
    */
    getFromMap(key: string): WeatherResponse | GeocodingResponse | undefined {
        if (!key || key.trim().length === 0) return undefined;

        const selectedCity = key.trim();
        if (!this.#cache.has(selectedCity)) return undefined;

        const entry = this.#cache.get(selectedCity)!;
        if (Date.now() - entry.cachedAt > this.#TTL_MS) {
            this.#cache.delete(selectedCity);
            return undefined;
        }

        if (this.#cache.get(selectedCity)?.weatherResponse) return this.#cache.get(selectedCity)?.weatherResponse;
        else if (this.#cache.get(selectedCity)?.geocodingResponse) return this.#cache.get(selectedCity)?.geocodingResponse;
        else return undefined;
    }
}