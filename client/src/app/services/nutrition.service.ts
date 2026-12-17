import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { FoodItem } from '../models/food-item.model';
import { API_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class NutritionService {
  private readonly http = inject(HttpClient);

  search(query: string) {
    // Search is routed through our backend, which then talks to the USDA API.
    return this.http.get<FoodItem[]>(`${API_URL}/nutrition/search?q=${encodeURIComponent(query)}`, {
      withCredentials: true
    });
  }
}
