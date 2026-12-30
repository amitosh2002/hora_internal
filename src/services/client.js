import axios from "axios";

const LOGIN_PATH = "/api/internal/auth/login";

// The backend answers 401 for a missing login or disabled account, but 403 for
// an expired token, the same status as "your access level is too low".
const isSessionOver = ({ config, response }) => {
  if (!response || config?.url === LOGIN_PATH) return false;
  if (response.status === 401) return true;
  return response.status === 403 && /invalid or expired token|not an internal token/i.test(response.data?.message || "");
};

export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || (error?.response ? fallback : "The server could not be reached. Check your connection and try again.");

const toUser = (raw) => ({ id: raw.id || raw._id, name: raw.name, email: raw.email, accessType: Number(raw.accessType) || 0 });

/** An API client for one backend, with its own login. */
export const createClient = ({ baseURL, tokenKey, onSignedOut }) => {
  const http = axios.create({ baseURL, timeout: 60000 });

  http.interceptors.request.use((config) => {
    const token = localStorage.getItem(tokenKey);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  http.interceptors.response.use(undefined, (error) => {
    if (isSessionOver(error)) {
      localStorage.removeItem(tokenKey);
      onSignedOut();
    }
    return Promise.reject(error);
  });

  return {
    http,
    hasSession: () => Boolean(localStorage.getItem(tokenKey)),
    login: async (email, password) => {
      const { data } = await http.post(LOGIN_PATH, { email, password });
      localStorage.setItem(tokenKey, data.token);
      return toUser(data.user);
    },
    getMe: async () => toUser((await http.get("/api/internal/auth/me")).data.user),
    logout: () => localStorage.removeItem(tokenKey),
  };
};
