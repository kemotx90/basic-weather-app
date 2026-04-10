/**
 * Errore custom per migliorare la gestione dei casi applicativi
 */
export class WeatherServiceError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'WeatherServiceError';
    }
}