"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";

// Cuộn xuống quá ngưỡng này (px) thì hiện nút.
const SHOW_AFTER = 600;

/** Small button at the bottom-right corner that scrolls the page back to the top once the visitor has scrolled far down. */
export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button type="button" className="pub-top" aria-label="Lên đầu trang" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
      <Icon name="up" size={20} />
    </button>
  );
}
