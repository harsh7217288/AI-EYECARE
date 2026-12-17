import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ClinicMapPanel } from '../components/clinics/ClinicMapPanel';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { SkeletonCard } from '../components/ui/ResilientImage';
import { useEyeCare } from '../context/EyeCareContext';
import {
  buildClinicSearchKey,
  ClinicSearchParams,
  ClinicServiceError,
  fetchEyeClinics,
} from '../services/clinicService';
import { ClinicCategoryFilter, ClinicResult } from '../types/eyecare';

type LocationState =
  | 'idle'
  | 'requesting_gps'
  | 'gps_ready'
  | 'gps_denied'
  | 'gps_unavailable'
  | 'manual_ready';

export default function ClinicFinderPage() {
  const { profile } = useEyeCare();
  const [searchParams] = useSearchParams();

  const initialCategory: ClinicCategoryFilter =
    searchParams.get('filter') === 'emergency' ? 'eye_hospital' : 'all';

  const defaultProfileQuery = [profile.city, profile.pincode]
    .filter(Boolean)
    .join(' ');

  const [manualInput, setManualInput] = useState<string>(defaultProfileQuery);
  const [category, setCategory] = useState<ClinicCategoryFilter>(initialCategory);
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(false);

  const [locationState, setLocationState] = useState<LocationState>('idle');
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);
  const [locationNotice, setLocationNotice] = useState<string>('');
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [activeQueryText, setActiveQueryText] = useState<string>('');

  const [clinics, setClinics] = useState<ClinicResult[]>([]);
  const [searchOrigin, setSearchOrigin] = useState<{
    lat: number;
    lng: number;
    label?: string;
    source: 'device_gps' | 'geocoded_query';
  }>();
  const [queryLabel, setQueryLabel] = useState<string>('');
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<{
    message: string;
    isNetworkError: boolean;
    code?: string;
  } | null>(null);

  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [expandedDetailsIds, setExpandedDetailsIds] = useState<Record<string, boolean>>({});
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  const lastSearchedKeyRef = useRef<string | null>(null);
  const failedKeyRef = useRef<string | null>(null);
  const requestIdRef = useRef<number>(0);

  const runClinicSearch = useCallback(
    async (params: ClinicSearchParams, options?: { force?: boolean }) => {
      const key = buildClinicSearchKey(params);
      if (!options?.force) {
        if (lastSearchedKeyRef.current === key || failedKeyRef.current === key) {
          return;
        }
      }

      const requestId = ++requestIdRef.current;
      setLoading(true);
      setSearchError(null);

      try {
        const res = await fetchEyeClinics(params);
        if (requestId !== requestIdRef.current) return;

        lastSearchedKeyRef.current = key;
        failedKeyRef.current = null;
        setHasSearched(true);
        setClinics(res.clinics);
        setSearchOrigin(res.searchOrigin);
        setQueryLabel(res.queryLabel);
        setSelectedClinicId(res.clinics[0]?.id ?? null);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        failedKeyRef.current = key;
        setHasSearched(true);
        setClinics([]);

        if (err instanceof ClinicServiceError) {
          setSearchError({
            message: err.message,
            isNetworkError: err.isNetworkError,
            code: err.code,
          });
        } else {
          setSearchError({
            message: 'Unable to complete eye-clinic search right now.',
            isNetworkError: false,
          });
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  // Re-run search automatically ONLY when category or openNow filter changes after user already triggered a search
  useEffect(() => {
    if (!hasSearched) return;
    if (activeCoords) {
      void runClinicSearch({
        lat: activeCoords.lat,
        lng: activeCoords.lng,
        category,
        openNow: openNowOnly,
      });
    } else if (activeQueryText) {
      void runClinicSearch({
        locationQuery: activeQueryText,
        category,
        openNow: openNowOnly,
      });
    }
  }, [category, openNowOnly, hasSearched, activeCoords, activeQueryText, runClinicSearch]);

  const handleUseCurrentLocation = () => {
    if (permissionDenied) {
      setLocationNotice(
        'Location access was denied. Enable location in your browser site settings or enter your city/pincode manually below.'
      );
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationState('gps_unavailable');
      setLocationNotice(
        'Browser geolocation is unavailable on this device. Please enter your city or pincode manually.'
      );
      return;
    }

    setLocationState('requesting_gps');
    setLocationNotice('');
    setSearchError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setActiveCoords(coords);
        setActiveQueryText('');
        setLocationState('gps_ready');
        setLocationNotice(
          'Using your current device location. Distances shown are approximate straight-line estimates.'
        );
        void runClinicSearch(
          {
            lat: coords.lat,
            lng: coords.lng,
            category,
            openNow: openNowOnly,
          },
          { force: true }
        );
      },
      (geoError) => {
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setPermissionDenied(true);
          setLocationState('gps_denied');
          setLocationNotice(
            'Location permission was denied. You can search manually by city or pincode below, or enable Location permission in your browser site settings and reload.'
          );
        } else {
          setLocationState('gps_unavailable');
          setLocationNotice(
            'Current device location could not be determined. Enter your city or pincode manually below.'
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  };

  const handleManualSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) {
      setLocationNotice('Please enter a city, neighborhood, or postal/pincode to search.');
      return;
    }

    setActiveCoords(null);
    setActiveQueryText(cleaned);
    setLocationState('manual_ready');
    setLocationNotice('');

    void runClinicSearch(
      {
        locationQuery: cleaned,
        category,
        openNow: openNowOnly,
      },
      { force: true }
    );
  };

  const handleRetryLastSearch = () => {
    failedKeyRef.current = null;
    if (activeCoords) {
      void runClinicSearch(
        {
          lat: activeCoords.lat,
          lng: activeCoords.lng,
          category,
          openNow: openNowOnly,
        },
        { force: true }
      );
    } else if (activeQueryText) {
      void runClinicSearch(
        {
          locationQuery: activeQueryText,
          category,
          openNow: openNowOnly,
        },
        { force: true }
      );
    }
  };

  const toggleDetails = (id: string) => {
    setExpandedDetailsIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const categoryButtons: Array<{ id: ClinicCategoryFilter; label: string }> = [
    { id: 'all', label: 'All Eye Care' },
    { id: 'eye_hospital', label: 'Eye Hospitals' },
    { id: 'ophthalmology', label: 'Ophthalmology' },
    { id: 'optometry', label: 'Optometrists' },
  ];

  return (
    <AppShell mobileTitle="Find Eye Care">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        {/* Header */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5E64]">
            <span className="font-semibold text-[#0D636A]">Care Navigation</span>
            <span aria-hidden="true">·</span>
            <span>Live Google Maps Platform directory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A]">
            Find Eye Care Near You
          </h1>
          <p className="text-sm text-[#4A5E64] max-w-2xl">
            Discover eye-care professionals and hospitals around your location. Choose your
            current location or enter a city or pincode manually.
          </p>
        </div>

        {/* Two Explicit Location Options + Category Filters */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* Option 1: Use Current Location */}
            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <Button
                variant={activeCoords ? 'primary' : 'secondary'}
                iconLeft={<LocateFixed className="w-4 h-4" />}
                onClick={handleUseCurrentLocation}
                loading={locationState === 'requesting_gps'}
                disabled={permissionDenied}
                className="w-full min-h-[46px]"
              >
                {activeCoords ? 'Refresh Current Location' : 'Use my current location'}
              </Button>
            </div>

            {/* Option 2: Manual City or Pincode */}
            <form
              onSubmit={handleManualSearch}
              className="lg:col-span-8 flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#697C82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="clinic-manual-location" className="sr-only">
                  Enter city or pincode manually
                </label>
                <input
                  id="clinic-manual-location"
                  type="search"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Enter city or pincode manually (e.g. Bengaluru 560038)…"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-[15px] bg-[#F7F8F7] border border-[#DDE5E4] rounded-xl text-[#10242A] placeholder:text-[#697C82] focus:bg-white focus:border-[#0D636A] focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={loading && !activeCoords}
                className="w-full sm:w-auto min-h-[46px]"
              >
                Search Location
              </Button>
            </form>
          </div>

          {/* Permission / Location Notice */}
          {locationNotice && (
            <div
              role="status"
              className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                locationState === 'gps_denied' || locationState === 'gps_unavailable'
                  ? 'bg-[#FDF4E5] border border-[#E8CD9A] text-[#3B2608]'
                  : 'bg-[#E4F3F3] text-[#094C52]'
              }`}
            >
              <p>{locationNotice}</p>
              {permissionDenied && (
                <p className="mt-1 text-[11px] text-[#6A4107]">
                  How to re-enable later: click the lock/settings icon in your browser
                  address bar, set Location to Allow, and refresh the page.
                </p>
              )}
            </div>
          )}

          {/* Category Filters + Open Now */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
              {categoryButtons.map((btn) => {
                const active = category === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setCategory(btn.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0D636A] text-white'
                        : 'bg-[#EFF3F2] text-[#4A5E64] hover:text-[#10242A]'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOpenNowOnly((prev) => !prev)}
              aria-pressed={openNowOnly}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                openNowOnly
                  ? 'bg-[#EAF5EF] border-[#1D7A56] text-[#1D7A56]'
                  : 'bg-white border-[#DDE5E4] text-[#4A5E64] hover:text-[#10242A]'
              }`}
            >
              {openNowOnly ? 'Open now filter: On' : 'Open now only'}
            </button>
          </div>
        </section>

        {/* Initial Prompt Before First Explicit User Location Action */}
        {!hasSearched && !loading && (
          <section className="bg-white border border-[#DDE5E4] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center mx-auto">
              <MapPin className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h2 className="text-lg font-semibold text-[#10242A]">
                Choose how you want to search
              </h2>
              <p className="text-sm text-[#4A5E64] leading-relaxed">
                We only access your device location when you click{' '}
                <strong className="font-medium text-[#10242A]">
                  Use my current location
                </strong>
                . Or search directly with your city or pincode
                {defaultProfileQuery ? ` (${defaultProfileQuery})` : ''}.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
              {!permissionDenied && (
                <Button
                  variant="secondary"
                  iconLeft={<LocateFixed className="w-4 h-4" />}
                  onClick={handleUseCurrentLocation}
                >
                  Use my current location
                </Button>
              )}
              {defaultProfileQuery && (
                <Button
                  iconLeft={<Search className="w-4 h-4" />}
                  onClick={() => {
                    setManualInput(defaultProfileQuery);
                    setActiveCoords(null);
                    setActiveQueryText(defaultProfileQuery);
                    setLocationState('manual_ready');
                    void runClinicSearch(
                      {
                        locationQuery: defaultProfileQuery,
                        category,
                        openNow: openNowOnly,
                      },
                      { force: true }
                    );
                  }}
                >
                  Search around {defaultProfileQuery}
                </Button>
              )}
            </div>
          </section>
        )}

        {/* Active Results & Map Section */}
        {(hasSearched || loading) && (
          <>
            {/* Mobile List / Map View Switcher (< lg) */}
            <div className="lg:hidden flex items-center justify-between gap-3 bg-white border border-[#DDE5E4] rounded-xl p-1.5">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  mobileView === 'list'
                    ? 'bg-[#0D636A] text-white'
                    : 'text-[#4A5E64] hover:text-[#10242A]'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" />
                <span>Clinic List ({clinics.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  mobileView === 'map'
                    ? 'bg-[#0D636A] text-white'
                    : 'text-[#4A5E64] hover:text-[#10242A]'
                }`}
              >
                <MapIcon className="w-4 h-4" aria-hidden="true" />
                <span>Map View</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Clinic Results Column */}
              <section
                className={`lg:col-span-7 space-y-3.5 ${
                  mobileView === 'map' ? 'hidden lg:block' : 'block'
                }`}
              >
                {hasSearched && !loading && !searchError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5E64] px-0.5">
                    <span>
                      Showing <strong className="text-[#10242A]">{clinics.length}</strong>{' '}
                      result{clinics.length === 1 ? '' : 's'} for{' '}
                      <strong className="text-[#10242A]">{queryLabel}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleRetryLastSearch}
                      className="inline-flex items-center gap-1 font-medium text-[#0D636A] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Search again</span>
                    </button>
                  </div>
                )}

                {loading ? (
                  <>
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </>
                ) : searchError ? (
                  <div className="bg-white border border-[#E8C0BC] rounded-2xl p-6 sm:p-8 text-center space-y-3">
                    <AlertCircle
                      className="w-8 h-8 text-[#C62828] mx-auto"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold text-[#10242A]">
                      {searchError.isNetworkError
                        ? 'Connection error during clinic search'
                        : 'Clinic search could not be completed'}
                    </h2>
                    <p className="text-sm text-[#4A5E64] max-w-md mx-auto">
                      {searchError.message}
                    </p>
                    <div className="pt-1 flex justify-center gap-2.5">
                      <Button
                        variant="secondary"
                        iconLeft={<RefreshCw className="w-4 h-4" />}
                        onClick={handleRetryLastSearch}
                      >
                        Try Again
                      </Button>
                    </div>
                  </div>
                ) : clinics.length === 0 ? (
                  <div className="bg-white border border-[#DDE5E4] rounded-2xl p-6 sm:p-8 text-center space-y-3">
                    <AlertCircle
                      className="w-8 h-8 text-[#697C82] mx-auto"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold text-[#10242A]">
                      No eye-care facilities matched this search
                    </h2>
                    <p className="text-sm text-[#4A5E64] max-w-md mx-auto">
                      {openNowOnly
                        ? 'Try turning off the "Open now only" filter or switching to All Eye Care.'
                        : 'Try entering a broader city name or nearby postal code.'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                      {openNowOnly && (
                        <Button
                          variant="secondary"
                          onClick={() => setOpenNowOnly(false)}
                        >
                          Show All Hours
                        </Button>
                      )}
                      {category !== 'all' && (
                        <Button
                          variant="outline"
                          onClick={() => setCategory('all')}
                        >
                          Search All Eye Care
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-[11px] text-[#697C82] px-0.5">
                      Listings are ordered by straight-line proximity when available. Nearest
                      does not imply highest clinical suitability — confirm specialist care
                      with the facility directly.
                    </p>

                    {clinics.map((clinic) => {
                      const isSelected = selectedClinicId === clinic.id;
                      const isExpanded = Boolean(expandedDetailsIds[clinic.id]);

                      return (
                        <article
                          key={clinic.id}
                          className={`bg-white border rounded-2xl p-4 sm:p-5 transition-colors ${
                            isSelected
                              ? 'border-[#0D636A] shadow-xs'
                              : 'border-[#DDE5E4] hover:border-[#9BB8B9]'
                          }`}
                        >
                          {/* Top Hierarchy: Name & Address First */}
                          <div
                            onClick={() => setSelectedClinicId(clinic.id)}
                            className="cursor-pointer space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0D636A]">
                                {clinic.categoryLabel}
                              </span>

                              {typeof clinic.openNow === 'boolean' ? (
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                    clinic.openNow
                                      ? 'text-[#1D7A56]'
                                      : 'text-[#A65E0A]'
                                  }`}
                                >
                                  {clinic.openNow ? (
                                    <CheckCircle2
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  <span>{clinic.openNow ? 'Open now' : 'Closed now'}</span>
                                </span>
                              ) : (
                                <span className="text-xs text-[#697C82]">
                                  Hours not reported
                                </span>
                              )}
                            </div>

                            <h2 className="text-base sm:text-lg font-semibold text-[#10242A] leading-snug">
                              {clinic.name}
                            </h2>

                            <p className="text-sm text-[#4A5E64] leading-snug">
                              {clinic.address}
                            </p>
                          </div>

                          {/* Verified Metrics Row */}
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4A5E64]">
                            {typeof clinic.approximateDistanceKm === 'number' && (
                              <span
                                className="font-mono tabular-nums font-medium text-[#10242A]"
                                title="Straight-line distance estimate, not driving distance"
                              >
                                ~{clinic.approximateDistanceKm.toFixed(1)} km straight-line
                              </span>
                            )}

                            {typeof clinic.rating === 'number' && (
                              <span className="inline-flex items-center gap-1 text-[#10242A] font-medium">
                                <Star
                                  className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                                  aria-hidden="true"
                                />
                                <span className="tabular-nums">
                                  {clinic.rating.toFixed(1)}
                                </span>
                                {typeof clinic.userRatingCount === 'number' && (
                                  <span className="text-[#697C82] tabular-nums">
                                    ({clinic.userRatingCount})
                                  </span>
                                )}
                              </span>
                            )}

                            {clinic.phone && (
                              <a
                                href={`tel:${clinic.phone.replace(/\s+/g, '')}`}
                                className="inline-flex items-center gap-1.5 font-medium text-[#0D636A] hover:underline"
                              >
                                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{clinic.phone}</span>
                              </a>
                            )}
                          </div>

                          {/* Primary Directions CTA + Expandable Place Details */}
                          <div className="mt-4 pt-3.5 border-t border-[#EFF3F2] flex flex-wrap items-center justify-between gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleDetails(clinic.id)}
                              aria-expanded={isExpanded}
                              className="min-h-[44px] px-2.5 -ml-2.5 rounded-xl text-xs font-semibold text-[#4A5E64] hover:text-[#10242A] hover:bg-[#F7F8F7] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Place details</span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>

                            <div className="flex items-center gap-2">
                              {typeof clinic.lat === 'number' &&
                                typeof clinic.lng === 'number' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedClinicId(clinic.id);
                                      setMobileView('map');
                                    }}
                                    className="lg:hidden min-h-[44px] px-3 rounded-xl border border-[#DDE5E4] text-xs font-medium text-[#10242A] hover:bg-[#F7F8F7] cursor-pointer"
                                  >
                                    Show on map
                                  </button>
                                )}

                              <a
                                href={clinic.directionsUri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#0D636A] text-white text-xs sm:text-sm font-medium hover:bg-[#094C52] transition-colors whitespace-nowrap"
                              >
                                <Navigation className="w-4 h-4" aria-hidden="true" />
                                <span>Directions</span>
                              </a>
                            </div>
                          </div>

                          {/* Expandable Secondary Details */}
                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t border-[#EFF3F2] space-y-2.5 text-xs text-[#4A5E64]">
                              {clinic.weekdayDescriptions &&
                              clinic.weekdayDescriptions.length > 0 ? (
                                <div>
                                  <p className="font-semibold text-[#10242A] mb-1">
                                    Reported opening hours
                                  </p>
                                  <ul className="space-y-0.5 text-[11px] tabular-nums">
                                    {clinic.weekdayDescriptions.map((line) => (
                                      <li key={line}>{line}</li>
                                    ))}
                                  </ul>
                                </div>
                              ) : (
                                <p className="text-[11px] text-[#697C82]">
                                  Weekly schedule was not provided in directory listing.
                                  Please call ahead to confirm consultation hours.
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-4 pt-1">
                                {clinic.googleMapsUri && (
                                  <a
                                    href={clinic.googleMapsUri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[#0D636A] hover:underline"
                                  >
                                    <span>View on Google Maps</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                                {clinic.websiteUri && (
                                  <a
                                    href={clinic.websiteUri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[#0D636A] hover:underline"
                                  >
                                    <span>Facility website</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </>
                )}
              </section>

              {/* Interactive Google Map Column */}
              <section
                aria-label="Interactive eye-care facility map"
                className={`lg:col-span-5 lg:sticky lg:top-20 bg-white border border-[#DDE5E4] rounded-2xl overflow-hidden ${
                  mobileView === 'list' ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="px-4 py-3 border-b border-[#EFF3F2] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#10242A]">
                    Map View {queryLabel ? `· ${queryLabel}` : ''}
                  </span>
                  <span className="text-[#4A5E64] tabular-nums">
                    {clinics.filter((c) => typeof c.lat === 'number').length} mapped
                  </span>
                </div>

                <ClinicMapPanel
                  clinics={clinics}
                  selectedClinicId={selectedClinicId}
                  onSelectClinic={setSelectedClinicId}
                  searchOrigin={searchOrigin}
                  heightClassName="h-[340px] lg:h-[520px]"
                />
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
