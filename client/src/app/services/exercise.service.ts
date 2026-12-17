import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Exercise, ExerciseImportResponse } from '../models/exercise.model';
import { API_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class ExerciseService {
  private readonly http = inject(HttpClient);

  list(search = '') {
    // Read exercises already stored in our own MongoDB collection.
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.http.get<{ exercises: Exercise[] }>(`${API_URL}/exercises${query}`, {
      withCredentials: true
    });
  }

  import(search: string) {
    // Ask the backend to call ExerciseDB (or fall back to sample exercises if credentials are missing).
    return this.http.get<Exercise[] | ExerciseImportResponse>(
      `${API_URL}/exercises/import?search=${encodeURIComponent(search)}`,
      { withCredentials: true }
    );
  }
}
