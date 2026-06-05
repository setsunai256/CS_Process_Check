type IconProps = { size?: number; className?: string };

function base({ size = 20, className }: IconProps) {
  return { width: size, height: size, className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2 };
}

export function IconHome(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}

export function IconClipboard(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

export function IconAward(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <circle cx="12" cy="8" r="5" />
      <path d="M8.5 14 6 22l6-3 6 3-2.5-8" />
    </svg>
  );
}

export function IconInfo(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

export function IconUsers(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function IconChevronRight(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function IconChevronDown(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function IconSearch(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function IconMoon(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export function IconSun(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}

export function IconGlobe(p: IconProps) {
  const s = base(p);
  return (
    <svg {...s}>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10zM12 2v20" />
    </svg>
  );
}
