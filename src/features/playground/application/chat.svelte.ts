// The playground conversation: the thread, the request in flight and its error.
import { markCacheStale } from "../../../shared/application/queryClient";
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import { locale } from "../../../shared/i18n/locale.svelte";
import { apiChatStream, PROFILE_PATH } from "../data/chat";
import type { MeProfile } from "../../../shared/domain/me";
import { chatRequest, type Routed, type Turn } from "../domain/chat";

// The avatar of the user's turns shows the first letter of their name.
export const createProfile = (): ApiResource<MeProfile> => createApiResource<MeProfile>(() => PROFILE_PATH);

export interface Chat {
  readonly thread: Turn[];
  readonly busy: boolean;
  readonly error: string | null; // an error code (or a plain message), shown through feedback()
  send(model: string, msg: string): Promise<void>;
  abort(): void;
}

export function createChat(stream = apiChatStream): Chat {
  let thread = $state<Turn[]>([]);
  let busy = $state(false);
  let error = $state<string | null>(null);
  let ctrl: AbortController | null = null;
  const patchLast = (patch: (m: Turn) => Turn) => { thread = thread.map((m, i) => (i === thread.length - 1 ? patch(m) : m)); };

  return {
    get thread() { return thread; },
    get busy() { return busy; },
    get error() { return error; },
    abort() { ctrl?.abort(); },
    async send(model, msg) {
      const history: Turn[] = [...thread, { role: "user", text: msg }];
      thread = [...history, { role: "bot", text: "" }];
      error = null;
      busy = true;
      const c = new AbortController();
      ctrl = c;
      let got = false;
      try {
        await stream(chatRequest(model, history), (piece) => {
          got = true;
          patchLast((m) => ({ ...m, text: m.text + piece }));
        }, c.signal, (routed: Routed) => patchLast((m) => ({ ...m, routed })));
        if (!got) patchLast((m) => ({ ...m, text: locale.ui("The model returned no text. Try again or pick another model.") }));
      } catch (err) {
        if (c.signal.aborted) return;
        error = err instanceof ApiError ? err.code : "Could not connect. Try again.";
        const last = thread[thread.length - 1];
        if (last?.role === "bot" && !last.text) thread = thread.slice(0, -1);
      } finally {
        busy = false;
        markCacheStale(); // the reply spent balance: cached balance/usage reads are outdated
      }
    },
  };
}
