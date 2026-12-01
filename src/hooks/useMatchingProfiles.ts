import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebaseConfig";
import { subscribeMatchingProfiles } from "../MatchingData";
import type { MatchingProfile } from "../MatchingData";

interface MatchingState {
  uid: string;
  profiles: MatchingProfile[];
  loading: boolean;
  error: string;
}

export function useMatchingProfiles() {
  const [state, setState] = useState<MatchingState>({ uid: "", profiles: [], loading: true, error: "" });
  useEffect(() => {
    let active = true;
    let generation = 0;
    let stopProfiles: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(auth, (user) => {
      const requestId = ++generation;
      stopProfiles?.();
      stopProfiles = undefined;
      const uid = user?.uid ?? "";
      const isCurrent = () => active && requestId === generation && auth.currentUser?.uid === uid;
      if (!active) return;
      setState({ uid, profiles: [], loading: Boolean(user), error: user ? "" : "Sign in as an administrator to view matching." });
      if (!user) return;
      void subscribeMatchingProfiles(uid, isCurrent,
        (profiles) => {
          if (isCurrent()) setState({ uid, profiles, loading: false, error: "" });
        },
        (error) => {
          if (isCurrent()) setState({ uid, profiles: [], loading: false, error });
        }
      ).then((stop) => {
        if (isCurrent()) stopProfiles = stop;
        else stop();
      }).catch((cause) => {
        if (!isCurrent()) return;
        console.error("Matching access failed:", cause);
        setState({ uid, profiles: [], loading: false, error: "Unable to load matching. Check your admin account, connection, and published matching rules." });
      });
    });
    return () => {
      active = false;
      generation++;
      stopProfiles?.();
      stopAuth();
    };
  }, []);
  return state;
}


