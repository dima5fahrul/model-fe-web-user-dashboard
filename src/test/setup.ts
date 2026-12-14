// jsdom has no IntersectionObserver; sv-router uses it to preload links that scroll into view.
class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
globalThis.IntersectionObserver ??= NoopIntersectionObserver as unknown as typeof IntersectionObserver;

// jsdom does not implement scrolling; sv-router scrolls to the top after each navigation.
if (typeof window !== "undefined") window.scrollTo = () => {};
