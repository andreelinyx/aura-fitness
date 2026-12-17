import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { User } from '../models/user.model';
import { API_URL } from './api.config';

export interface AdminUsersResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  users: User[];
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  listUsers(page = 1, limit = 25, search = '') {
    // Admin tools are protected on the backend, so only admins can use these routes successfully.
    const query = encodeURIComponent(search.trim());
    return this.http.get<AdminUsersResponse>(`${API_URL}/admin/users?page=${page}&limit=${limit}&search=${query}`, { withCredentials: true });
  }

  updateUser(id: string, payload: { role?: 'user' | 'admin'; isEnabled?: boolean; password?: string }) {
    return this.http.patch(`${API_URL}/admin/users/${id}`, payload, { withCredentials: true });
  }

  changeUserPassword(id: string, password: string) {
    return this.updateUser(id, { password });
  }
}
