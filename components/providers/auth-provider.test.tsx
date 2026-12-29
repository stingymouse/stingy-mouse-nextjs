import type { User } from "@firebase/auth";
import { act, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthProvider, useAuth } from "./auth-provider";

const {
  messageWarningMock,
  fetchBackendWithAuthMock,
  getFirebaseAuthMock,
  isFirebaseConfiguredMock,
  onAuthStateChangedMock,
  signInWithEmailAndPasswordMock,
  createUserWithEmailAndPasswordMock,
  signInWithPopupMock,
  signOutMock,
  sendEmailVerificationMock,
  sendPasswordResetEmailMock,
  facebookSetCustomParametersMock,
  MockGoogleAuthProvider,
  MockFacebookAuthProvider,
  MockTwitterAuthProvider,
  MockGithubAuthProvider,
} = vi.hoisted(() => {
  const facebookSetCustomParameters = vi.fn();

  class GoogleProvider {
    readonly providerId = "google.com";
  }

  class FacebookProvider {
    readonly providerId = "facebook.com";
    setCustomParameters = facebookSetCustomParameters;
  }

  class TwitterProvider {
    readonly providerId = "twitter.com";
  }

  class GithubProvider {
    readonly providerId = "github.com";
  }

  return {
    messageWarningMock: vi.fn(),
    fetchBackendWithAuthMock: vi.fn(),
    getFirebaseAuthMock: vi.fn(),
    isFirebaseConfiguredMock: vi.fn(),
    onAuthStateChangedMock: vi.fn(),
    signInWithEmailAndPasswordMock: vi.fn(),
    createUserWithEmailAndPasswordMock: vi.fn(),
    signInWithPopupMock: vi.fn(),
    signOutMock: vi.fn(),
    sendEmailVerificationMock: vi.fn(),
    sendPasswordResetEmailMock: vi.fn(),
    facebookSetCustomParametersMock: facebookSetCustomParameters,
    MockGoogleAuthProvider: GoogleProvider,
    MockFacebookAuthProvider: FacebookProvider,
    MockTwitterAuthProvider: TwitterProvider,
    MockGithubAuthProvider: GithubProvider,
  };
});

vi.mock("antd", () => ({
  App: {
    useApp: () => ({
      message: {
        warning: (...args: unknown[]) => messageWarningMock(...args),
      },
    }),
  },
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
}));

vi.mock("@/lib/firebase-client", () => ({
  getFirebaseAuth: () => getFirebaseAuthMock(),
  isFirebaseConfigured: () => isFirebaseConfiguredMock(),
}));

vi.mock("@firebase/auth", () => ({
  GoogleAuthProvider: MockGoogleAuthProvider,
  FacebookAuthProvider: MockFacebookAuthProvider,
  TwitterAuthProvider: MockTwitterAuthProvider,
  GithubAuthProvider: MockGithubAuthProvider,
  onAuthStateChanged: (...args: unknown[]) => onAuthStateChangedMock(...args),
  signInWithEmailAndPassword: (...args: unknown[]) => signInWithEmailAndPasswordMock(...args),
  createUserWithEmailAndPassword: (...args: unknown[]) =>
    createUserWithEmailAndPasswordMock(...args),
  signInWithPopup: (...args: unknown[]) => signInWithPopupMock(...args),
  signOut: (...args: unknown[]) => signOutMock(...args),
  sendEmailVerification: (...args: unknown[]) => sendEmailVerificationMock(...args),
  sendPasswordResetEmail: (...args: unknown[]) => sendPasswordResetEmailMock(...args),
}));

type CapturedAuth = ReturnType<typeof useAuth>;

function AuthProbe({ onContext }: { onContext: (ctx: CapturedAuth) => void }) {
  const ctx = useAuth();

  React.useEffect(() => {
    onContext(ctx);
  }, [ctx, onContext]);

  return (
    <div>
      <span data-testid="configured">{String(ctx.configured)}</span>
      <span data-testid="loading">{String(ctx.loading)}</span>
      <span data-testid="uid">{ctx.user?.uid ?? "none"}</span>
      <span data-testid="email">{ctx.user?.email ?? "none"}</span>
      <span data-testid="profile">{ctx.profile ? JSON.stringify(ctx.profile) : "null"}</span>
      <span data-testid="profile-error">{String(ctx.profileError)}</span>
    </div>
  );
}

function makeFirebaseUser(overrides: Partial<User> = {}): User {
  return {
    uid: "uid-1",
    email: "alice@example.com",
    emailVerified: true,
    providerData: [{ providerId: "password" }],
    ...overrides,
  } as unknown as User;
}

