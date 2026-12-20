import { useEffect } from "react";

import { siteConfig } from "@/config/site";

function setMeta(selector: string, content: string) {
  document.head.querySelector<HTMLMetaElement>(selector)?.setAttribute("content", content);
}

/** Updates the page <title> and the description / Open Graph tags defined in index.html. */
export function Seo({ title, description = siteConfig.description }: { title: string; description?: string }) {
  useEffect(() => {
    document.title = title;
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', siteConfig.url + window.location.pathname);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);
  }, [title, description]);
  return null;
}
