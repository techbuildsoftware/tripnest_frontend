import { createContext, useContext, useEffect, useState } from "react";
import { clearCustomerToken, customerMe, getCustomerToken, loginCustomer, registerCustomer, setCustomerToken } from "./publicApi.js";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getCustomerToken()));
  useEffect(() => {
    if (!getCustomerToken()) return;
    customerMe().then(({ user: account }) => setUser(account)).catch(clearCustomerToken).finally(() => setLoading(false));
  }, []);
  const value = {
    user, loading,
    login: async ({ email, password }) => { const response = await loginCustomer({ email, password }); setCustomerToken(response.token); setUser(response.user); return response.user; },
    signup: async ({ name, email, password, phone }) => { const response = await registerCustomer({ name, email, password, phone }); setCustomerToken(response.token); setUser(response.user); return response.user; },
    updateUser: (account) => setUser(account),
    logout: () => { clearCustomerToken(); setUser(null); },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
