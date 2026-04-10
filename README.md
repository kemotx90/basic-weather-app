# Weather App (Angular)

Applicazione web Angular per cercare una citta, geocodificarla tramite API Open-Meteo e mostrare i dati meteo correnti associati alle coordinate trovate.

## Panoramica del progetto

Questa applicazione consente all'utente di:

- inserire il nome di una citta (es. `Roma`, `Milano`)
- ottenere latitudine/longitudine tramite servizio di geocoding
- recuperare e visualizzare il meteo corrente della localita

La pagina principale e caricata tramite routing lazy (`loadComponent`) e usa il paradigma moderno Angular basato su **Standalone Components**, **Signals** e **Resources**.

---

## Architettura e tecnologie utilizzate

### Stack principale

- **Angular 21** (Standalone API)
- **TypeScript 5.9**
- **RxJS 7**
- **Angular Router** per navigazione
- **Angular Forms** (`ngModel`) per gestione input
- **Fetch API** nativa per chiamate HTTP (con `AbortSignal`)
- **Vitest + Angular Testing utilities** per unit test
- **Tailwind/PostCSS** presenti in dipendenze dev (tooling CSS)

### Architettura applicativa

Struttura organizzata per responsabilita:

- `src/app/core/`
  - `services/`: logica applicativa e integrazione API (`WeatherService`)
  - `models/`: tipi e interfacce (`GeocodingResult`, `WeatherResponse`, ecc.)
- `src/app/features/weather/pages/weather/`
  - pagina feature principale (`Weather`) con logica UI
- `src/app/shared/components/`
  - componenti riusabili (`search-bar`, `weather-card`) in evoluzione
- `src/app/app.routes.ts`
  - routing root con lazy loading del componente Weather
- `src/app/app.config.ts`
  - provider globali (`provideRouter`, `provideHttpClient`, error listeners)

### Flusso tecnico (end-to-end)

1. L'utente modifica il signal `city`.
2. `WeatherService.getWeatherResource(city)` valida input e invoca geocoding.
3. Dal risultato (`results[0]`) vengono estratte coordinate.
4. `WeatherService.fetchWeather(geocodingResult)` invoca API meteo.
5. La UI rende il valore corrente del resource (al momento in formato JSON).

---

## Istruzioni di installazione

### Prerequisiti

- Node.js installato
- npm disponibile (progetto configurato con `npm`)

### Setup locale

```bash
# 1) Clona il repository
git clone <URL_REPOSITORY>
cd weather-app

# 2) Installa le dipendenze
npm install
```

## Guida all'utilizzo

#### Avvio in sviluppo

```bash
npm run start
# oppure
ng serve
```

Apri il browser su: `http://localhost:4200/`

### Come usare l'app

1. Inserisci una citta nel campo input (default: Roma)
2. Premi il pulsante CERCA
3. L'app esegue:
  * geocoding citta -> coordinate
  * forecast meteo corrente per coordinate
4. Visualizza la risposta meteo in pagina (attualmente JSON raw)

### Build produzione

```bash
npm run build
```

Output build in dist/.

### Test unitari

```bash
npm run test
# oppure
ng test
```

## Funzionalita implementate

* Ricerca meteo per citta
* Geocoding con API Open-Meteo
* Recupero meteo corrente per coordinate
* Validazione input citta lato servizio
* Sanitizzazione input (caratteri consentiti)
* Gestione asincrona con Angular resource()
* Routing lazy della pagina principale
* Suite test unitari su servizio e componenti base

## Gestione degli errori

L'app implementa una gestione errori applicativa nel servizio meteo:

* eccezione custom: WeatherServiceError
* validazioni input:
  * valore obbligatorio
  * lunghezza minima/massima (2-100)
  * whitelist caratteri (lettere, spazi, apostrofo, trattino)
* in caso di input invalido:
  * nessuna chiamata API
  * errore disponibile sul resource.error()
* errori rete/API:
  * propagati nel resource (error()) e verificati nei test

## Informazioni API (Open-Meteo)

### 1) Geocoding API

Endpoint:

`https://geocoding-api.open-meteo.com/v1/search`

Parametri usati:
```properties
* name=<city>
* count=1
* language=it
* format=json
```

Esempio request:
`GET https://geocoding-api.open-meteo.com/v1/search?name=Roma&count=1&language=it&format=json`

### 2) Forecast API (meteo corrente)

Endpoint:

`https://api.open-meteo.com/v1/forecast`

Parametri usati:
```properties
* latitude=<lat>
* longitude=<lon>
* current_weather=true
```

Esempio request:
`GET https://geocoding-api.open-meteo.com/v1/search?name=Roma&count=1&language=it&format=json`

### Output di esempio

```json
{
  "results": [
    {
      "name": "Roma",
      "latitude": 41.9,
      "longitude": 12.5,
      "country": "Italy"
    }
  ]
}
```

### Esempio risposta meteo corrente (semplificata)

```json
{
  "latitude": 41.9,
  "longitude": 12.5,
  "timezone": "Europe/Rome",
  "current_weather": {
    "temperature": 20,
    "windspeed": 8,
    "weathercode": 1,
    "time": "2026-04-07T12:00"
  }
}
```

## Testing e qualita

I test coprono in particolare:

* costruzione corretta URL geocoding/meteo
* encoding caratteri speciali in query string
* validazioni input (vuoto, troppo corto, troppo lungo, caratteri non validi)
* gestione errori rete
* aggiornamento coordinate e richieste successive