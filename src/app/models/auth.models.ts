export interface AuthConfig {
  localEnabled: boolean;
  pocketIdEnabled: boolean;
}

export interface AuthUser {
  username: string;
  authMethod: 'local' | 'pocket-id' | string;
  roles: string[];
}

export interface AuthTokenResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
