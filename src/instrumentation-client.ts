import { announceNavigation } from "@/lib/navigation";

/** Called by Next.js as each page change begins. The loading screen listens for it (see components/RouteLoader). */
export function onRouterTransitionStart(url: string) {
  announceNavigation(url);
}
