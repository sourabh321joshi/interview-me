import type { ReactNode } from "react";

export function LoadingBar({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`loading-track block h-1 overflow-hidden rounded-full bg-indigo-100 ${className}`} />;
}

export function LoadingStatus({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p role="status" className={`flex items-center gap-2.5 text-sm text-muted ${className}`}>
    <LoadingBar className="w-8 shrink-0" />{children}
  </p>;
}
