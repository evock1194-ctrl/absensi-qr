"use client";
import { MotionConfig } from "framer-motion";

/** Menghormati pengaturan "kurangi animasi" di perangkat pengguna. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
