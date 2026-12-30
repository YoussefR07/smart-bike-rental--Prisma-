export default function BikeIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="5.5" cy="16.5" r="3.8" />
      <circle cx="18.5" cy="16.5" r="3.8" />
      <path d="M5.5 16.5 9 9h6.5l3 7.5M9 9l3.5 7.5L15.5 9M7.5 6.5h3M14.5 6.5h2l-1 2.5" />
    </svg>
  );
}