describe("AuthProvider and useAuth", () => {
  beforeEach(() => {
    messageWarningMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    getFirebaseAuthMock.mockReset();
    isFirebaseConfiguredMock.mockReset();
    onAuthStateChangedMock.mockReset();
    signInWithEmailAndPasswordMock.mockReset();
    createUserWithEmailAndPasswordMock.mockReset();
    signInWithPopupMock.mockReset();
    signOutMock.mockReset();
    sendEmailVerificationMock.mockReset();
    sendPasswordResetEmailMock.mockReset();
    facebookSetCustomParametersMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("throws when useAuth is called outside AuthProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    function OutsideConsumer() {
      useAuth();
      return null;
    }

    expect(() => render(<OutsideConsumer />)).toThrow(
      "useAuth must be used within AuthProvider.",
    );
  });

  it("handles unconfigured Firebase gracefully and rejects auth actions that require Firebase", async () => {
    isFirebaseConfiguredMock.mockReturnValue(false);
    getFirebaseAuthMock.mockReturnValue(null);

    let captured: CapturedAuth | null = null;
    render(
      <AuthProvider>
        <AuthProbe
          onContext={(ctx) => {
            captured = ctx;
          }}
        />
      </AuthProvider>,
    );

    expect(screen.getByTestId("configured")).toHaveTextContent("false");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("uid")).toHaveTextContent("none");
    expect(onAuthStateChangedMock).not.toHaveBeenCalled();

    expect(captured).not.toBeNull();
    const authCtx = captured!;

    await expect(authCtx.signin("a@b.com", "secret")).rejects.toThrow(
      "Firebase is not configured.",
    );
    await expect(authCtx.signup("a@b.com", "secret")).rejects.toThrow(
      "Firebase is not configured.",
    );
    await expect(authCtx.signinWithProvider("google")).rejects.toThrow(
      "Firebase is not configured.",
    );
    await expect(authCtx.sendPasswordReset("a@b.com")).rejects.toThrow(
      "Firebase is not configured.",
    );
    await expect(authCtx.resendVerification()).rejects.toThrow(
      "No current user is available.",
    );
    await expect(authCtx.signout()).resolves.toBeUndefined();
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it("skips auth state subscription when configured flag is true but getFirebaseAuth returns null", () => {
    isFirebaseConfiguredMock.mockReturnValue(true);
    getFirebaseAuthMock.mockReturnValue(null);

    render(
      <AuthProvider>
        <AuthProbe onContext={() => {}} />
      </AuthProvider>,
    );

    expect(screen.getByTestId("configured")).toHaveTextContent("true");
    expect(screen.getByTestId("loading")).toHaveTextContent("true");
    expect(onAuthStateChangedMock).not.toHaveBeenCalled();
  });

  it("subscribes to onAuthStateChanged, enforces email verification, loads/falls back profiles, and recovers from errors", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fakeAuth = { currentUser: null as User | null };
    const unsubscribeMock = vi.fn();
    let authStateCallback: ((user: User | null) => Promise<void>) | null = null;

    isFirebaseConfiguredMock.mockReturnValue(true);
    getFirebaseAuthMock.mockReturnValue(fakeAuth);
    onAuthStateChangedMock.mockImplementation(
      (_auth: unknown, cb: (user: User | null) => Promise<void>) => {
        authStateCallback = cb;
        return unsubscribeMock;
      },
    );

    let captured: CapturedAuth | null = null;
    const { unmount } = render(
      <AuthProvider>
        <AuthProbe
          onContext={(ctx) => {
            captured = ctx;
          }}
        />
      </AuthProvider>,
    );

    expect(onAuthStateChangedMock).toHaveBeenCalledWith(fakeAuth, expect.any(Function));
    expect(screen.getByTestId("loading")).toHaveTextContent("true");

    // 1. Signed-out callback
    await act(async () => {
      await authStateCallback?.(null);
    });
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("uid")).toHaveTextContent("none");
    expect(screen.getByTestId("profile")).toHaveTextContent("null");

    // 2. Unverified password user -> sends verification email and signs out
    const unverifiedUser = makeFirebaseUser({ emailVerified: false });
    sendEmailVerificationMock.mockResolvedValueOnce(undefined);
    signOutMock.mockResolvedValueOnce(undefined);

    await act(async () => {
      await authStateCallback?.(unverifiedUser);
    });
    expect(sendEmailVerificationMock).toHaveBeenCalledWith(unverifiedUser);
    expect(signOutMock).toHaveBeenCalledWith(fakeAuth);
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("uid")).toHaveTextContent("none");

    // 3. Verified password user -> profile loaded from /user/profile
    const verifiedUser = makeFirebaseUser();
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: { pkey: "u-1", name: "Alice" },
    });

    await act(async () => {
      await authStateCallback?.(verifiedUser);
    });
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user/profile");
    expect(screen.getByTestId("uid")).toHaveTextContent("uid-1");
    expect(screen.getByTestId("email")).toHaveTextContent("alice@example.com");
    expect(screen.getByTestId("profile")).toHaveTextContent('{"pkey":"u-1","name":"Alice"}');
    expect(screen.getByTestId("profile-error")).toHaveTextContent("false");

    // 4. OAuth user with empty /user/profile -> falls back to /user/signup
    const oauthUser = makeFirebaseUser({
      uid: "oauth-1",
      email: "oauth@example.com",
      emailVerified: false,
      providerData: [{ providerId: "google.com" }] as unknown as User["providerData"],
    });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({ message: "not found" })
      .mockResolvedValueOnce({ data: { pkey: "u-signup" } });

    await act(async () => {
      await authStateCallback?.(oauthUser);
    });
    expect(fetchBackendWithAuthMock).toHaveBeenNthCalledWith(2, "/user/profile");
    expect(fetchBackendWithAuthMock).toHaveBeenNthCalledWith(3, "/user/signup", {
      method: "POST",
    });
    expect(screen.getByTestId("uid")).toHaveTextContent("oauth-1");
    expect(screen.getByTestId("profile")).toHaveTextContent('{"pkey":"u-signup"}');

    // 5. Both /user/profile and /user/signup return empty -> profile is null
    fetchBackendWithAuthMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);

    await act(async () => {
      await authStateCallback?.(oauthUser);
    });
    expect(screen.getByTestId("profile")).toHaveTextContent("null");
    expect(screen.getByTestId("profile-error")).toHaveTextContent("false");

    // 6. Profile fetch fails -> sets profileError, warns user, and refreshProfile recovers
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("Backend unreachable"));

    await act(async () => {
      await authStateCallback?.(verifiedUser);
    });
    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(messageWarningMock).toHaveBeenCalledWith(
      expect.stringContaining("couldn't reach your StingyMouse profile"),
    );
    expect(screen.getByTestId("uid")).toHaveTextContent("uid-1");
    expect(screen.getByTestId("profile")).toHaveTextContent("null");
    expect(screen.getByTestId("profile-error")).toHaveTextContent("true");

    // refreshProfile succeeds and clears profileError
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: { pkey: "u-recovered" },
    });
    await act(async () => {
      await captured?.refreshProfile();
    });
    await waitFor(() => {
      expect(screen.getByTestId("profile")).toHaveTextContent('{"pkey":"u-recovered"}');
      expect(screen.getByTestId("profile-error")).toHaveTextContent("false");
    });

    unmount();
    expect(unsubscribeMock).toHaveBeenCalledTimes(1);
  });

  it("delegates signin, signup, social providers, signout, password reset, and resendVerification to Firebase auth", async () => {
    const currentUser = makeFirebaseUser({ uid: "current-1" });
    const fakeAuth = { currentUser: null as User | null };

    isFirebaseConfiguredMock.mockReturnValue(true);
    getFirebaseAuthMock.mockReturnValue(fakeAuth);
    onAuthStateChangedMock.mockReturnValue(vi.fn());

    let captured: CapturedAuth | null = null;
    render(
      <AuthProvider>
        <AuthProbe
          onContext={(ctx) => {
            captured = ctx;
          }}
        />
      </AuthProvider>,
    );

    const authCtx = captured!;

    // signin
    signInWithEmailAndPasswordMock.mockResolvedValueOnce({});
    await authCtx.signin("user@example.com", "pass123");
    expect(signInWithEmailAndPasswordMock).toHaveBeenCalledWith(
      fakeAuth,
      "user@example.com",
      "pass123",
    );

    // signup -> creates user, sends email verification, signs out
    const createdUser = makeFirebaseUser({ uid: "new-1" });
    createUserWithEmailAndPasswordMock.mockResolvedValueOnce({ user: createdUser });
    sendEmailVerificationMock.mockResolvedValueOnce(undefined);
    signOutMock.mockResolvedValueOnce(undefined);
    await authCtx.signup("new@example.com", "pass123");
    expect(createUserWithEmailAndPasswordMock).toHaveBeenCalledWith(
      fakeAuth,
      "new@example.com",
      "pass123",
    );
    expect(sendEmailVerificationMock).toHaveBeenCalledWith(createdUser);
    expect(signOutMock).toHaveBeenCalledWith(fakeAuth);

    // signinWithProvider for all 4 providers + unsupported
    signInWithPopupMock.mockResolvedValue({});
    await authCtx.signinWithProvider("google");
    expect(signInWithPopupMock).toHaveBeenLastCalledWith(
      fakeAuth,
      expect.any(MockGoogleAuthProvider),
    );

    await authCtx.signinWithProvider("facebook");
    expect(facebookSetCustomParametersMock).toHaveBeenCalledWith({ display: "popup" });
    expect(signInWithPopupMock).toHaveBeenLastCalledWith(
      fakeAuth,
      expect.any(MockFacebookAuthProvider),
    );

    await authCtx.signinWithProvider("twitter");
    expect(signInWithPopupMock).toHaveBeenLastCalledWith(
      fakeAuth,
      expect.any(MockTwitterAuthProvider),
    );

    await authCtx.signinWithProvider("github");
    expect(signInWithPopupMock).toHaveBeenLastCalledWith(
      fakeAuth,
      expect.any(MockGithubAuthProvider),
    );

    await expect(authCtx.signinWithProvider("apple" as never)).rejects.toThrow(
      "Unsupported sign-in provider: apple",
    );

    // signout
    signOutMock.mockClear();
    signOutMock.mockResolvedValueOnce(undefined);
    await authCtx.signout();
    expect(signOutMock).toHaveBeenCalledWith(fakeAuth);

    // sendPasswordReset
    sendPasswordResetEmailMock.mockResolvedValueOnce(undefined);
    await authCtx.sendPasswordReset("reset@example.com");
    expect(sendPasswordResetEmailMock).toHaveBeenCalledWith(
      fakeAuth,
      "reset@example.com",
    );

    // resendVerification when currentUser is null vs present
    await expect(authCtx.resendVerification()).rejects.toThrow(
      "No current user is available.",
    );

    fakeAuth.currentUser = currentUser;
    sendEmailVerificationMock.mockClear();
    sendEmailVerificationMock.mockResolvedValueOnce(undefined);
    await authCtx.resendVerification();
    expect(sendEmailVerificationMock).toHaveBeenCalledWith(currentUser);
  });

  it("rejects unverified email/password signin without duplicating verification emails", async () => {
    const fakeAuth = { currentUser: null as User | null };
    let authStateCallback: ((user: User | null) => Promise<void>) | null = null;

    isFirebaseConfiguredMock.mockReturnValue(true);
    getFirebaseAuthMock.mockReturnValue(fakeAuth);
    onAuthStateChangedMock.mockImplementation(
      (_auth: unknown, cb: (user: User | null) => Promise<void>) => {
        authStateCallback = cb;
        return vi.fn();
      },
    );

    let captured: CapturedAuth | null = null;
    render(
      <AuthProvider>
        <AuthProbe
          onContext={(ctx) => {
            captured = ctx;
          }}
        />
      </AuthProvider>,
    );

    const unverifiedUser = makeFirebaseUser({ uid: "unverified-1", emailVerified: false });
    signInWithEmailAndPasswordMock.mockImplementationOnce(async () => {
      await authStateCallback?.(unverifiedUser);
      return { user: unverifiedUser };
    });
    sendEmailVerificationMock.mockResolvedValueOnce(undefined);
    signOutMock.mockResolvedValueOnce(undefined);

    await expect(captured!.signin("unverified@example.com", "secret123")).rejects.toMatchObject({
      code: "auth/email-not-verified",
    });
    expect(sendEmailVerificationMock).toHaveBeenCalledTimes(1);
    expect(signOutMock).toHaveBeenCalledTimes(1);
  });

  it("reloads the backend profile when re-signing in as the already-active Firebase user", async () => {
    const activeUser = makeFirebaseUser({ uid: "same-uid" });
    const fakeAuth = { currentUser: activeUser };

    isFirebaseConfiguredMock.mockReturnValue(true);
    getFirebaseAuthMock.mockReturnValue(fakeAuth);
    onAuthStateChangedMock.mockReturnValue(vi.fn());

    let captured: CapturedAuth | null = null;
    render(
      <AuthProvider>
        <AuthProbe
          onContext={(ctx) => {
            captured = ctx;
          }}
        />
      </AuthProvider>,
    );

    // Email re-sign-in as the same UID calls ensureProfile explicitly
    signInWithEmailAndPasswordMock.mockResolvedValueOnce({ user: activeUser });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: { pkey: "profile-from-email-resignin" },
    });
    await act(async () => {
      await captured!.signin("user@example.com", "secret123");
    });
    expect(screen.getByTestId("profile")).toHaveTextContent(
      '{"pkey":"profile-from-email-resignin"}',
    );

    // Social popup re-sign-in as the same UID also calls ensureProfile explicitly
    signInWithPopupMock.mockResolvedValueOnce({ user: activeUser });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: { pkey: "profile-from-google-resignin" },
    });
    await act(async () => {
      await captured!.signinWithProvider("google");
    });
    expect(screen.getByTestId("profile")).toHaveTextContent(
      '{"pkey":"profile-from-google-resignin"}',
    );
  });
});
