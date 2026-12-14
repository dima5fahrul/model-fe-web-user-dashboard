// Violation: an index.ts re-exporting a page (also one in a subfolder of ui/).
export { default as DemoPage } from "./ui/DemoPage.svelte";
export { default as NestedPage } from "./ui/nested/NestedPage.svelte";
