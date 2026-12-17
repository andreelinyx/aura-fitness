import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { User } from '../models/user.model';
import { API_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  me() {
    return this.http.get<User>(`${API_URL}/auth/me`, { withCredentials: true });
  }

  login(payload: { username: string; password: string }) {
    return this.http.post(`${API_URL}/auth/login`, payload, { withCredentials: true });
  }

  register(payload: { username: string; email: string; password: string; fullName: string }) {
    return this.http.post(`${API_URL}/auth/register`, payload, { withCredentials: true });
  }

  logout() {
    return this.http.post(`${API_URL}/auth/logout`, {}, { withCredentials: true });
  }

  changePassword(payload: { oldPassword: string; newPassword: string }) {
    return this.http.post(`${API_URL}/auth/change-password`, payload, { withCredentials: true });
  }
}
