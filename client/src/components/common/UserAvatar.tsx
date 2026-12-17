import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/geo';

interface UserAvatarProps {
  avatarUrl?: string | null;
  username?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, { box: string; icon: string }> = {
  xs: { box: 'h-5 w-5', icon: 'h-3 w-3' },
  sm: { box: 'h-6 w-6', icon: 'h-3.5 w-3.5' },
  md: { box: 'h-8 w-8', icon: 'h-4 w-4' },
  lg: { box: 'h-12 w-12', icon: 'h-6 w-6' },
  xl: { box: 'h-20 w-20', icon: 'h-9 w-9' },
};

export function UserAvatar({
  avatarUrl,
  username,
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const src = resolveMediaUrl(avatarUrl);
  const { box, icon } = SIZE_CLASSES[size];

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={username ?? 'Користувач'}
        onError={() => setImgError(true)}
        className={`${box} shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={username ?? 'Користувач'}
      className={`${box} flex shrink-0 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-500/15 text-indigo-300 ${className}`}
    >
      <User className={icon} />
    </div>
  );
}
