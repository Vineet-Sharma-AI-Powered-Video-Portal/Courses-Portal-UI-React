export interface User {
  _id: string;
  provider: string;
  provider_id: string;
  email: string;
  name: string;
  first_name: string;
  last_name: string;
  picture: string;
  locale: string;
  is_active: boolean;
  last_login: string;
  created_at: string;
  updated_at: string;
  roles: string[];
  is_admin: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}