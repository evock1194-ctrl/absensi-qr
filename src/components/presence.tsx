"use client";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/** Mengirim penanda "sedang aktif" ke server saat tab terlihat (tiap 60 detik). */
export function PresenceBeacon() {
  useEffect(() => {
    const supabase = createClient();
    const ping = () => {
      if (document.visibilityState === "visible") void supabase.rpc("touch_presence");
    };
    ping();
    const id = setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);
  return null;
}
