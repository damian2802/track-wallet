import { useState } from "react";

// Open/closed state of the slide-in sidebar on small screens (on md and up
// the sidebar is always shown and this flag is ignored by the CSS).
export function useSidebarMenu() {
  const [isOpen, setIsOpen] = useState(false);

  return { isOpen, setIsOpen };
}
