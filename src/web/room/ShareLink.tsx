import { useRef, useState } from "react";

/** The Соба's link on a signpost plate, shared through the device's share sheet where there is one, else copied. */
export function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState<boolean>();
  const link = useRef<HTMLParagraphElement>(null);
  const canShare = typeof navigator.share === "function";

  async function share() {
    if (canShare) {
      try {
        return await navigator.share({ title: "Нова земја", text: "Дојди да играме Нова земја!", url });
      } catch (error) {
        // Closing the share sheet is not a failure; anything else falls back to copying.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // No clipboard (a page over plain http): select the link so it can be copied by hand.
      if (link.current) getSelection()?.selectAllChildren(link.current);
      setCopied(false);
    }
  }

  return (
    <div className="share">
      <p className="share-label" id="share-label">
        Испрати им го линкот на другите
      </p>
      <p className="share-url" ref={link} aria-labelledby="share-label">
        {url}
      </p>
      <button type="button" className="button" onClick={share}>
        {canShare ? "Сподели линк" : copied ? "Копирано" : "Копирај линк"}
      </button>
      <p className="share-status" aria-live="polite">
        {copied === true && "Линкот е копиран. Залепи го во порака."}
        {copied === false && "Линкот е означен: копирај го рачно."}
      </p>
    </div>
  );
}
