import type { ReactNode } from "react";
import { PanelShell } from "@/components/Work/PanelShell";

/* The shell is a layout so it stays mounted while "Next project" swaps the page inside it. */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return <PanelShell>{children}</PanelShell>;
}
