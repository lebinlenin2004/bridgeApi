import api from "./api";

/**
 * Backend contract (all responses are { success, message, data }):
 *   POST /auth/register        -> data: { token, user, apiKey, apiKeyInfo }  (apiKey is returned once)
 *   POST /auth/login           -> data: { token, user }                      (developer accounts)
 *   POST /admin/login          -> data: { token, user }                      (admin accounts)
 *   GET  /auth/me              -> data: { user }                             (accepts either token type)
 *   POST /auth/logout          -> invalidates all tokens for the account
 *   POST /auth/forgot-password -> data: null
 * `user.role` is "admin" or "user".
 */
const unwrap = (response) => response.data.data;

export const authService = {
  register: (payload) => api.post("/auth/register", payload).then(unwrap),

  // One login form serves both account types: try developer login, then fall back to admin login.
  login: async ({ email, password }) => {
    try {
      return unwrap(await api.post("/auth/login", { email, password }));
    } catch (error) {
      if (error.normalized?.status === 401) {
        try {
          return unwrap(await api.post("/admin/login", { email, password }));
        } catch {
          /* report the original error below */
        }
      }
      throw error;
    }
  },

  me: () => api.get("/auth/me").then(unwrap),
  // Token passed explicitly: the caller clears local storage right after, before Axios runs its interceptors.
  logout: (token) => api.post("/auth/logout", null, { headers: { Authorization: `Bearer ${token}` } }).then(unwrap),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload).then(unwrap),
};
