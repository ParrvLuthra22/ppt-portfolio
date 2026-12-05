"use client";
import { Analytics } from "@vercel/analytics/next";
import { useEffect } from "react";
import { analytics, contactChannel } from "./events";

/**
 * Vercel Web Analytics (page views, no cookies) plus contact_click: one
 * listener for every contact link on the site, in the film, the text
 * version and the project pages, marked with data-contact.
 */
export function SiteAnalytics() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[data-contact]") : null;
      if (!a) return;
      const from = document.documentElement.dataset.mode === "lite" ? "text" : location.pathname.startsWith("/work/") ? "project" : "film";
      analytics.contactClick(contactChannel(a.href), from);
    };
    // capture: the film's own click handlers stop some events from bubbling
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  // the script is served by Vercel itself (/_vercel/insights): elsewhere it would 404
  // On the Hobby plan only page views reach the dashboard; the custom track() events are sent but not shown.
  return process.env.NEXT_PUBLIC_VERCEL_ENV ? <Analytics /> : null;
}
