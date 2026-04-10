import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () =>
            import('./features/weather/pages/weather-list/weather-list').then(m => m.WeatherList)
    }
];
