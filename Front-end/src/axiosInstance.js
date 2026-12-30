// File: axiosInstance.js

import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/+$/, "");
export const BACKEND_ORIGIN = API_URL.replace(/\/api$/i, "");

// Dikirim saat token ditolak server supaya AuthProvider mengembalikan pengguna ke halaman masuk
export const SESSION_EXPIRED_EVENT = "maccalos:session-expired";

export const getStorageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const clean = path.replace(/^\/+/, "");
  return clean.startsWith("storage/")
    ? `${BACKEND_ORIGIN}/${clean}`
    : `${BACKEND_ORIGIN}/storage/${clean}`;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

export const getCsrfCookie = async () => {
  try {
    await axios.get(`${BACKEND_ORIGIN}/sanctum/csrf-cookie`, {
      withCredentials: true,
    });
  } catch (error) {
    console.error("Failed to get CSRF cookie:", error);
    throw error;
  }
};

export const sanctumLogout = () => api.post("/logout");

// Request Interceptor
api.interceptors.request.use(
  (config) => {
    const authToken = localStorage.getItem("auth_token");
    if (authToken) {
      config.headers["Authorization"] = `Bearer ${authToken}`;
    }

    const cookies = document.cookie.split("; ");
    const xsrfCookie = cookies.find((row) => row.startsWith("XSRF-TOKEN="));

    if (xsrfCookie) {
      const token = decodeURIComponent(xsrfCookie.split("=")[1]);
      config.headers["X-XSRF-TOKEN"] = token;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
  (response) => {
    if (response.config.url?.includes("login") && response.status === 200) {
      localStorage.setItem("auth_session", "true");
      localStorage.setItem("auth_timestamp", Date.now().toString());
    }
    return response;
  },
  async (error) => {
    const status = error.response?.status;

    if (status === 401 && localStorage.getItem("auth_token")) {
      localStorage.removeItem("auth_session");
      localStorage.removeItem("auth_timestamp");
      localStorage.removeItem("user");
      localStorage.removeItem("role");
      localStorage.removeItem("auth_token");
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    if (["QUOTA_EXCEEDED", "SUBSCRIPTION_INACTIVE"].includes(error.response?.data?.code)) {
      window.dispatchEvent(
        new CustomEvent("maccalos:quota-exceeded", {
          detail: error.response.data,
        })
      );
    }

    if (status === 419 && !error.config?._retriedCsrf) {
      error.config._retriedCsrf = true;
      try {
        await getCsrfCookie();
        return api.request(error.config);
      } catch (retryError) {
        return Promise.reject(retryError);
      }
    }

    return Promise.reject(error);
  }
);

export { api };
export default api;
