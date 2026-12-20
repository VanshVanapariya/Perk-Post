import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY } from '../api/axios';
import {
  convertInrRequest,
  convertPointsRequest,
  convertSlabRequest,
  fetchMeRequest,
  followUserRequest,
  loginRequest,
  removeAvatarRequest,
  signupRequest,
  unfollowUserRequest,
  uploadAvatarRequest,
} from '../api/authApi';

// Preserve the same context identity across Vite HMR updates
const AuthContext =
  import.meta.hot?.data?.AuthContext || createContext(null);

if (import.meta.hot) {
  import.meta.hot.data.AuthContext = AuthContext;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [isLoading, setIsLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Rehydrate current user session on app boot
  useEffect(() => {
    let active = true;

    async function verifySession() {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!savedToken) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const data = await fetchMeRequest();
        if (active) {
          setUser(data.user);
        }
      } catch (_error) {
        if (active) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await loginRequest(credentials);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const signup = useCallback(
    async (payload) => {
      const data = await signupRequest(payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const syncPoints = useCallback((nextPoints) => {
    if (typeof nextPoints !== 'number') return;
    setUser((prev) => (prev ? { ...prev, points: nextPoints } : prev));
  }, []);

  const uploadAvatar = useCallback(async (imageFile) => {
    const data = await uploadAvatarRequest(imageFile);
    setUser(data.user);
    return data.user;
  }, []);

  const removeAvatar = useCallback(async () => {
    const data = await removeAvatarRequest();
    setUser(data.user);
    return data.user;
  }, []);

  const convertPoints = useCallback(async (points) => {
    const data = await convertPointsRequest(points);
    setUser(data.user);
    return data;
  }, []);

  const convertSlab = useCallback(async (slabPoints) => {
    const data = await convertSlabRequest(slabPoints);
    setUser(data.user);
    return data;
  }, []);

  const convertInr = useCallback(async (amount) => {
    const data = await convertInrRequest(amount);
    setUser(data.user);
    return data;
  }, []);

  const followUser = useCallback(async (targetUserId) => {
    const data = await followUserRequest(targetUserId);
    setUser(data.user);
    return data;
  }, []);

  const unfollowUser = useCallback(async (targetUserId) => {
    const data = await unfollowUserRequest(targetUserId);
    setUser(data.user);
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        signup,
        logout,
        syncPoints,
        uploadAvatar,
        removeAvatar,
        convertPoints,
        convertSlab,
        convertInr,
        followUser,
        unfollowUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
