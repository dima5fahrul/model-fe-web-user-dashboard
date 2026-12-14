// Violation: eager page imports next to the lazy ones (the T6 bug), also for a page in a subfolder of ui/.
import DemoPage from "../features/demo/ui/DemoPage.svelte";
import NestedPage from "../features/demo/ui/nested/NestedPage.svelte";

export const routes = {
  "/eager": DemoPage,
  "/lazy": () => import("../features/demo/ui/DemoPage.svelte"),
  "/nested": NestedPage,
};
