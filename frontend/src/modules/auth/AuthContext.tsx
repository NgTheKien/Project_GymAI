import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AUTH_TOKEN_KEY } from "../../shared/api/httpClient";
import {
  authApi,
  type LoginRequest,
  type RegisterRequest,
  type UserProfile,
} from "./authApi";

export interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  loading: boolean;
  login: (payload: LoginRequest) => Promise<UserProfile>;
  register: (payload: RegisterRequest) => Promise<UserProfile>;
  logout: () => void;
  refreshMe: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(AUTH_TOKEN_KEY)
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(() =>
    Boolean(localStorage.getItem(AUTH_TOKEN_KEY))
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async (): Promise<UserProfile | null> => {
    const activeToken = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await authApi.getMe();
      setUser(res.data);
      return res.data;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token && !user) {
      void refreshMe();
    } else if (!token) {
      setLoading(false);
    }
  }, [token, user, refreshMe]);

  const login = useCallback(async (payload: LoginRequest): Promise<UserProfile> => {
    const res = await authApi.login(payload);
    const jwt = res.data?.accessToken ?? res.data?.token;
    if (!jwt || !res.data?.user) {
      throw new Error("Không nhận được thông tin phiên đăng nhập.");
    }
    localStorage.setItem(AUTH_TOKEN_KEY, jwt);
    setToken(jwt);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (payload: RegisterRequest): Promise<UserProfile> => {
      const res = await authApi.register(payload);
      const jwt = res.data?.accessToken ?? res.data?.token;
      if (!jwt || !res.data?.user) {
        throw new Error("Không nhận được thông tin tài khoản sau khi đăng ký.");
      }
      localStorage.setItem(AUTH_TOKEN_KEY, jwt);
      setToken(jwt);
      setUser(res.data.user);
      return res.data.user;
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({ token, user, loading, login, register, logout, refreshMe }),
    [token, user, loading, login, register, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider.");
  }
  return ctx;
}
