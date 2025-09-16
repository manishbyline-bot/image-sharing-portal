const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiService {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.token = localStorage.getItem('token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>),
    };

    // Don't set Content-Type for FormData - let the browser set it with boundary
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    // Always get the latest token from localStorage in case it was updated
    const currentToken = localStorage.getItem('token');
    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
      this.token = currentToken; // Update the instance token
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        // If we get a 401, the token might be expired
        if (response.status === 401) {
          console.log('Token expired or invalid, clearing stored data');
          this.setToken(null);
          localStorage.removeItem('user');
        }
        
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new ApiError(response.status, errorData.error || 'Request failed');
      }

      return await response.json();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(0, 'Network error');
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }

  // Authentication
  async login(username: string, password: string) {
    const response = await this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    
    this.setToken(response.token);
    return response;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.setToken(null);
    }
  }

  async getProfile() {
    return this.request<{ user: any }>('/auth/profile');
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  // Images
  async getImages(params: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });
    
    return this.request<{
      images: any[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    }>(`/images?${searchParams.toString()}`);
  }

  async getImage(id: string) {
    return this.request<any>(`/images/${id}`);
  }

  async uploadImages(files: File[], metadata: {
    tags: string[];
    categoryId?: string;
    description?: string;
  }) {
    const formData = new FormData();
    
    files.forEach(file => {
      formData.append('images', file);
    });
    
    formData.append('tags', JSON.stringify(metadata.tags));
    if (metadata.categoryId) {
      formData.append('categoryId', metadata.categoryId);
    }
    if (metadata.description) {
      formData.append('description', metadata.description);
    }

    return this.request<{ message: string; images: any[] }>('/images/upload', {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set Content-Type for FormData
    });
  }

  async downloadImage(id: string) {
    const response = await fetch(`${this.baseURL}/images/${id}/download`, {
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
    });

    if (!response.ok) {
      throw new ApiError(response.status, 'Download failed');
    }

    return response.blob();
  }

  async updateImage(id: string, updates: {
    tags?: string[];
    description?: string;
    categoryId?: string;
  }) {
    return this.request(`/images/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteImage(id: string) {
    return this.request(`/images/${id}`, {
      method: 'DELETE',
    });
  }

  async getCategoryStats(id: string) {
    return this.request<any>(`/categories/${id}/stats`);
  }

  // Users (Admin only)
  async getUsers(params: {
    page?: number;
    limit?: number;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });
    
    return this.request<{
      users: any[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    }>(`/users?${searchParams.toString()}`);
  }

  async getUser(id: string) {
    return this.request<any>(`/users/${id}`);
  }

  async createUser(data: {
    username: string;
    email: string;
    password: string;
    role: 'admin' | 'contributor' | 'viewer';
  }) {
    return this.request<{ message: string; user: any }>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateUser(id: string, data: {
    username?: string;
    email?: string;
    role?: 'admin' | 'contributor' | 'viewer';
    isActive?: boolean;
  }) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(id: string) {
    return this.request(`/users/${id}`, {
      method: 'DELETE',
    });
  }

  async resetUserPassword(id: string, newPassword: string) {
    return this.request(`/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  }

  async getUserStats(id: string) {
    return this.request<any>(`/users/${id}/stats`);
  }

  // Audit Logs (Admin only)
  async getAuditLogs(params: {
    page?: number;
    limit?: number;
    action?: string;
    userId?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });
    
    return this.request<{
      logs: any[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    }>(`/audit?${searchParams.toString()}`);
  }

  async getAuditStats(period?: string) {
    const searchParams = new URLSearchParams();
    if (period) {
      searchParams.append('period', period);
    }
    
    return this.request<any>(`/audit/stats?${searchParams.toString()}`);
  }

  async getRecentActivity(limit?: number) {
    const searchParams = new URLSearchParams();
    if (limit) {
      searchParams.append('limit', limit.toString());
    }
    
    return this.request<any[]>(`/audit/recent?${searchParams.toString()}`);
  }

  async exportAuditLogs(format: 'json' | 'csv' = 'json', startDate?: string, endDate?: string) {
    const searchParams = new URLSearchParams();
    searchParams.append('format', format);
    if (startDate) {
      searchParams.append('startDate', startDate);
    }
    if (endDate) {
      searchParams.append('endDate', endDate);
    }
    
    const response = await fetch(`${this.baseURL}/audit/export?${searchParams.toString()}`, {
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
    });

    if (!response.ok) {
      throw new ApiError(response.status, 'Export failed');
    }

    return response.blob();
  }

  // Settings (Admin only)
  async getSettings() {
    return this.request<Record<string, any>>('/settings');
  }

  async getSetting(key: string) {
    return this.request<any>(`/settings/${key}`);
  }

  async updateSettings(settings: Record<string, any>) {
    return this.request('/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    });
  }

  async getSystemInfo() {
    return this.request<any>('/settings/system/info');
  }

  async testStorage() {
    return this.request<any>('/settings/storage/test', {
      method: 'POST',
    });
  }

  async backupDatabase() {
    return this.request<any>('/settings/backup', {
      method: 'POST',
    });
  }

  // Icons
  async getIcons(params: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    style?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });
    
    return this.request<{
      icons: any[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    }>(`/icons?${searchParams.toString()}`);
  }

  async getIcon(id: string) {
    return this.request<any>(`/icons/${id}`);
  }

  async uploadIcons(formData: FormData) {
    return this.request<{
      message: string;
      icons: any[];
      errors?: any[];
    }>('/icons/upload', {
      method: 'POST',
      body: formData,
    });
  }

  async deleteIcon(id: string) {
    return this.request(`/icons/${id}`, {
      method: 'DELETE',
    });
  }

  async updateIcon(id: string, data: any) {
    return this.request(`/icons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Categories (Admin only)
  async getCategories() {
    return this.request<any[]>('/categories');
  }

  async getCategory(id: string) {
    return this.request<any>(`/categories/${id}`);
  }

  async createCategory(data: {
    name: string;
    description?: string;
    parentId?: string;
  }) {
    return this.request<{
      message: string;
      category: any;
    }>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCategory(id: string, data: {
    name?: string;
    description?: string;
    parentId?: string;
  }) {
    return this.request<{
      message: string;
      category: any;
    }>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCategory(id: string) {
    return this.request<{
      message: string;
    }>(`/categories/${id}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiService(API_BASE_URL);
export { ApiError };

