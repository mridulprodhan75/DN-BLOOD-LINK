// Heart containing a blood drop. Pure SVG, scalable.
export function LogoMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="DN Blood Link logo">
      <rect width="64" height="64" rx="16" fill="#b0121f" />
      <path d="M32 53C13 38.5 9 28.5 9 21.5a11.5 11.5 0 0 1 23-3 11.5 11.5 0 0 1 23 3c0 7-4 17-23 31.5z" fill="#fff" />
      <path d="M32 21c-5.500 6.500-8.500 10.500-8.500 15a8.500 8.500 0 0 0 17 0c0-4.500-3-8.500-8.500-15z" fill="#b0121f" />
      <path d="M28.500 37a3.500 3.500 0 0 0 3 3.500" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function Logo({ small }) {
  return (
    <>
      <LogoMark size={small ? 34 : 42} />
      <span>
        <b>DN Blood Link</b>
        <small>DOHAR · NAWABGANJ</small>
      </span>
    </>
  );
}
