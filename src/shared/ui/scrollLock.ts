// Page scroll lock while a popup is open, matching what Radix Select gets from react-remove-scroll:
// a counted `data-scroll-locked` attribute on <body>, one injected stylesheet that hides the page
// scrollbar and compensates its width with margin, and wheel/touch scrolling blocked outside the
// popup. The gap is measured by the first lock only, like react-remove-scroll-bar's style singleton.

const LOCK_ATTRIBUTE = "data-scroll-locked";
let style: HTMLStyleElement | null = null;

function counter(): number {
  const value = parseInt(document.body.getAttribute(LOCK_ATTRIBUTE) || "0", 10);
  return isFinite(value) ? value : 0;
}

function gapStyles(): string {
  const cs = window.getComputedStyle(document.body);
  const parse = (x: string) => parseInt(x || "", 10) || 0;
  const [left, top, right] = [parse(cs.marginLeft), parse(cs.marginTop), parse(cs.marginRight)];
  const gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth + right - left);
  const important = "!important";
  return `
  .with-scroll-bars-hidden {
   overflow: hidden ${important};
   padding-right: ${gap}px ${important};
  }
  body[${LOCK_ATTRIBUTE}] {
    overflow: hidden ${important};
    overscroll-behavior: contain;
    position: relative ${important};
    padding-left: ${left}px;
    padding-top: ${top}px;
    padding-right: ${right}px;
    margin-left:0;
    margin-top:0;
    margin-right: ${gap}px ${important};
    
  }
  
  .right-scroll-bar-position {
    right: ${gap}px ${important};
  }
  
  .width-before-scroll-bar {
    margin-right: ${gap}px ${important};
  }
  
  .right-scroll-bar-position .right-scroll-bar-position {
    right: 0 ${important};
  }
  
  .width-before-scroll-bar .width-before-scroll-bar {
    margin-right: 0 ${important};
  }
  
  body[${LOCK_ATTRIBUTE}] {
    --removed-body-scroll-bar-size: ${gap}px;
  }
`;
}

/** Locks page scroll; `inside` returns the element that may still scroll. Returns the unlock function. */
export function lockScroll(inside: () => HTMLElement | null): () => void {
  if (!style) {
    style = document.createElement("style");
    style.textContent = gapStyles();
    document.head.appendChild(style);
  }
  document.body.setAttribute(LOCK_ATTRIBUTE, String(counter() + 1));

  const block = (event: Event) => {
    if (event instanceof TouchEvent && event.touches.length > 1) return; // allow pinch zoom
    const target = event.target as Node | null;
    if (target && inside()?.contains(target)) return;
    if (event.cancelable) event.preventDefault();
  };
  document.addEventListener("wheel", block, { passive: false });
  document.addEventListener("touchmove", block, { passive: false });

  return () => {
    document.removeEventListener("wheel", block);
    document.removeEventListener("touchmove", block);
    const next = counter() - 1;
    if (next <= 0) {
      document.body.removeAttribute(LOCK_ATTRIBUTE);
      style?.remove();
      style = null;
    } else {
      document.body.setAttribute(LOCK_ATTRIBUTE, String(next));
    }
  };
}
