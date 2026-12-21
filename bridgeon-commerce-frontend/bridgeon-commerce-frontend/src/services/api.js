import axios from "axios";

const TOKEN_KEY = "bridgeon_token";
export const UNAUTHORIZED_EVENT = "auth:unauthorized";

/** Token lives in localStorage when "Remember me" is checked, otherwise sessionStorage. */
export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY),
  set: (token, remember = false) => {
    tokenStorage.clear();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  },
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalise every failure into { message, status, fieldErrors } on `error.normalized`.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;

    error.normalized = {
      status,
      message: !error.response
        ? "Can't reach the server. Check your connection and try again."
        : data?.message || data?.error || "Something went wrong. Please try again.",
      // Backend sends errors as [{ field, message }]; the forms want { field: message }.
      fieldErrors: Array.isArray(data?.errors)
        ? Object.fromEntries(data.errors.filter((e) => e.field).map((e) => [e.field, e.message]))
        : null,
    };

    const isAuthCall = /\/(auth|admin)\/(login|register|forgot-password)/.test(error.config?.url || "");
    if (status === 401 && !isAuthCall) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error) => error?.normalized?.message || error?.message || "Something went wrong.";

export default api;
