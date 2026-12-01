import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { FirebaseError } from "firebase/app";
import {
  GoogleAuthProvider,
  OAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import type { User } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa6";
import { auth, db } from "../firebaseConfig";
import logo from "../assets/RestoreHopeLogo.png";

const PROVIDERS = [
  { id: "google", name: "Google", providerId: "google.com" },
  { id: "apple", name: "Apple", providerId: "apple.com" },
  {
    id: "microsoft",
    name: "Microsoft",
    providerId: "microsoft.com",
  },
] as const;

type SocialProvider = (typeof PROVIDERS)[number]["id"];

type AuthAction =
  | "login"
  | "logout"
  | "dashboard"
  | SocialProvider;

const DASHBOARD_PATHS = {
  mentor: "/mentor-dashboard",
  mentee: "/mentee-dashboard",
  admin: "/admin-matching",
};

function createProvider(name: SocialProvider) {
  if (name === "google") {
    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account",
    });

    return provider;
  }

  const provider = new OAuthProvider(
    name === "apple" ? "apple.com" : "microsoft.com"
  );

  if (name === "apple") {
    provider.addScope("email");
    provider.addScope("name");
  }

  return provider;
}

function signInError(
  cause: unknown,
  providerSignIn = false
): string {
  const code =
    cause instanceof FirebaseError ? cause.code : "";

  switch (code) {
    case "auth/invalid-credential":
      return providerSignIn
        ? "The provider could not verify this sign-in. Please try again or contact program staff."
        : "The email or password is incorrect.";

    case "auth/user-not-found":
    case "auth/wrong-password":
      return "The email or password is incorrect.";

    case "auth/invalid-email":
      return "Enter a valid email address.";

    case "auth/user-disabled":
      return "This account is disabled. Contact program staff.";

    case "auth/too-many-requests":
      return "Too many attempts. Please wait and try again.";

    case "auth/network-request-failed":
      return "Check your internet connection and try again.";

    case "auth/popup-blocked":
      return "Allow pop-ups for this site, then try again.";

    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was canceled. You can try again.";

    case "auth/operation-not-allowed":
      return "This sign-in provider has not been enabled. Contact program staff.";

    case "auth/unauthorized-domain":
      return "This website address has not been authorized for sign-in. Contact program staff.";

    case "auth/account-exists-with-different-credential":
      return "This email already has an account. Sign in using your original method, then open account controls from the navigation to connect another sign-in method.";

    case "auth/credential-already-in-use":
      return "That provider is connected to another account. Sign in to that account or choose a different provider.";

    case "auth/provider-already-linked":
      return "That provider is already connected to this account.";

    case "auth/requires-recent-login":
      return "Sign out and sign back in before connecting this provider.";

    default:
      return "Unable to complete sign-in. Please try again.";
  }
}

