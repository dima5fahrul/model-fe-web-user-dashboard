import { autoUpdate, computePosition, flip, offset, shift, size, type Middleware, type Placement } from "@floating-ui/dom";

// Popup placement for Select, equivalent to Radix Popper with position="popper" align="start"
// sideOffset={6} collisionPadding={12}: the same Floating UI middleware chain (offset, shift on
// the main axis, flip, size for the available-space variables, transform origin) and the same
// inline style on the data-radix-popper-content-wrapper element.

const SIDE_OFFSET = 6;
const COLLISION_PADDING = 12;

export type Placed = { side: string; align: string; style: string };

const transformOrigin: Middleware = {
  name: "transformOrigin",
  fn({ placement, rects }) {
    const [side, align = "center"] = placement.split("-");
    const x = ({ start: "0%", center: "50%", end: "100%" } as Record<string, string>)[align];
    if (side === "top") return { data: { x, y: `${rects.floating.height}px` } };
    if (side === "right") return { data: { x: "0px", y: x } };
    if (side === "left") return { data: { x: `${rects.floating.width}px`, y: x } };
    return { data: { x, y: "0px" } };
  },
};

function roundByDPR(value: number): number {
  const dpr = window.devicePixelRatio || 1;
  return Math.round(value * dpr) / dpr;
}

export const unplacedStyle = "position: fixed; left: 0px; top: 0px; transform: translate(0, -200%); min-width: max-content;";

/** Keeps `floating` positioned against `reference` until the returned cleanup runs. */
export function placePopper(reference: HTMLElement, floating: HTMLElement, content: HTMLElement, onPlaced: (placed: Placed) => void): () => void {
  const detect = { padding: COLLISION_PADDING, boundary: [] as Element[], altBoundary: false };
  const update = async () => {
    let vars = "";
    const { x, y, placement, middlewareData } = await computePosition(reference, floating, {
      strategy: "fixed",
      placement: "bottom-start" as Placement,
      middleware: [
        offset({ mainAxis: SIDE_OFFSET }),
        shift({ mainAxis: true, crossAxis: false, ...detect }),
        flip({ ...detect }),
        size({
          ...detect,
          apply({ rects, availableWidth, availableHeight }) {
            vars = ` --radix-popper-available-width: ${availableWidth}px; --radix-popper-available-height: ${availableHeight}px; --radix-popper-anchor-width: ${rects.reference.width}px; --radix-popper-anchor-height: ${rects.reference.height}px;`;
          },
        }),
        transformOrigin,
      ],
    });
    const [side, align = "center"] = placement.split("-");
    const origin = middlewareData.transformOrigin as { x: string; y: string };
    const zIndex = window.getComputedStyle(content).zIndex;
    const willChange = (window.devicePixelRatio || 1) >= 1.5 ? " will-change: transform;" : "";
    onPlaced({
      side,
      align,
      style: `position: fixed; left: 0px; top: 0px; transform: translate(${roundByDPR(x)}px, ${roundByDPR(y)}px);${willChange} min-width: max-content; --radix-popper-transform-origin: ${origin.x} ${origin.y};${zIndex && zIndex !== "auto" ? ` z-index: ${zIndex};` : ""}${vars}`,
    });
  };
  return autoUpdate(reference, floating, () => void update());
}
