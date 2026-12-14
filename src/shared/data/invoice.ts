import { apiBlob } from "./apiClient";

// View opens the invoice PDF in a new tab, download saves it. The tab is opened first, inside the
// click, so pop-up blockers allow it. Errors are thrown to the caller.
export async function openInvoice(path: string, download: boolean): Promise<void> {
  const tab = download ? null : window.open("", "_blank");
  try {
    const { blob, filename } = await apiBlob(path);
    const url = URL.createObjectURL(blob);
    if (download) {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else if (tab) {
      tab.location.href = url;
    } else {
      window.location.href = url; // the browser blocked the new tab: show it here instead
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}
