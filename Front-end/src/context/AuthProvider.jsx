import { useState, useEffect } from "react";
import AuthContext from "./AuthContext";
import api, { SESSION_EXPIRED_EVENT } from "../axiosInstance";

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const setAuthData = ({ isAuthenticated, user, role }) => {
    setIsAuthenticated(isAuthenticated);
    setUser(user);
    setRole(role);

    if (isAuthenticated && user) {
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("role", role);
      localStorage.setItem("auth_session", "true");
    }
  };

  const clearAuthSession = () => {
    setIsAuthenticated(false);
    setUser(null);
    setRole(null);
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    localStorage.removeItem("auth_session");
    localStorage.removeItem("auth_timestamp");
    localStorage.removeItem("auth_token");
  };

  const login = async (email, password, remember = false) => {
    const res = await api.post("/login", { email, password, remember });

    const responseData = res.data?.data || {};
    if (res.data?.status === "requires_2fa" || responseData?.requires_2fa) {
      return {
        requires2fa: true,
        challenge: responseData,
      };
    }

    const userData = responseData.user;
    const roles = responseData.roles;
    const token = responseData.token;

    localStorage.setItem("auth_token", token);
    const userRole = roles?.[0]?.toLowerCase() ?? null;

    setAuthData({
      isAuthenticated: true,
      user: userData,
      role: userRole,
    });

    return { requires2fa: false, user: userData, role: userRole };
  };

  const verifyTwoFactorLogin = async (challengeToken, code) => {
    const res = await api.post("/login/verify-2fa", {
      challenge_token: challengeToken,
      code,
    });

    const responseData = res.data?.data || {};
    const userData = responseData.user;
    const roles = responseData.roles;
    const token = responseData.token;

    localStorage.setItem("auth_token", token);
    const userRole = roles?.[0]?.toLowerCase() ?? null;

    setAuthData({
      isAuthenticated: true,
      user: userData,
      role: userRole,
    });

    return {
      user: userData,
      role: userRole,
      usedRecoveryCode: Boolean(responseData.used_recovery_code),
    };
  };

  const logout = async () => {
    try {
      await api.post("/logout");
    } catch {
      // Tetap clear session meskipun request logout gagal
    }
    localStorage.removeItem("auth_token");
    clearAuthSession();
  };

  const updateUser = (updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  };

  const refreshUser = async () => {
    const res = await api.get("/user");
    const userData = res.data.data;
    const userRole = userData.roles?.[0]?.name?.toLowerCase() ?? role;
    setAuthData({
      isAuthenticated: true,
      user: userData,
      role: userRole,
    });
    return userData;
  };

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("auth_token");
      if (!token) {
        clearAuthSession();
        setLoading(false);
        return;
      }

      const authSession = localStorage.getItem("auth_session");
      const savedUser = localStorage.getItem("user");
      const savedRole = localStorage.getItem("role");

      if (authSession === "true" && savedUser && savedRole) {
        try {
          const parsedUser = JSON.parse(savedUser);
          setAuthData({
            isAuthenticated: true,
            user: parsedUser,
            role: savedRole,
          });
          // Sesi tersimpan langsung ditampilkan; /user di bawah memverifikasi di latar belakang
          setLoading(false);
        } catch {
          // ignore json parse error
        }
      }

      try {
        const res = await api.get("/user");
        // ✅ FIX: Backend mengembalikan { status, data: { user (dengan relasi roles) } }
        const userData = res.data.data;
        const roles = userData.roles;   // relasi roles sudah di-load (->load('roles'))
        const userRole = roles?.[0]?.name?.toLowerCase() ?? null;

        setAuthData({
          isAuthenticated: true,
          user: userData,
          role: userRole,
        });
      } catch (err) {
        // Gangguan jaringan atau server tidak boleh mengeluarkan pengguna yang sesinya masih sah
        const status = err.response?.status;
        if (status === 401 || status === 403) {
          clearAuthSession();
        }
      }

      setLoading(false);
    };

    checkAuth();

    window.addEventListener(SESSION_EXPIRED_EVENT, clearAuthSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, clearAuthSession);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        role,
        loading,
        login,
        verifyTwoFactorLogin,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
