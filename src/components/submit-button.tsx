"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Jika diisi, browser meminta konfirmasi sebelum form dikirim. */
  confirmMessage?: string;
};

/** Tombol submit yang langsung menampilkan spinner dan terkunci saat form diproses (cegah klik ganda). */
export function SubmitButton({ children, confirmMessage, disabled, onClick, ...props }: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      onClick={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
    >
      {pending && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
