// Violation: an eager page import next to the lazy one (the T6 bug).
import DemoPage from "../features/demo/ui/DemoPage.svelte";

export const routes = { "/eager": DemoPage, "/lazy": () => import("../features/demo/ui/DemoPage.svelte") };
