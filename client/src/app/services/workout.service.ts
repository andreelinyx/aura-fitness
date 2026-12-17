import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Workout } from '../models/workout.model';
import { API_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class WorkoutService {
  private readonly http = inject(HttpClient);

  list(options: { limit?: number; sort?: string; visibility?: string }) {
    const params = new URLSearchParams();
    if (options.limit) params.set('limit', String(options.limit));
    if (options.sort) params.set('sort', options.sort);
    if (options.visibility) params.set('visibility', options.visibility);

    return this.http.get<{ workouts: Workout[] }>(`${API_URL}/workouts?${params.toString()}`, {
      withCredentials: true
    });
  }

  create(payload: Workout) {
    return this.http.post<Workout>(`${API_URL}/workouts`, payload, { withCredentials: true });
  }

  remove(id: string) {
    return this.http.delete(`${API_URL}/workouts/${id}`, { withCredentials: true });
  }
}
