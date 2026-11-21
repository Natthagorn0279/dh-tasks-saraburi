import * as React from "react";

/** Plain text with line breaks kept; http(s) addresses (including intranet hosts) become clickable. Nothing else is interpreted. */
export function Linkified({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"']+)/g);
  return (
    <p className={className ?? "whitespace-pre-wrap break-words text-sm"}>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <React.Fragment key={i}>{part}</React.Fragment>;
        const url = part.replace(/[.,;:!?)\]]+$/, ""); // trailing punctuation belongs to the sentence
        return (
          <React.Fragment key={i}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">{url}</a>
            {part.slice(url.length)}
          </React.Fragment>
        );
      })}
    </p>
  );
}
