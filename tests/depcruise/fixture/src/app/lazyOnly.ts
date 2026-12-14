// Violation: only routes.ts may import a page, even lazily.
export const page = () => import("../features/demo/ui/DemoPage.svelte");
