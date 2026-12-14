import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export type AuthStatus = "disabled" | "loading" | "signed-out" | "signed-in";

export interface Auth {
  status: AuthStatus;
  user: User | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  /** Returns an error message, or null. `needsConfirmation` is true when an email was sent. */
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message))
    return "Email or password is wrong.";
  if (/email not confirmed/i.test(message))
    return "Please confirm your email first. Check your inbox.";
  if (/already registered/i.test(message))
    return "There is already an account with this email. Log in instead.";
  if (/failed to fetch|network/i.test(message))
    return "Could not reach the server. Check your connection.";
  return message;
}

/** The logged-in user from Supabase Auth, kept up to date. */
export function useAuth(): Auth {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>(
    supabase ? "loading" : "disabled",
  );

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setStatus(data.session ? "signed-in" : "signed-out");
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setStatus(session ? "signed-in" : "signed-out");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return "Accounts are not set up.";
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error ? friendly(error.message) : null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase)
      return { error: "Accounts are not set up.", needsConfirmation: false };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin + import.meta.env.BASE_URL,
      },
    });
    if (error)
      return { error: friendly(error.message), needsConfirmation: false };
    return { error: null, needsConfirmation: data.session === null };
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  return { status, user, signIn, signUp, signOut };
}
