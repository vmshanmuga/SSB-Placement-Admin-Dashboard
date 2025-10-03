// Authentication Types
export interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
  accessLevel?: 'student' | 'admin' | 'placement_team';
}

export interface AccessInfo {
  Email: string;
  Name: string;
  Role: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}