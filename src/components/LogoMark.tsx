interface LogoMarkProps {
  size?: 'sm' | 'lg';
}

export function LogoMark({ size = 'lg' }: LogoMarkProps) {
  const isSmall = size === 'sm';

  return (
    <div className="relative flex items-center justify-center select-none shrink-0">
      {!isSmall && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full opacity-55 blur-2xl"
          style={{
            background:
              'radial-gradient(circle at 30% 30%, rgba(62, 182, 196, 0.25), rgba(234, 40, 76, 0.22) 65%, transparent 80%)',
          }}
        />
      )}
      <svg
        viewBox="0 0 120 120"
        className={
          isSmall
            ? 'relative h-8 w-8'
            : 'relative h-28 w-28 sm:h-32 sm:w-32 drop-shadow-[0_14px_34px_rgba(0,0,0,0.65)]'
        }
        role="img"
        aria-label="Elijah Logo"
      >
        <defs>
          <linearGradient id="elijahLogoGradient" x1="16%" y1="14%" x2="84%" y2="86%">
            <stop offset="0%" stopColor="#3BB3C3" />
            <stop offset="48%" stopColor="#A93C73" />
            <stop offset="100%" stopColor="#EA284C" />
          </linearGradient>
          <linearGradient id="elijahRingStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.16)" />
          </linearGradient>
        </defs>

        <circle
          cx="60"
          cy="60"
          r="55"
          fill="url(#elijahLogoGradient)"
          stroke="url(#elijahRingStroke)"
          strokeWidth={isSmall ? '4' : '2.5'}
        />

        <path
          d="M50.5 41.8C50.5 39.4 53.1 37.9 55.2 39.1L79.6 53.3C81.7 54.5 81.7 57.5 79.6 58.7L55.2 72.9C53.1 74.1 50.5 72.6 50.5 70.2V41.8Z"
          transform="translate(0, 4)"
          fill="#E2E5E9"
          fillOpacity="0.92"
        />
      </svg>
    </div>
  );
}
