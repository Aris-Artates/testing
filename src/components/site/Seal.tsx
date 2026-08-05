/** Placeholder council seal — swap for the official raster/SVG seal when available. */
export default function Seal({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Regional Development Council VIII seal"
    >
      <circle cx="32" cy="32" r="31" fill="#0b3a6f" />
      <circle
        cx="32"
        cy="32"
        r="26.5"
        fill="none"
        stroke="#f5b301"
        strokeWidth="1.6"
      />
      <path
        d="M32 13 L37.2 25.4 L50.5 26.5 L40.4 35.2 L43.5 48.2 L32 41.3 L20.5 48.2 L23.6 35.2 L13.5 26.5 L26.8 25.4 Z"
        fill="#f5b301"
      />
      <text
        x="32"
        y="59"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        fill="#ffffff"
        fontFamily="system-ui, sans-serif"
      >
        RDC VIII
      </text>
    </svg>
  );
}