export default function Login() {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [pendingAction, setPendingAction] =
    useState<AuthAction | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [linkConsent, setLinkConsent] = useState(false);

  const mounted = useRef(false);
  const requestInProgress = useRef(false);
  const sessionUid = useRef("");

  const saving = pendingAction !== null;

  const inputClass =
    "h-11 w-full min-w-0 bg-[#fffaff] px-3 text-base text-[#3c2941] focus:outline-none focus:ring-2 focus:ring-[#73457d]";

  useEffect(() => {
    let active = true;
    mounted.current = true;

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        if (!active) return;

        const uid = currentUser?.uid ?? "";

        if (sessionUid.current !== uid) {
          sessionUid.current = uid;
          setLinkConsent(false);
          setMessage("");
          setError("");
        }

        setUser(currentUser);
        setCheckingSession(false);
      }
    );

    return () => {
      active = false;
      mounted.current = false;
      unsubscribe();
    };
  }, []);

  function beginAction(action: AuthAction): boolean {
    if (!mounted.current || requestInProgress.current) {
      return false;
    }

    requestInProgress.current = true;
    setPendingAction(action);
    setError("");
    setMessage("");

    return true;
  }

  function finishAction() {
    requestInProgress.current = false;

    if (mounted.current) {
      setPendingAction(null);
    }
  }

  async function openSavedDashboard(userId: string) {
    try {
      const profile = await getDocFromServer(
        doc(db, "users", userId)
      );

      if (
        !mounted.current ||
        auth.currentUser?.uid !== userId
      ) {
        return;
      }

      if (!profile.exists()) {
        void navigate("/signup", { replace: true });
        return;
      }

      const role: unknown = profile.data().role;

      if (
        role !== "mentor" &&
        role !== "mentee" &&
        role !== "admin"
      ) {
        setError(
          "Your account's access has not been configured correctly. Contact program staff."
        );
        return;
      }

      void navigate(DASHBOARD_PATHS[role], {
        replace: true,
      });
    } catch (cause) {
      if (
        !mounted.current ||
        auth.currentUser?.uid !== userId
      ) {
        return;
      }

      console.error("Dashboard lookup failed:", cause);

      setError(
        "You are signed in, but we couldn't load your account access. Check your connection and try Open Dashboard again."
      );
    }
  }

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!beginAction("login")) return;

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (
        mounted.current &&
        auth.currentUser?.uid === result.user.uid
      ) {
        await openSavedDashboard(result.user.uid);
      }
    } catch (cause) {
      if (mounted.current) {
        setError(signInError(cause));
      }
    } finally {
      finishAction();
    }
  }

  async function handleProvider(
    name: SocialProvider,
    linking: boolean
  ) {
    const currentUser = auth.currentUser;

    if (
      linking &&
      (!currentUser ||
        currentUser.uid !== user?.uid ||
        !linkConsent)
    ) {
      setError(
        "Sign in to your account and agree to connect the sign-in identities first."
      );
      return;
    }

    if (!linking && currentUser) {
      setError(
        "Sign out before signing in to a different account."
      );
      return;
    }

    if (!beginAction(name)) return;

    try {
      const provider = createProvider(name);

      const result =
        linking && currentUser
          ? await linkWithPopup(currentUser, provider)
          : await signInWithPopup(auth, provider);

      if (
        !mounted.current ||
        auth.currentUser?.uid !== result.user.uid
      ) {
        return;
      }

      if (linking) {
        if (result.user.uid !== currentUser?.uid) return;

        setUser(result.user);
        setLinkConsent(false);

        const providerName = PROVIDERS.find(
          (item) => item.id === name
        )?.name;

        setMessage(
          `${providerName} is now connected to this account.`
        );
      } else {
        await openSavedDashboard(result.user.uid);
      }
    } catch (cause) {
      if (
        !mounted.current ||
        (linking &&
          auth.currentUser?.uid !== currentUser?.uid)
      ) {
        return;
      }

      console.error(
        "Provider sign-in failed:",
        cause instanceof FirebaseError
          ? cause.code
          : "Unexpected error"
      );

      setError(signInError(cause, true));
    } finally {
      finishAction();
    }
  }

  async function handleOpenDashboard() {
    if (!beginAction("dashboard")) return;

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        void navigate("/login", { replace: true });
        return;
      }

      await openSavedDashboard(currentUser.uid);
    } finally {
      finishAction();
    }
  }

  async function handleLogout() {
    if (!beginAction("logout")) return;

    try {
      await signOut(auth);
    } catch {
      if (mounted.current) {
        setError("Unable to log out. Please try again.");
      }
    } finally {
      finishAction();
    }
  }

  function renderProviderButtons(linking: boolean) {
    return (
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        {PROVIDERS.filter(
          (provider): boolean => provider.id !== "apple"
        ).map((provider) => {
          const connected =
            linking &&
            Boolean(
              user?.providerData.some(
                (item) =>
                  item.providerId === provider.providerId
              )
            );

          const label = connected
            ? `${provider.name} is connected`
            : `${linking ? "Connect" : "Log in with"} ${
                provider.name
              }`;

          return (
            <button
              key={provider.id}
              type="button"
              aria-label={label}
              title={label}
              disabled={
                saving ||
                connected ||
                (linking && !linkConsent)
              }
              onClick={() =>
                void handleProvider(provider.id, linking)
              }
              className="flex min-h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73457d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {provider.id === "google" ? (
                <FcGoogle
                  className="h-14 w-14"
                  aria-hidden="true"
                />
              ) : provider.id === "apple" ? (
                <FaApple
                  className="h-14 w-14 text-black"
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="grid h-12 w-12 grid-cols-2 grid-rows-2 gap-0.5"
                  aria-hidden="true"
                >
                  <span className="bg-[#f25022]" />
                  <span className="bg-[#7fba00]" />
                  <span className="bg-[#00a4ef]" />
                  <span className="bg-[#ffb900]" />
                </span>
              )}

              {linking && (
                <span className="text-[10px]">
                  {connected
                    ? "CONNECTED"
                    : provider.name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <main className="flex min-h-[100svh] w-full flex-col bg-[#f1def1] px-4 py-6 text-left text-[#3c2941] [color-scheme:light] sm:px-6 sm:py-8">
      <h1 className="sr-only m-0!">Log in</h1>

      <div className="mx-auto my-auto w-full min-w-0 max-w-md">
        <div className="mb-5 flex justify-center sm:mb-6">
          <img
            src={logo}
            alt="Restore Hope"
            className="aspect-square w-[clamp(5rem,12svh,6rem)] shrink-0 rounded-2xl object-contain shadow-md"
          />
        </div>

        {checkingSession ? (
          <p role="status" className="text-center">
            Checking sign-in...
          </p>
        ) : user ? (
          <section className="w-full min-w-0 rounded-2xl bg-[#fffaff] p-5 text-center sm:p-6">
            <p className="font-semibold">
              You are signed in as:
            </p>

            <p className="mt-2! break-all text-sm leading-relaxed sm:text-base">
              {user.email ||
                user.displayName ||
                "Your account"}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleOpenDashboard}
                disabled={saving}
                className="min-h-11 w-full min-w-0 rounded-lg bg-[#b8dedb] px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {pendingAction === "dashboard"
                  ? "OPENING DASHBOARD..."
                  : "OPEN DASHBOARD"}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={saving}
                className="min-h-11 w-full min-w-0 rounded-lg bg-[#b8dedb] px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {pendingAction === "logout"
                  ? "LOGGING OUT..."
                  : "LOG OUT"}
              </button>
            </div>

            <div className="mt-7 border-t border-[#e4cce7] pt-5 text-left">
              <h2 className="m-0! text-sm! font-semibold! text-[#3c2941]!">
                CONNECT A SIGN-IN METHOD
              </h2>

              <label className="mt-3 flex items-start gap-2 text-xs leading-5 sm:text-sm">
                <input
                  type="checkbox"
                  checked={linkConsent}
                  onChange={(event) =>
                    setLinkConsent(event.target.checked)
                  }
                  disabled={saving}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#73457d]"
                />

                <span>
                  I agree to link the selected provider's name
                  and email to this account.
                </span>
              </label>

              {renderProviderButtons(true)}
            </div>
          </section>
        ) : (
          <>
            <form
              className="space-y-4"
              onSubmit={handleLogin}
              aria-busy={saving}
            >
              <div>
                <label
                  htmlFor="loginEmail"
                  className="mb-1.5 block text-base uppercase"
                >
                  Email address
                </label>

                <input
                  id="loginEmail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className={inputClass}
                  disabled={saving}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="loginPassword"
                  className="mb-1.5 block text-base uppercase"
                >
                  Password
                </label>

                <input
                  id="loginPassword"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  className={inputClass}
                  disabled={saving}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mx-auto block bg-[#fffaff] px-10 py-1.5 text-sm hover:bg-[#b8dedb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pendingAction === "login"
                  ? "LOGGING IN..."
                  : "LOG IN"}
              </button>
            </form>

            <div className="mt-5 text-center">
              <p className="text-base uppercase">
                Or log in with...
              </p>

              {renderProviderButtons(false)}
            </div>

            <p className="mt-6! text-center text-xs">
              Not part of the program yet?{" "}
              <Link
                to="/signup"
                className="font-semibold underline"
              >
                Register now
              </Link>
            </p>
          </>
        )}

        {PROVIDERS.some(
          (provider) => provider.id === pendingAction
        ) && (
          <p
            role="status"
            className="mt-4! text-center text-sm"
          >
            Completing provider sign-in...
          </p>
        )}

        {message && (
          <p
            role="status"
            className="mt-4! text-center text-sm"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4! text-center text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </div>
    </main>
  );
}