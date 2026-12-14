// English source keys are type checked. Only presentation labels are translated, never stored API values or user content.
// Split into consecutive slices to stay under the 500-line file limit.
import { messagesPart1 } from "./messages/part1";
import { messagesPart2 } from "./messages/part2";
import { messagesPart3 } from "./messages/part3";

export const messages = { ...messagesPart1, ...messagesPart2, ...messagesPart3 } as const;

export type UiMessage = keyof typeof messages;
