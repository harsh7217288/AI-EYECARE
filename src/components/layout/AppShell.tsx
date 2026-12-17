import React from 'react';
import {
  ChevronLeft,
  Eye,
  Home,
  MapPin,
  ScanEye,
  User,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ASSET_IMAGES } from '../../data/mockData';
import { useEyeCare } from '../../context/EyeCareContext';

interface AppShellProps {
  children: React.ReactNode;
  mobileTitle?: string;
  hideBottomNav?: boolean;
  backTo?: string;
}

function BrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#0D636A]"
    >
      <path
        d="M2.5 12C4.8 7.6 8.2 5.5 12 5.5C15.8 5.5 19.2 7.6 21.5 12C19.2 16.4 15.8 18.5 12 18.5C8.2 18.5 4.8 16.4 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function AppShell({
  children,
  mobileTitle,
  hideBottomNav = false,
  backTo,
}: AppShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profile } = useEyeCare();

  const initials = profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  const desktopLinks = [
    { to: '/', label: 'Overview', exact: true },
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/screening', label: 'Screening' },
    { to: '/clinics', label: 'Clinics' },
    { to: '/profile', label: 'Profile' },
  ];

  const mobileTabs = [
    { to: '/dashboard', label: 'Home', icon: Home, match: ['/dashboard', '/ipd', '/color-vision'] },
    { to: '/screening', label: 'Screening', icon: ScanEye, match: ['/screening'] },
    { to: '/clinics', label: 'Clinics', icon: MapPin, match: ['/clinics'] },
    { to: '/profile', label: 'Profile', icon: User, match: ['/profile'] },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F8F7] text-[#10242A]">
      {/* Desktop Top Navigation — 3-Zone Contract */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DDE5E4]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-[#10242A] whitespace-nowrap shrink-0"
          >
            <BrandMark />
            <span>EyeCare AI</span>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-6">
            {desktopLinks.map((item) => {
              const active = item.exact
                ? pathname === item.to
                : pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#0D636A] border-[#0D636A]'
                      : 'text-[#4A5E64] border-transparent hover:text-[#10242A]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="shrink-0">
            <Link
              to="/screening"
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#0D636A] text-white text-sm font-medium hover:bg-[#094C52] transition-colors whitespace-nowrap shrink-0"
            >
              Start Eye Screening
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Compact Sticky Top Bar (< md, 52px height) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DDE5E4] pt-safe">
        <div className="h-[52px] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {backTo ? (
              <button
                type="button"
                onClick={() => navigate(backTo)}
                aria-label="Go back"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#10242A] hover:bg-[#EFF3F2] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            ) : (
              <Link
                to="/"
                className="flex items-center gap-2 text-base font-semibold tracking-tight text-[#10242A] whitespace-nowrap shrink-0"
              >
                <BrandMark />
                <span>EyeCare AI</span>
              </Link>
            )}
            {mobileTitle && (
              <span className="text-[15px] font-semibold text-[#10242A] truncate">
                {mobileTitle}
              </span>
            )}
          </div>

          {pathname === '/' ? (
            <Link
              to="/dashboard"
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E4F3F3] text-[#094C52] text-xs font-semibold inline-flex items-center whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              to="/profile"
              aria-label="Patient profile"
              className="w-9 h-9 rounded-full overflow-hidden border border-[#DDE5E4] bg-[#E4F3F3] flex items-center justify-center text-xs font-semibold text-[#094C52] shrink-0"
            >
              {profile.isDemoData ? (
                <img
                  src={ASSET_IMAGES.patientAvatar}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials || <Eye className="w-4 h-4" />}</span>
              )}
            </Link>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`flex-1 w-full ${
          hideBottomNav ? 'pb-6 md:pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        {children}
      </main>

      {/* Fixed Mobile Bottom Navigation (< md, 4 destinations) */}
      {!hideBottomNav && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DDE5E4] pb-safe"
        >
          <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
            {mobileTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.match.some(
                (m) => pathname === m || pathname.startsWith(`${m}/`)
              );
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors relative ${
                    isActive
                      ? 'text-[#0D636A]'
                      : 'text-[#4A5E64] hover:text-[#10242A]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-[#0D636A] rounded-b-full"
                    />
                  )}
                  <Icon
                    className={`w-[22px] h-[22px] ${
                      isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="leading-none whitespace-nowrap">{tab.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
