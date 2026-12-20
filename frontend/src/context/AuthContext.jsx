import { createContext, useContext, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";

const AuthContext = createContext(null);

// Returns {id, role} or null if the token is missing, malformed or expired.
function userFromToken(token) {
    if (!token) return null;
    try {
        const { id, role, exp } = jwtDecode(token);   // match your M3 payload names
        return exp * 1000 > Date.now() ? { id, role } : null;
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    // Lazy init: read synchronously so a page refresh doesn't flash a redirect to /login
    const [user, setUser] = useState(() => {
        const u = userFromToken(localStorage.getItem("token"));
        if (!u) localStorage.removeItem("token");
        return u;
    });

    const login = useCallback((token) => {
        localStorage.setItem("token", token);
        const u = userFromToken(token);
        setUser(u);
        return u;
    }, []);

    const logout = useCallback(async () => {
        localStorage.removeItem("token");
        setUser(null);
        // Don't leave one user's cached API data on a shared device.
        // "api-data" must match the cacheName the PWA person uses in Workbox.
        if ("caches" in window) await caches.delete("api-data");
    }, []);

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);