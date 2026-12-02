/** Something you type, shown as a key chip (the same idiom as the grid's key hints). */
export function Key({ children }: { children: string }) {
  return <kbd className="rounded-[3px] bg-foreground/[0.07] px-1 py-px font-sans text-[12px] font-semibold text-foreground">{children}</kbd>;
}
