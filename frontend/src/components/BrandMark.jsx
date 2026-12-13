import { useId } from 'react';

// Geometry traced from icons-image.jpg: an open document outline with a
// folded top-right corner, two pill lines inside, and a large check that
// overlaps the bottom-right corner and extends outside the document.
const DOC_PATH =
  'M36 8H16a6 6 0 0 0-6 6v34a6 6 0 0 0 6 6h12';
const FOLD_OUTER_PATH = 'M36 8l13 13v10';
const FOLD_INNER_PATH = 'M36 8v13h13';
const LINE_TOP_PATH = 'M20 27.5h16';
const LINE_BOTTOM_PATH = 'M20 38.5h14';
const CHECK_PATH = 'M28 46l10 9 19-23';

/**
 * BriefReady brand mark (see icons-image.jpg).
 *
 * `plain` (default) is the standalone icon used for the primary logo: the
 * mark in the theme accent teal (#48a69a dark / #2c7a70 light) on a
 * transparent background.
 * `tile` is the app-icon treatment: a white mark on a teal rounded tile.
 */
export function BrandMark({ size = 32, variant = 'plain', className = '', ...props }) {
  const rawId = useId();
  const gradientId = `briefready-tile-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const isTile = variant === 'tile';
  const stroke = isTile ? '#ffffff' : 'var(--color-accent, #2c7a70)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {isTile && (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#48a69a" />
              <stop offset="100%" stopColor="#2c7a70" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="15" fill={`url(#${gradientId})`} />
        </>
      )}

      <g
        transform={isTile ? 'translate(9 9) scale(0.71875)' : undefined}
        fill="none"
        stroke={stroke}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M36 8L49 21H36Z" fill={stroke} stroke="none" />
        <path d={DOC_PATH} />
        <path d={FOLD_OUTER_PATH} />
        <path d={FOLD_INNER_PATH} />
        <path d={LINE_TOP_PATH} />
        <path d={LINE_BOTTOM_PATH} />
        <path d={CHECK_PATH} />
      </g>
    </svg>
  );
}
