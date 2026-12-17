import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Meal } from '../models/meal.model';
import { API_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class MealService {
  private readonly http = inject(HttpClient);

  list(limit = 50) {
    // Fetch the user's saved meals from MongoDB.
    return this.http.get<{ meals: Meal[] }>(`${API_URL}/meals?limit=${limit}`, {
      withCredentials: true
    });
  }

  create(payload: Meal) {
    return this.http.post<Meal>(`${API_URL}/meals`, payload, { withCredentials: true });
  }

  update(id: string, payload: Meal) {
    return this.http.put<Meal>(`${API_URL}/meals/${id}`, payload, { withCredentials: true });
  }

  remove(id: string) {
    return this.http.delete(`${API_URL}/meals/${id}`, { withCredentials: true });
  }
}
