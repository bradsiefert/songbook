export function SongbookMark({
  className,
}: {
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3.5 6.2c2.4-1.2 4.8-1.2 7.2.2v12.4c-2.4-1.3-4.8-1.4-7.2-.2V6.2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 6.2c-2.4-1.2-4.8-1.2-7.2.2v12.4c2.4-1.3 4.8-1.4 7.2-.2V6.2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 6.4v12.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M16.4 8.1v6.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M16.4 8.1c1.3.2 2.3.9 2.8 1.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse
        cx="14.7"
        cy="14.6"
        rx="1.7"
        ry="1.25"
        fill="currentColor"
        transform="rotate(-18 14.7 14.6)"
      />
    </svg>
  )
}
