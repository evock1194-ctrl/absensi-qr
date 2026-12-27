"use client";

/** Tombol submit yang meminta konfirmasi browser sebelum form dikirim. */
export function ConfirmButton({
  message,
  children,
  ...props
}: { message: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
