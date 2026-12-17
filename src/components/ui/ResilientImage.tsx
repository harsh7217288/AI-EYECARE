import React, { useState } from 'react';
import { Eye } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-[#E4F3F3] text-[#094C52] p-6 text-center ${className}`}
      >
        <Eye className="w-8 h-8 opacity-75" aria-hidden="true" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-[#094C52]">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-5 space-y-3 animate-pulse"
    >
      <div className="h-4 w-1/3 bg-[#EFF3F2] rounded" />
      <div className="h-5 w-3/4 bg-[#E5ECEB] rounded" />
      <div className="h-4 w-full bg-[#EFF3F2] rounded" />
      <div className="h-4 w-2/3 bg-[#EFF3F2] rounded" />
    </div>
  );
}
