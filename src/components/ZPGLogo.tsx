import React from 'react';

interface ZPGLogoProps {
  className?: string;
}

/**
 * Easy-to-replace ZPG logo mark. Swap this SVG or point an <img> here
 * whenever you drop in your custom brand icon.
 */
export function ZPGLogo({ className = 'w-9 h-9' }: ZPGLogoProps) {
  return (
    <div
      className={`${className} rounded-xl zpg-blue-gradient flex items-center justify-center shadow-sm shadow-blue-900/20 shrink-0 select-none`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-5 h-5"
      >
        <path
          d="M9 11.5H27L13.5 24.5H27"
          stroke="white"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9 24.5H15.5"
          stroke="#93C5FD"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

interface ProfileAvatarProps {
  name: string;
  avatarDataUrl: string | null;
  size?: 'sm' | 'md' | 'lg';
  onTap?: () => void;
  className?: string;
}

export function ProfileAvatar({
  name,
  avatarDataUrl,
  size = 'md',
  onTap,
  className = '',
}: ProfileAvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 text-sm'
      : size === 'lg'
        ? 'w-16 h-16 text-xl'
        : 'w-12 h-12 text-base';

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'Z';

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label="Profile avatar"
      className={`${sizeClass} ${className} rounded-full overflow-hidden flex items-center justify-center font-semibold shrink-0 transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2`}
    >
      {avatarDataUrl ? (
        <img
          src={avatarDataUrl}
          alt={`${name} profile logo`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="w-full h-full zpg-blue-gradient text-white flex items-center justify-center">
          {initials}
        </span>
      )}
    </button>
  );
}
