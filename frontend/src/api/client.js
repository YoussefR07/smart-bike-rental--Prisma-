// api/client.js
import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (res) => res,
    (err) => {
        // Don't treat a failed login (wrong password = 401) as an expired session,
        // otherwise the login page reloads and the error message is lost.
        const isAuthCall = err.config?.url?.startsWith("/auth/");
        if (err.response?.status === 401 && !isAuthCall) {
            localStorage.removeItem("token");
            window.location.assign("/login"); // outside React, so no useNavigate here
        }
        return Promise.reject(err);
    }
);
export default api;