import { useChatStore } from '../stores/useChatStore';

const API_BASE_URL = 'http://localhost:3001';

/**
 * API utility for making authenticated requests
 * Automatically includes user ID in headers
 */
export const api = {
  async fetch(endpoint: string, options: RequestInit = {}, hasBody: boolean = true): Promise<Response> {
    const currentUser = useChatStore.getState().currentUser;
    
    const headers: Record<string, string> = {};
    
    // Only set Content-Type if there's a body
    if (hasBody && options.body) {
      headers['Content-Type'] = 'application/json';
    }
    
    if (currentUser?.id) {
      headers['x-user-id'] = currentUser.id;
    }
    
    // Merge with any provided headers
    Object.assign(headers, options.headers || {});
    
    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  },

  async get(endpoint: string): Promise<any> {
    const response = await this.fetch(endpoint, {}, false);
    return response.json();
  },

  async post(endpoint: string, body: any): Promise<any> {
    const response = await this.fetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    }, true);
    return response.json();
  },

  async put(endpoint: string, body?: any): Promise<any> {
    const hasBody = body !== undefined;
    const response = await this.fetch(endpoint, {
      method: 'PUT',
      body: hasBody ? JSON.stringify(body) : undefined,
    }, hasBody);
    return response.json();
  },
};

export default api;
