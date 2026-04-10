import { inject, Injectable, resource, ResourceRef, Signal } from '@angular/core';
import { WeatherServiceError } from '../models/weather-error';
import { GeocodingResponse } from '../models/geocoding-response.model';
import { WeatherResponse } from '../models/weather-response.model';
import { GeocodingResult } from '../models/geocoding-result.model';
import { WeatherCacheService } from './weather-cache';

@Injectable({
  providedIn: 'root',
})
export class WeatherService {

  readonly #GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
  readonly #WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

  readonly #weatherCacheService: WeatherCacheService = inject(WeatherCacheService);

  /**
  * Crea una `Resource` Angular che risolve il geocoding per una città.
  *
  * Il loader:
  * 1. Legge il nome città dalla `Signal` (valore `trim()`ato nei `params`).
  * 2. Valida l’input con `#validateCityInput` prima di qualsiasi rete.
  * 3. Costruisce l’URL della richiesta Open-Meteo Geocoding (`count=1`, `language=it`).
  * 4. Cerca una risposta già in cache usando **l’URL completo** come chiave in
  *    `WeatherCacheService`; se presente, restituisce subito quel JSON.
  * 5. Altrimenti esegue `fetch` (rispettando `abortSignal`), salva il risultato
  *    in cache come `GeocodingResponse` e lo restituisce.
  *
  * @param {Signal<string>} city - Signal con il nome della città da cercare.
  * Il valore effettivo usato dal loader è `city()?.trim()`.
  *
  * @returns {ResourceRef<GeocodingResponse | undefined>} Riferimento alla
  * resource Angular: quando risolta espone `GeocodingResponse`; negli stati
  * iniziali o non ancora caricati può essere `undefined` a seconda del ciclo di
  * vita della resource.
  *
  * @throws {WeatherServiceError}
  * - Input città non valido (messaggi definiti in `#validateCityInput`).
  * - Risposta HTTP non OK dalla API di geocoding.
  *
  * @example
  * // In un componente: city aggiornabile e resource che si ricarica da sola
  * readonly city = signal('Roma');
  * readonly geocodingResource = this.weatherService.getGeocodingResource(this.city);
  *
  * this.city.set('Milano'); // nuova richiesta (o hit cache se stessa URL già salvata)
  *
  * const first = this.geocodingResource.value()?.results?.[0];
  * const lat = first?.latitude;
  * const lon = first?.longitude;
  */
  getGeocodingResource(city: Signal<string>): ResourceRef<GeocodingResponse | undefined> {
    return resource({
      params: () => ({ city: city()?.trim().toUpperCase() }),
      loader: async ({ params, abortSignal }): Promise<GeocodingResponse> => {
        this.#validateCityInput(params.city);
        const url: string = `${this.#GEOCODING_API}?name=${encodeURIComponent(params.city)}&count=1&language=it&format=json`;

        const cachedElement = this.#weatherCacheService.getFromMap(url);
        if (cachedElement) return cachedElement as GeocodingResponse;

        const response = await fetch(url, { signal: abortSignal });

        if (!response.ok) throw new WeatherServiceError(`HTTP ${response.status}`);

        const jsonResponse = await response.json();
        this.#weatherCacheService.putOnMap(url, 'GeocodingResponse', jsonResponse);

        return jsonResponse;
      },
    });
  }

