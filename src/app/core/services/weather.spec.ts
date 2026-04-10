import { TestBed } from '@angular/core/testing';

import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { WeatherService } from './weather';
import { WeatherServiceError } from '../models/weather-error';
import { GeocodingResult } from '../models/geocoding-result.model';

describe('Weather', () => {
  let service: WeatherService;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  const flushResource = async () => {
    TestBed.tick();
    await Promise.resolve();
    TestBed.tick();
    await Promise.resolve();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(WeatherService);
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('getGeocodingResource: formatta correttamente la richiesta API', async () => {
    fetchSpy.mockResolvedValue({
      json: async () => ({
        results: [{ name: 'Roma', latitude: 41.9, longitude: 12.5 }],
      }),
    } as Response);
    const city = signal('Roma');
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, options] = fetchSpy.mock.calls.at(-1) as [string, RequestInit];
    expect(url).toContain('https://geocoding-api.open-meteo.com/v1/search');
    expect(url).toContain('name=Roma');
    expect(url).toContain('count=1');
    expect(url).toContain('language=it');
    expect(url).toContain('format=json');
    expect(options?.signal).toBeDefined();
  });

  it('getGeocodingResource: codifica i caratteri speciali', async () => {
    fetchSpy.mockResolvedValue({ json: async () => ({ results: [] }) } as Response);
    const cityName = "Reggio nell'Emilia";
    const city = signal(cityName);
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    const [url] = fetchSpy.mock.calls.at(-1) as [string, RequestInit];
    expect(url).toContain(`name=${encodeURIComponent(cityName.trim())}`);
  });

  it('getGeocodingResource: input non valido -> errore e nessuna fetch', async () => {
    const city = signal(' ');
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    expect(resource.error()).toBeInstanceOf(WeatherServiceError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('getWeatherResource: formatta correttamente la richiesta meteo', async () => {
    fetchSpy.mockResolvedValue({
      json: async () => ({
        latitude: 41.9,
        longitude: 12.5,
        timezone: 'Europe/Rome',
        current_weather: {
          temperature: 20,
          windspeed: 8,
          weathercode: 1,
          time: '2026-04-07T12:00',
        },
      }),
    } as Response);
    const geo = signal({ latitude: 41.9, longitude: 12.5 } as any);
    const resource = TestBed.runInInjectionContext(() =>
      service.getWeatherResource(geo)
    );
    resource.reload();
    await flushResource();
    const [url, options] = fetchSpy.mock.calls.at(-1) as [string, RequestInit];
    expect(url).toContain('https://api.open-meteo.com/v1/forecast');
    expect(url).toContain('latitude=41.9');
    expect(url).toContain('longitude=12.5');
    expect(url).toContain('current_weather=true');
    expect(options?.signal).toBeDefined();
  });

  it('getWeatherResource: gestisce errori di rete', async () => {
    fetchSpy.mockRejectedValue(new Error('Network error'));
    const geo = signal({ latitude: 41.9, longitude: 12.5 } as any);
    const resource = TestBed.runInInjectionContext(() =>
      service.getWeatherResource(geo)
    );
    resource.reload();
    await flushResource();
    expect(resource.error()).toBeTruthy();
  });

  /*CASI LIMITE*/
  it('getGeocodingResource: input troppo corto (<2) -> errore e nessuna fetch', async () => {
    const city = signal('A');
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    expect(resource.error()).toBeInstanceOf(WeatherServiceError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('getGeocodingResource: input troppo lungo (>100) -> errore e nessuna fetch', async () => {
    const city = signal('a'.repeat(101));
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    expect(resource.error()).toBeInstanceOf(WeatherServiceError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('getGeocodingResource: caratteri non validi -> errore e nessuna fetch', async () => {
    const city = signal('Roma123');
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    expect(resource.error()).toBeInstanceOf(WeatherServiceError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('getGeocodingResource: trimma gli spazi e usa il nome corretto in query', async () => {
    fetchSpy.mockResolvedValue({ json: async () => ({ results: [] }) } as Response);
    const city = signal('   Roma   ');
    const resource = TestBed.runInInjectionContext(() =>
      service.getGeocodingResource(city)
    );
    resource.reload();
    await flushResource();
    expect(fetchSpy).toHaveBeenCalled();
    const [url] = fetchSpy.mock.calls.at(-1) as [string, RequestInit];
    expect(url).toContain('name=Roma');
  });

  it('getWeatherResource: usa coordinate negative/casi reali (emisfero ovest/sud)', async () => {
    fetchSpy.mockResolvedValue({
      json: async () => ({
        latitude: -34.6,
        longitude: -58.4,
        timezone: 'America/Argentina/Buenos_Aires',
      }),
    } as Response);
    const geo = signal({ latitude: -34.6, longitude: -58.4 } as GeocodingResult);
    const resource = TestBed.runInInjectionContext(() =>
      service.getWeatherResource(geo)
    );
    resource.reload();
    await flushResource();
    expect(fetchSpy).toHaveBeenCalled();
    const [url] = fetchSpy.mock.calls.at(-1) as [string, RequestInit];
    expect(url).toContain('latitude=-34.6');
    expect(url).toContain('longitude=-58.4');
  });

  it('getWeatherResource: cambia input -> la nuova reload usa le nuove coordinate', async () => {
    fetchSpy.mockResolvedValue({
      json: async () => ({ latitude: 0, longitude: 0, timezone: 'UTC' }),
    } as Response);
    const geo = signal({ latitude: 41.9, longitude: 12.5 } as GeocodingResult);
    const resource = TestBed.runInInjectionContext(() =>
      service.getWeatherResource(geo)
    );
    resource.reload();
    await flushResource();
    geo.set({ latitude: 45.46, longitude: 9.19, name: 'Milano' });
    resource.reload();
    await flushResource();
    const lastCall = fetchSpy.mock.calls.at(-1) as [string, RequestInit];
    expect(lastCall[0]).toContain('latitude=45.46');
    expect(lastCall[0]).toContain('longitude=9.19');
  });

});
