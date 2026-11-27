"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useConsent } from "./ConsentProvider";

export default function Tracker({ locale }: { locale: "id" | "en" }) {
  const pathname = usePathname();
  const { track, choice, sessionId } = useConsent();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (choice !== "accepted" || !sessionId || !pathname) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    track({
      name: "page_view",
      props: {},
      path: pathname.slice(0, 200),
      locale,
    });
  }, [pathname, locale, choice, sessionId, track]);

  return null;
}

