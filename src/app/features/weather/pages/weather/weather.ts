import { Component, computed, inject, output, signal } from '@angular/core';
import { WeatherService } from '../../../../core/services/weather';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeocodingResult } from '../../../../core/models/geocoding-result.model';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-weather',
  imports: [FormsModule, MatCardModule, MatListModule, DatePipe, MatButtonModule, MatFormFieldModule, MatInputModule, TitleCasePipe, MatIconModule],
  templateUrl: './weather.html',
  styleUrl: './weather.css',
})
export class Weather {
  remove = output<void>();

  input = signal<string>('Roma');
  #city = signal<string>('Roma');

  weatherService = inject(WeatherService);
  #locationResource = this.weatherService.getGeocodingResource(this.#city);

  #geocodingResult = computed(() => this.#locationResource.value()?.results[0] ?? {} as GeocodingResult);
  weatherResource = this.weatherService.getWeatherResource(this.#geocodingResult);

  /**
  * Avvia il caricamento del meteo aggiornando la città di ricerca.
  *
  * Questa funzione copia il valore corrente di `input` nella signal privata `#city`.
  * L'aggiornamento di `#city` attiva automaticamente il flusso reattivo:
  * geocoding (`getGeocodingResource`) -> meteo (`getWeatherResource`).
  *
  * @returns {void} Non restituisce alcun valore; produce effetti tramite aggiornamento
  * dello stato reattivo del componente.
  *
  * @example
  * // Nel componente
  * input = signal('Roma');
  *
  * loadWeather() {
  *   this.#city.set(this.input());
  * }
  *
  * // Nel template (esempio)
  * // <input [(ngModel)]="input" />
  * // <button (click)="loadWeather()">Cerca meteo</button>
  */
  loadWeather() {
    this.#city.set(this.input());
  }

  removeElement() {
    this.remove.emit();
  }

  get cityRefs() {
    return this.#city.asReadonly();
  }

}
