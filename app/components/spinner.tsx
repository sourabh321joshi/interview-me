import type { ReactNode } from "react";

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin ${className}`} />;
}

export function LoadingStatus({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p role="status" className={`flex items-center gap-2 text-sm text-muted ${className}`}>
    <Spinner className="size-4 text-indigo-600" />{children}
  </p>;
}
