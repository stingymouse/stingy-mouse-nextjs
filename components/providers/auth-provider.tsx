"use client";

import { App } from "antd";
import {
  FacebookAuthProvider,
  GithubAuthProvider,
  GoogleAuthProvider,
  TwitterAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "@firebase/auth";
import React from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase-client";
import { resetNotifications } from "@/lib/notifications";

type AuthProfile = Record<string, unknown> | null;
type AuthUser = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
};
type SocialProviderName = "google" | "facebook" | "twitter" | "github";

type AuthContextValue = {
  user: AuthUser | null;
  profile: AuthProfile;
  profileError: boolean;
  loading: boolean;
  configured: boolean;
  refreshProfile: () => Promise<void>;
  signin: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  signinWithProvider: (providerName: SocialProviderName) => Promise<void>;
  signout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

function formatUser(user: User): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
  };
}

async function ensureProfile() {
  const profileResponse = await fetchBackendWithAuth<{
    data?: Record<string, unknown>;
    message?: string;
  }>("/user/profile");

  if (profileResponse?.data) {
    return profileResponse.data;
  }

  const signupResponse = await fetchBackendWithAuth<{ data?: Record<string, unknown> }>(
    "/user/signup",
    { method: "POST" },
  );

  return signupResponse?.data ?? null;
}

function isUnverifiedPasswordUser(user: User | null | undefined) {
  return Boolean(
    user &&
      Array.isArray(user.providerData) &&
      user.providerData.some((provider) => provider.providerId === "password") &&
      !user.emailVerified,
  );
}

function createEmailNotVerifiedError() {
  const error = new Error(
    "Please verify your email address before signing in. We sent you a verification link.",
  ) as Error & { code: string };
  error.code = "auth/email-not-verified";
  return error;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { message } = App.useApp();
  const locale = useLocaleOrDefault();
  const profileUnavailableWarning =
    getCommonMessages(locale).ui.profileUnavailableWarning;
  const profileUnavailableWarningRef = React.useRef(profileUnavailableWarning);
  React.useEffect(() => {
    profileUnavailableWarningRef.current = profileUnavailableWarning;
  }, [profileUnavailableWarning]);
  const messageRef = React.useRef(message);
  React.useEffect(() => {
    messageRef.current = message;
  }, [message]);
  const configured = isFirebaseConfigured();
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [profile, setProfile] = React.useState<AuthProfile>(null);
  const [profileError, setProfileError] = React.useState(false);
  const [loading, setLoading] = React.useState(configured);
  const authStateEpochRef = React.useRef(0);
  const lastAuthUidRef = React.useRef<string | null>(null);
  const handlingVerificationFlowRef = React.useRef(false);

  const refreshProfile = React.useCallback(async () => {
    const nextProfile = await ensureProfile();
    setProfile(nextProfile);
    setProfileError(false);
  }, []);

  React.useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth || !configured) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const epoch = ++authStateEpochRef.current;
      const nextUid = firebaseUser?.uid ?? null;
      if (lastAuthUidRef.current !== nextUid) {
        lastAuthUidRef.current = nextUid;
        resetNotifications();
      }
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setProfileError(false);
        setLoading(false);
        return;
      }

      try {
        if (isUnverifiedPasswordUser(firebaseUser)) {
          if (!handlingVerificationFlowRef.current) {
            await sendEmailVerification(firebaseUser);
            await signOut(auth);
          }
          if (epoch !== authStateEpochRef.current) {
            return;
          }
          setUser(null);
          setProfile(null);
          setProfileError(false);
          setLoading(false);
          return;
        }

        const formattedUser = formatUser(firebaseUser);
        setUser(formattedUser);
        const nextProfile = await ensureProfile();
        if (epoch !== authStateEpochRef.current) {
          return;
        }
        setProfile(nextProfile);
        setProfileError(false);
      } catch (error) {
        console.error(error);
        if (epoch !== authStateEpochRef.current) {
          return;
        }
        messageRef.current.warning(profileUnavailableWarningRef.current);
        setProfile(null);
        setProfileError(true);
      } finally {
        if (epoch === authStateEpochRef.current) {
          setLoading(false);
        }
      }
    });

    return () => unsubscribe();
  }, [configured]);

  const signin = React.useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error("Firebase is not configured.");
    }

    const prevUid = auth.currentUser?.uid ?? null;
    handlingVerificationFlowRef.current = true;
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      if (isUnverifiedPasswordUser(credential?.user)) {
        await sendEmailVerification(credential.user);
        await signOut(auth);
        throw createEmailNotVerifiedError();
      }
      const nextUser = credential?.user ?? auth.currentUser;
      if (nextUser && prevUid && prevUid === nextUser.uid) {
        await refreshProfile();
      }
    } finally {
      handlingVerificationFlowRef.current = false;
    }
  }, [refreshProfile]);

  const signup = React.useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error("Firebase is not configured.");
    }

    handlingVerificationFlowRef.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(credential.user);
      await signOut(auth);
    } finally {
      handlingVerificationFlowRef.current = false;
    }
  }, []);

  const signinWithProvider = React.useCallback(
    async (providerName: SocialProviderName) => {
      const auth = getFirebaseAuth();
      if (!auth) {
        throw new Error("Firebase is not configured.");
      }

      let provider:
        | GoogleAuthProvider
        | FacebookAuthProvider
        | TwitterAuthProvider
        | GithubAuthProvider;

      switch (providerName) {
        case "google":
          provider = new GoogleAuthProvider();
          break;
        case "facebook": {
          const facebookProvider = new FacebookAuthProvider();
          facebookProvider.setCustomParameters({ display: "popup" });
          provider = facebookProvider;
          break;
        }
        case "twitter":
          provider = new TwitterAuthProvider();
          break;
        case "github":
          provider = new GithubAuthProvider();
          break;
        default:
          throw new Error(`Unsupported sign-in provider: ${providerName}`);
      }

      const prevUid = auth.currentUser?.uid ?? null;
      const credential = await signInWithPopup(auth, provider);
      const nextUser = credential?.user ?? auth.currentUser;
      if (nextUser && prevUid && prevUid === nextUser.uid) {
        await refreshProfile();
      }
    },
    [refreshProfile],
  );

  const signoutUser = React.useCallback(async () => {
    resetNotifications();
    lastAuthUidRef.current = null;
    const auth = getFirebaseAuth();
    if (!auth) {
      return;
    }

    await signOut(auth);
  }, []);

  const sendPasswordReset = React.useCallback(async (email: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error("Firebase is not configured.");
    }

    await sendPasswordResetEmail(auth, email);
  }, []);

  const resendVerification = React.useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) {
      throw new Error("No current user is available.");
    }

    await sendEmailVerification(auth.currentUser);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      profileError,
      loading,
      configured,
      refreshProfile,
      signin,
      signup,
      signinWithProvider,
      signout: signoutUser,
      sendPasswordReset,
      resendVerification,
    }),
    [
      configured,
      loading,
      profile,
      profileError,
      refreshProfile,
      sendPasswordReset,
      resendVerification,
      signoutUser,
      signin,
      signinWithProvider,
      signup,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}

export function useAuthOrGuest() {
  const context = React.useContext(AuthContext);
  return (
    context ?? {
      user: null,
      profile: null,
      loading: false,
    }
  );
}
