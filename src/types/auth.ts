export type UserRole = 'DOCTOR' | 'STAFF' | 'ADMIN';

export type AccessType = 'PUBLIC' | UserRole;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  isActive: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: AuthUser;
}
