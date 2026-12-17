import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { User } from '../models/user.model';
import { API_URL } from './api.config';

export interface LeaderboardResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  users: User[];
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  updateProfile(payload: {
    fullName: string;
    heightCm: number;
    weightKg: number;
    goalWeightKg: number;
    unitSystem: 'metric' | 'imperial';
    age: number;
    sex: string;
    profileImageUrl: string;
    profileVisibility: string;
  }) {
    return this.http.put<User>(`${API_URL}/users/profile`, payload, { withCredentials: true });
  }

  uploadProfileImage(file: File) {
    const formData = new FormData();
    formData.append('profileImage', file);

    return this.http.post<{ profileImageUrl: string }>(`${API_URL}/users/profile-image`, formData, {
      withCredentials: true
    });
  }

  leaderboard(page = 1, limit = 10) {
    return this.http.get<LeaderboardResponse>(`${API_URL}/users/leaderboard?page=${page}&limit=${limit}`, {
      withCredentials: true
    });
  }
}
