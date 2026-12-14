import { getContext, setContext } from "svelte";

// A modal <dialog> lives in the browser top layer, above everything in <body>. Popups portalled to
// <body> (the Select menu) would open behind it, so they portal into the dialog instead.
// The dialog element is bound after its children initialise, so the context holds a getter:
// call getPortalContainer() during component init and read the container lazily (e.g. in $derived).
const KEY = Symbol("portal-container");

type ContainerGetter = () => HTMLElement | null;

export function setPortalContainer(get: ContainerGetter): void {
  setContext(KEY, get);
}

export function getPortalContainer(): ContainerGetter {
  return getContext<ContainerGetter | undefined>(KEY) ?? (() => null);
}
