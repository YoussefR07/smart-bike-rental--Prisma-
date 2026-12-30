const PATHS = {
  card: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 10h18M7 15h4" /></>,
  bell: <><path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z" /><path d="M10 20a2.2 2.2 0 0 0 4 0" /></>,
  pin: <><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
  bike: <><circle cx="5.5" cy="16.5" r="3.8" /><circle cx="18.5" cy="16.5" r="3.8" /><path d="M5.5 16.5 9 9h6.5l3 7.5M9 9l3.5 7.5L15.5 9M7.5 6.5h3M14.5 6.5h2l-1 2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  wrench: <path d="M14.5 6.5a4 4 0 0 0-5.3 5L3.5 17.2a2.1 2.1 0 0 0 3 3l5.7-5.7a4 4 0 0 0 5-5.3l-2.5 2.5-2.7-.7-.7-2.7Z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6" /></>,
  chart: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z" />,
};

export default function Icon({ name, size = 18, fill = "none" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
