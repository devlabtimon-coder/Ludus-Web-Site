import { api, syncStoredUser, USER_UPDATED_EVENT } from './api';
import { User } from '../types/api';

interface LoginCredentials {
  email: string;
  senha: string;
}

interface LoginResponse {
  token: string;
  user: User;
  // E-mail ainda não confirmado: a API recusa o acesso até confirmar o código.
  needsEmailVerification?: boolean;
}

// O painel é só para administradores: sessão de outro papel nunca fica salva.
export const isAdminUser = (user: Pick<User, 'role'> | null | undefined) => user?.role === 'ADMIN';

export const authService = {
  // Não grava nada: quem chama confere o papel e só então salva a sessão.
  login: async (credentials: LoginCredentials) => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  // Código de 6 dígitos para confirmar o e-mail (conta antiga confirmada só pelo telefone).
  sendEmailCode: async (email: string) => {
    await api.post('/auth/resend-email-code', { email });
  },

  confirmEmail: async (email: string, code: string) => {
    const response = await api.post<LoginResponse>('/auth/verify-email', { email, code });
    return response.data;
  },

  loginWithGoogle: async (token: string) => {
    const response = await api.post<LoginResponse>('/auth/google', { token });
    
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },

  getStoredUser: (): User | null => {
    const user = localStorage.getItem('user');
    if (!user) return null;
    try {
      return JSON.parse(user);
    } catch {
      return null;
    }
  },

  saveSession: (token: string, user: User) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },

  // Atualiza papel e áreas a partir da API (mudam sem novo login).
  refreshStoredUser: () => syncStoredUser() as Promise<User>,

  onUserUpdated: (callback: () => void) => {
    window.addEventListener(USER_UPDATED_EVENT, callback);
    return () => window.removeEventListener(USER_UPDATED_EVENT, callback);
  },

  // Sessão válida para o painel: token salvo e usuário salvo com papel ADMIN.
  hasAdminSession: () => {
    if (!localStorage.getItem('token')) return false;
    return isAdminUser(authService.getStoredUser());
  },
};