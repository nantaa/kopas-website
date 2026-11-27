"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ConsentChoice = "accepted" | "declined" | "unset";

const CONSENT_KEY = "kps_consent";
const SESSION_KEY = "kps_session";
const POLICY_VERSION = "1.0";
const STORE_EVENT = "kps-consent-updated";

interface StoredConsent {
  value: "accepted" | "declined";
  ts: string;
  policyVersion: string;
}

interface EventPayload {
  name:
    | "page_view"
    | "package_view"
    | "quote_started"
    | "addon_toggled"
    | "quote_saved"
    | "whatsapp_click"
    | "finder_started"
    | "finder_completed"
    | "language_changed"
    | "negotiation_opened"
    | "tradeoff_applied"
    | "quote_negotiated";
  props: Record<string, string | number | boolean>;
  path: string;
  locale: "id" | "en";
}

interface ConsentContextValue {
  choice: ConsentChoice;
  bannerOpen: boolean;
  sessionId: string | null;
  accept: () => void;
  decline: () => void;
  openSettings: () => void;
  track: (event: EventPayload, useBeacon?: boolean) => void;
}

const ConsentContext = createContext<ConsentContextValue>({
  choice: "unset",
  bannerOpen: false,
  sessionId: null,
  accept: () => {},
  decline: () => {},
  openSettings: () => {},
  track: () => {},
});

function subscribeConsent(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(STORE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(STORE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readConsentSnapshot(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const gpc = Boolean(
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
    );
    const raw = localStorage.getItem(CONSENT_KEY);
    let choice: ConsentChoice = gpc ? "declined" : "unset";
    let sid = "";
    let needsPrompt = true;

    if (raw) {
      const parsed = JSON.parse(raw) as StoredConsent;
      if (parsed.policyVersion === POLICY_VERSION) {
        choice = parsed.value;
        needsPrompt = false;
        if (parsed.value === "accepted") {
          sid = localStorage.getItem(SESSION_KEY) || "";
        }
      }
    }
    return `${choice}|${sid}|${needsPrompt ? "1" : "0"}`;
  } catch {
    return "unset||0";
  }
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribeConsent, readConsentSnapshot, () => "ssr");
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const queueRef = useRef<EventPayload[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isClient = snapshot !== "ssr";
  const [rawChoice, rawSid, rawNeedsPrompt] = isClient ? snapshot.split("|") : ["unset", "", "0"];
  const choice = (rawChoice || "unset") as ConsentChoice;
  const sessionId = rawSid || null;
  const bannerOpen = manualOpen ?? (isClient && rawNeedsPrompt === "1");

  const flushEvents = useCallback((sid: string | null, useBeacon = false) => {
    if (!sid || queueRef.current.length === 0) return;
    const batch = queueRef.current.splice(0, 20);
    const body = JSON.stringify({ sessionId: sid, events: batch });

    if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/events", blob);
      return;
    }

    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: useBeacon,
    }).catch(() => {});
  }, []);

  const accept = useCallback(() => {
    try {
      const record: StoredConsent = {
        value: "accepted",
        ts: new Date().toISOString(),
        policyVersion: POLICY_VERSION,
      };
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
      let sid = localStorage.getItem(SESSION_KEY);
      if (!sid) {
        sid = crypto.randomUUID();
        localStorage.setItem(SESSION_KEY, sid);
      }
      window.dispatchEvent(new Event(STORE_EVENT));
    } catch {
      // Ignore storage errors
    }
    setManualOpen(false);
  }, []);

  const decline = useCallback(() => {
    try {
      const record: StoredConsent = {
        value: "declined",
        ts: new Date().toISOString(),
        policyVersion: POLICY_VERSION,
      };
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
      localStorage.removeItem(SESSION_KEY);
      window.dispatchEvent(new Event(STORE_EVENT));
    } catch {
      // Ignore storage errors
    }
    queueRef.current = [];
    if (timerRef.current) clearTimeout(timerRef.current);
    setManualOpen(false);
  }, []);

  const openSettings = useCallback(() => {
    setManualOpen(true);
  }, []);

  const track = useCallback(
    (event: EventPayload, useBeacon = false) => {
      if (choice !== "accepted" || !sessionId) return;
      queueRef.current.push(event);
      if (useBeacon || queueRef.current.length >= 10) {
        if (timerRef.current) clearTimeout(timerRef.current);
        flushEvents(sessionId, useBeacon);
        return;
      }
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => flushEvents(sessionId, false), 1500);
    },
    [choice, sessionId, flushEvents]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ConsentContext.Provider
      value={{ choice, bannerOpen, sessionId, accept, decline, openSettings, track }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  return useContext(ConsentContext);
}
