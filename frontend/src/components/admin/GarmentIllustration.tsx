export type GarmentKind = 'tee' | 'hoodie' | 'trouser' | 'overshirt' | 'cap' | 'tote';

interface GarmentIllustrationProps {
  kind: GarmentKind;
  colorHex?: string;
  className?: string;
  outlineOnly?: boolean;
}

export function inferGarmentKind(nameOrCategory: string): GarmentKind {
  const lower = nameOrCategory.toLowerCase();
  if (lower.includes('hoodie') || lower.includes('fleece')) return 'hoodie';
  if (lower.includes('trouser') || lower.includes('pant') || lower.includes('cargo')) return 'trouser';
  if (lower.includes('overshirt') || lower.includes('shirt') && !lower.includes('t-shirt')) return 'overshirt';
  if (lower.includes('cap') || lower.includes('hat')) return 'cap';
  if (lower.includes('tote') || lower.includes('bag')) return 'tote';
  return 'tee';
}

export function GarmentIllustration({
  kind,
  colorHex = '#D9D5CC',
  className = 'w-7 h-7',
  outlineOnly = false,
}: GarmentIllustrationProps) {
  const fill = outlineOnly ? 'none' : colorHex;
  const stroke = outlineOnly ? '#B8B3A8' : 'rgba(20, 20, 20, 0.22)';
  const strokeWidth = outlineOnly ? 1.5 : 1.25;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {kind === 'tee' && (
        <>
          <path
            d="M20 12L10 20L15 29L21 25V52H43V25L49 29L54 20L44 12H38C36.8 15.6 34.6 17.2 32 17.2C29.4 17.2 27.2 15.6 26 12H20Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path d="M25 47H39" stroke={stroke} strokeWidth={1.1} strokeLinecap="round" />
        </>
      )}

      {kind === 'hoodie' && (
        <>
          <path
            d="M23 11C23 11 26 8 32 8C38 8 41 11 41 11L44 16L54 24L50 38L44 36V53H20V36L14 38L10 24L20 16L23 11Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M25 38H39L41 47H23L25 38Z"
            stroke={stroke}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        </>
      )}

      {kind === 'trouser' && (
        <path
          d="M20 10H44L46 54H35L32 28L29 54H18L20 10Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      )}

      {kind === 'overshirt' && (
        <>
          <path
            d="M22 10L10 19L12 46L19 45L20 26V53H44V26L45 45L52 46L54 19L42 10L36 14L32 17L28 14L22 10Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path d="M32 17V53" stroke={stroke} strokeWidth={1.1} />
          <rect x="23" y="25" width="6" height="7" stroke={stroke} strokeWidth={1.1} />
          <rect x="35" y="25" width="6" height="7" stroke={stroke} strokeWidth={1.1} />
        </>
      )}

      {kind === 'cap' && (
        <>
          <path
            d="M16 38C16 25 23 18 32 18C41 18 48 25 48 38H16Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M12 40C20 37 44 37 52 40C47 44 17 44 12 40Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        </>
      )}

      {kind === 'tote' && (
        <>
          <path
            d="M24 22V16C24 12.7 27.6 10 32 10C36.4 10 40 12.7 40 16V22"
            stroke={stroke}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <path
            d="M17 22H47L45 53H19L17 22Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}
