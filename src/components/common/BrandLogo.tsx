import React from 'react';

interface BrandLogoProps {
  collapsed?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ collapsed = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gis-borderStrong bg-gis-elevated">
        <svg
          viewBox="0 0 28 28"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Multi-hop relay nodes */}
          <path
            d="M6 19L12 13L17 16L22 8"
            stroke="#8ea0b8"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="6" cy="19" r="2.2" fill="#e5484d" />
          <circle cx="12" cy="13" r="1.9" fill="#f76b15" />
          <circle cx="17" cy="16" r="1.9" fill="#8ea0b8" />
          <circle cx="22" cy="8" r="2.2" fill="#30a46c" />
        </svg>
      </div>

      {!collapsed && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold tracking-[0.14em] text-gis-text">
              HOPLINK
            </span>
          </div>
          <p className="text-[10px] font-medium tracking-[0.18em] text-gis-muted uppercase">
            Emergency Dispatch
          </p>
        </div>
      )}
    </div>
  );
};
