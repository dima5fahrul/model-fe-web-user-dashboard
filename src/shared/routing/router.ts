// The app's router. Vite's BASE_URL ends with a slash ('/' in dev, '/app/' in build), but
// sv-router matches by slicing the base off the pathname, so it needs '/app' (and no base at all for '/').
import { createRouter } from "sv-router";
import { routes } from "../../app/routes";

export const routerBase = import.meta.env.BASE_URL.replace(/\/+$/, "");

export const router = createRouter(routes, { base: routerBase });
export const { p, navigate, isActive, route } = router;
