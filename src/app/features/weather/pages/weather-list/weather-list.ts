import { Component, computed, signal, WritableSignal } from '@angular/core';
import { Weather } from "../weather/weather";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-weather-list',
  imports: [Weather, MatButtonModule, MatCardModule],
  templateUrl: './weather-list.html',
  styleUrl: './weather-list.css',
})
export class WeatherList {
  #cityNumber: WritableSignal<number> = signal(1);
  protected cityNumber = computed(() => new Array(this.#cityNumber()));

  addCity() {
    this.#cityNumber.update(val => val + 1);
  }

  removeCity() {
    this.#cityNumber.update(val => {
      if (val === 0) return val;
      return val - 1;
    });
  }
}
