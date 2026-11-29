import { X } from 'lucide-react';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const SIZE_ROWS = [
  { size: 'XS', chest: '108 cm', length: '68 cm', shoulder: '50 cm' },
  { size: 'S', chest: '114 cm', length: '70 cm', shoulder: '52 cm' },
  { size: 'M', chest: '120 cm', length: '72 cm', shoulder: '54 cm' },
  { size: 'L', chest: '126 cm', length: '74 cm', shoulder: '56 cm' },
  { size: 'XL', chest: '132 cm', length: '76 cm', shoulder: '58 cm' },
];

export function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size guide"
    >
      <div className="fixed inset-0 bg-[#141414]/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-[#F5F3EE] border border-[#E2DFD8] p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2DFD8]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A]">
              Fit &amp; measurements
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141414] mt-1">
              Size guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#73706A] hover:text-[#141414] cursor-pointer"
            aria-label="Close size guide"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        <p className="text-[12px] text-[#73706A] leading-relaxed mt-4 mb-5">
          All VAYRO pieces are cut with a considered, relaxed silhouette. Take your usual size for
          our signature drape, or size down for a closer fit.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[#E2DFD8] text-[10px] uppercase tracking-[0.12em] text-[#73706A]">
                <th className="py-2.5 font-medium">Size</th>
                <th className="py-2.5 font-medium">Chest</th>
                <th className="py-2.5 font-medium">Length</th>
                <th className="py-2.5 font-medium">Shoulder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD8] text-[#141414]">
              {SIZE_ROWS.map((row) => (
                <tr key={row.size}>
                  <td className="py-2.5 font-medium">{row.size}</td>
                  <td className="py-2.5 text-[#73706A]">{row.chest}</td>
                  <td className="py-2.5 text-[#73706A]">{row.length}</td>
                  <td className="py-2.5 text-[#73706A]">{row.shoulder}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
