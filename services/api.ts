import { fetchWithAuth } from '@/utils/fetchWithAuth';

class ApiService {
  //private baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
  private baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000/api/v1';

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
    
    const response = await fetchWithAuth(`${this.baseURL}${url}`, {
      method: 'GET',
    });
    
    return this.handleResponse<T>(response);
  }

  async post<T>(url: string, data: any): Promise<T> {
    console.log('Making API POST request to:', `${this.baseURL}${url}`);
    
    const response = await fetchWithAuth(`${this.baseURL}${url}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    return this.handleResponse<T>(response);
  }

  async put<T>(url: string, data: any): Promise<T> {
    console.log('Making API PUT request to:', `${this.baseURL}${url}`);
    
    const response = await fetchWithAuth(`${this.baseURL}${url}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    
    return this.handleResponse<T>(response);
  }

  async delete<T>(url: string): Promise<T> {
    console.log('Making API DELETE request to:', `${this.baseURL}${url}`);
    
    const response = await fetchWithAuth(`${this.baseURL}${url}`, {
      method: 'DELETE',
    });
    
    return this.handleResponse<T>(response);
  }
}

export const apiService = new ApiService();