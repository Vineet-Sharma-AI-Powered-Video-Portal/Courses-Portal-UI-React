class ApiService {
  private baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

  private getAuthHeaders(): HeadersInit {
    if (typeof window === 'undefined') {
      return {
        'Content-Type': 'application/json',
      };
    }
    
    const token = localStorage.getItem('token');
    console.log('Auth token from localStorage:', token ? 'Present' : 'Missing');
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    console.log('API Response status:', response.status, response.statusText);
    
    if (!response.ok) {
      const errorText = await response.text();
      //console.error('API error response:', errorText);
      throw new Error(`API error (${response.status}): ${errorText}`);
    }
    
    const data = await response.json();
    //console.log('API success response data:', data);
    return data;
  }

  async get<T>(url: string): Promise<T> {
    console.log('Making API GET request to:', `${this.baseURL}${url}`);
    
    const response = await fetch(`${this.baseURL}${url}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });
    
    return this.handleResponse<T>(response);
  }

  async post<T>(url: string, data: any): Promise<T> {
    console.log('Making API POST request to:', `${this.baseURL}${url}`);
    
    const response = await fetch(`${this.baseURL}${url}`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    
    return this.handleResponse<T>(response);
  }

  async put<T>(url: string, data: any): Promise<T> {
    console.log('Making API PUT request to:', `${this.baseURL}${url}`);
    
    const response = await fetch(`${this.baseURL}${url}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    
    return this.handleResponse<T>(response);
  }

  async delete<T>(url: string): Promise<T> {
    console.log('Making API DELETE request to:', `${this.baseURL}${url}`);
    
    const response = await fetch(`${this.baseURL}${url}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    
    return this.handleResponse<T>(response);
  }
}

export const apiService = new ApiService();