// Crop badge icons (from the reference design), keyed by crop.badge.
const G = "#84B547";

export const CROP_ICONS = {
  cucumber: (
    <>
      <path fill={G} d="M8 34 L32 10 A8 8 0 0 1 44 22 L20 46 A8 8 0 0 1 8 34Z" />
      <path d="M16 36 L34 18 M21 41 L39 23" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
    </>
  ),
  tomato: (
    <>
      <path fill={G} d="M24 12 A16 16 0 1 0 24 44 A16 16 0 1 0 24 12Z" />
      <path d="M15 15 L24 21 L33 15 M24 21 V10" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  pepper: (
    <>
      <path fill={G} d="M16 17 C6 22 8 40 22 46 C36 40 40 22 31 17 C29 13 18 13 16 17Z" />
      <path fill={G} d="M22 5 H26 V14 H22Z" />
      <path d="M15 26 C14 31 16 36 19 39" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </>
  ),
  melon: (
    <>
      <path fill={G} d="M24 8 A17 17 0 1 0 24 42 A17 17 0 1 0 24 8Z" />
      <path d="M24 8 V42 M11 17 C19 24 29 24 37 17 M11 33 C19 26 29 26 37 33" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
    </>
  ),
  squash: (
    <>
      <path fill={G} d="M5 32 C5 20 32 6 43 12 C47 22 26 44 15 42 C9 41 5 37 5 32Z" />
      <path d="M12 34 C20 28 30 21 37 17" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </>
  ),
};

export function CropIcon({ badge, size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {CROP_ICONS[badge] || CROP_ICONS.cucumber}
    </svg>
  );
}
