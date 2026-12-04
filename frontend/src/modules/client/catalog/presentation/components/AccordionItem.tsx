import { useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';

interface AccordionItemProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function AccordionItem({ title, defaultOpen = false, children }: AccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-[#E2DFD8] last:border-b">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
      >
        <span className="text-[12px] font-medium text-[#141414] group-hover:opacity-75 transition-opacity">
          {title}
        </span>
        <span className="text-[#141414] shrink-0">
          {open ? (
            <X className="w-3.5 h-3.5" strokeWidth={1.6} />
          ) : (
            <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />
          )}
        </span>
      </button>

      {open && (
        <div className="pb-4 text-[12px] leading-relaxed text-[#73706A]">{children}</div>
      )}
    </div>
  );
}
