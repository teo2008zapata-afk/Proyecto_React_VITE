import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getCurrentUser,
  isAuthApiConfigured,
  signInRequest,
  signOutRequest,
} from "../services/authApi.js";
import AuthContext from "./authContext.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(isAuthApiConfigured ? "loading" : "ready");
  const [sessionError, setSessionError] = useState("");

  const refreshSession = useCallback(async () => {
    setStatus("loading");
    setSessionError("");

    try {
      setUser(await getCurrentUser());
      setStatus("ready");
      return true;
    } catch (error) {
      setSessionError(error.message);
      setStatus("error");
      return false;
    }
  }, []);

  useEffect(() => {
    if (!isAuthApiConfigured) {
      return undefined;
    }

    let isMounted = true;
    getCurrentUser()
      .then((currentUser) => {
        if (isMounted) {
          setUser(currentUser);
          setStatus("ready");
        }
      })
      .catch((error) => {
        if (isMounted) {
          setSessionError(error.message);
          setStatus("error");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const signIn = useCallback(async (credentials) => {
    const authenticatedUser = await signInRequest(credentials);
    setUser(authenticatedUser);
    setSessionError("");
    setStatus("ready");
    return authenticatedUser;
  }, []);

  const signOut = useCallback(async () => {
    await signOutRequest();
    setUser(null);
    setSessionError("");
    setStatus("ready");
  }, []);

  const value = useMemo(
    () => ({ user, status, sessionError, signIn, signOut, refreshSession }),
    [user, status, sessionError, signIn, signOut, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
