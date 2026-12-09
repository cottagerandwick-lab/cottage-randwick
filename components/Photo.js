"use client";

import { useState } from "react";

/**
 * Food photo. The real photos live in public/images/ (copied from the
 * finalized build). Until then, the orange-gradient placeholder with the
 * dish initial shows — layout and behaviour are unchanged.
 */
export default function Photo({ src, alt, initial }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="ph" data-initial={initial || "C"}>
      {!failed && (
        <img src={`/images/${src}`} alt={alt || ""} onError={() => setFailed(true)} loading="lazy" />
      )}
    </div>
  );
}
