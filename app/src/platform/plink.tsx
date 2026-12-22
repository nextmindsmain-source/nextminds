import { useNavigate } from "@tanstack/react-router";
import type { AnchorHTMLAttributes, MouseEvent } from "react";

/**
 * A link for the module pages. Their addresses are built from the module registry at runtime, so they can't be checked against
 * the typed route list. Plain left clicks navigate inside the app; modified clicks (new tab, etc.) keep the browser's behaviour.
 */
export function PLink({ to, onClick, children, ...rest }: { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const navigate = useNavigate();
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === "_blank") return;
    e.preventDefault();
    void navigate({ href: to });
  };
  return (
    <a {...rest} href={to} onClick={go}>
      {children}
    </a>
  );
}