  /**
  * Crea una `Resource` Angular che recupera il meteo corrente da Open-Meteo Forecast.
  *
  * Il loader:
  * 1. Legge `latitude` e `longitude` dal `GeocodingResult` fornito dalla `Signal`.
  * 2. Se una delle coordinate non è un numero finito (`NaN`), restituisce `undefined`
  *    senza chiamare la rete.
  * 3. Costruisce l’URL della richiesta (`#WEATHER_API` + coordinate + `current_weather=true`).
  * 4. Interroga `WeatherCacheService` con **l’URL completo** come chiave; in caso di hit
  *    valido (e non scaduto secondo il TTL del servizio cache), restituisce il JSON
  *    come `WeatherResponse`.
  * 5. Altrimenti esegue `fetch` (con `abortSignal`), in caso di errore HTTP lancia
  *    `WeatherServiceError`, altrimenti salva la risposta in cache e la restituisce.
  *
  * @param {Signal<GeocodingResult>} geocodingResult - Signal che espone il punto
  * geografico (almeno `latitude` e `longitude`) usato per comporre la query.
  *
  * @returns {ResourceRef<WeatherResponse | undefined>} Riferimento alla resource:
  * `WeatherResponse` quando i dati sono disponibili; `undefined` quando le coordinate
  * non sono utilizzabili o, a seconda dello stato della resource, prima del primo
  * caricamento completato.
  *
  * @throws {WeatherServiceError} Se la risposta HTTP del forecast non è OK.
  *
  * @example
  * // Flusso tipico dopo il geocoding
  * readonly geocodingResult = computed(
  *   () => this.geocodingResource.value()?.results?.[0] ?? ({} as GeocodingResult)
  * );
  * readonly weatherResource = this.weatherService.getWeatherResource(this.geocodingResult);
  *
  * // Uso del valore (es. temperatura corrente)
  * // this.weatherResource.value()?.current_weather?.temperature
  */
  getWeatherResource(geocodingResult: Signal<GeocodingResult>): ResourceRef<WeatherResponse | undefined> {
    return resource({
      params: () => ({ geocodingResult: geocodingResult() }),
      loader: async ({ params, abortSignal }): Promise<WeatherResponse | undefined> => {

        if (isNaN(params.geocodingResult.latitude) || isNaN(params.geocodingResult.longitude)) return undefined;

        const url: string = `${this.#WEATHER_API}?latitude=${params.geocodingResult.latitude}&longitude=${params.geocodingResult.longitude}&current_weather=true`;

        const cachedElement = this.#weatherCacheService.getFromMap(url);
        if (cachedElement) return cachedElement as WeatherResponse;

        const response = await fetch(url, { signal: abortSignal });

        if (!response.ok) throw new WeatherServiceError(`HTTP ${response.status}`);

        const jsonResponse = await response.json();
        this.#weatherCacheService.putOnMap(url, 'WeatherResponse', jsonResponse);

        return jsonResponse;
      },
    });
  }

  /**
  * Valida il nome città prima di chiamare l’API di geocoding.
  *
  * Controlla presenza e tipo, lunghezza dopo `trim()` (2–100 caratteri) e un
  * insieme consentito di caratteri (lettere, spazi, apostrofi e trattini).
  *
  * @param {string} city - Stringa da validare (non deve essere vuota, deve essere
  * di tipo `string` e, dopo il trim, rispettare lunghezza e pattern previsti).
  *
  * @returns {void} Non restituisce valore in caso di successo.
  *
  * @throws {WeatherServiceError}
  * - se `city` è assente o non è una stringa (`'Il nome della città è obbligatorio'`);
  * - se la lunghezza dopo trim non è tra 2 e 100 (`'Il nome della città non è valido'`);
  * - se contiene caratteri non ammessi dal pattern (`'Il nome della città contiene caratteri non validi'`).
  *
  * @example
  * // Uso interno tipico (prima di una fetch)
  * this.#validateCityInput(params.city); // ok per "Roma", "San Donà", "L'Aquila"
  *
  * @example
  * // Esempi che lanciano WeatherServiceError
  * this.#validateCityInput('');           // obbligatorio / non valido
  * this.#validateCityInput('X');           // troppo corto dopo validazione lunghezza
  * this.#validateCityInput('Roma123');      // caratteri non validi
  */
  #validateCityInput(city: string): void {
    if (!city || typeof city !== 'string') {
      throw new WeatherServiceError('Il nome della città è obbligatorio');
    }

    const trimmed = city.trim();

    if (trimmed.length < 2 || trimmed.length > 100) {
      throw new WeatherServiceError('Il nome della città non è valido');
    }

    // Sanitizzazione base (evita injection-like patterns)
    if (!/^[a-zA-ZÀ-ÿ\s'-]+$/.test(trimmed)) {
      throw new WeatherServiceError('Il nome della città contiene caratteri non validi');
    }
  }

}
