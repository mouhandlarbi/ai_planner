"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { syncTimezoneAction } from "@/lib/actions";

export function TimezoneSync({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (!enabled || started.current) return;
    started.current = true;
    let timezone = "";
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
      timezone = "";
    }
    if (!timezone) return;
    syncTimezoneAction(timezone)
      .then((result) => {
        if (result.ok) router.refresh();
      })
      .catch(() => undefined);
  }, [enabled, router]);

  return null;
}
