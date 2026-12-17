import React, { useEffect, useMemo } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { AlertCircle, MapPin, Navigation } from 'lucide-react';
import { ClinicResult } from '../../types/eyecare';

const SOLUTION_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const FALLBACK_CENTER = { lat: 12.9716, lng: 77.5946 };

interface ClinicMapPanelProps {
  clinics: ClinicResult[];
  selectedClinicId: string | null;
  onSelectClinic: (clinicId: string) => void;
  searchOrigin?: {
    lat: number;
    lng: number;
    label?: string;
    source: 'device_gps' | 'geocoded_query';
  };
  heightClassName?: string;
}

interface GoogleMapsGlobal {
  maps?: {
    LatLngBounds: new () => {
      extend: (point: { lat: number; lng: number }) => void;
    };
  };
}

function MapViewportSync({
  clinics,
  selectedClinicId,
  searchOrigin,
}: {
  clinics: ClinicResult[];
  selectedClinicId: string | null;
  searchOrigin?: ClinicMapPanelProps['searchOrigin'];
}) {
  const map = useMap();

  useEffect(() => {
    const gMaps = (window as unknown as { google?: GoogleMapsGlobal }).google?.maps;
    if (!map || !gMaps?.LatLngBounds) return;

    const coordsClinics = clinics.filter(
      (c): c is ClinicResult & { lat: number; lng: number } =>
        typeof c.lat === 'number' && typeof c.lng === 'number'
    );

    if (coordsClinics.length === 0 && !searchOrigin) return;

    const bounds = new gMaps.LatLngBounds();
    if (searchOrigin) {
      bounds.extend({ lat: searchOrigin.lat, lng: searchOrigin.lng });
    }
    coordsClinics.forEach((c) => bounds.extend({ lat: c.lat, lng: c.lng }));

    if (coordsClinics.length > 1 || (coordsClinics.length === 1 && searchOrigin)) {
      map.fitBounds(bounds as Parameters<typeof map.fitBounds>[0], {
        top: 48,
        right: 40,
        bottom: 48,
        left: 40,
      });
    } else if (coordsClinics.length === 1) {
      map.panTo({ lat: coordsClinics[0].lat, lng: coordsClinics[0].lng });
      map.setZoom(14);
    } else if (searchOrigin) {
      map.panTo({ lat: searchOrigin.lat, lng: searchOrigin.lng });
      map.setZoom(13);
    }
  }, [map, clinics, searchOrigin]);

  useEffect(() => {
    if (!map || !selectedClinicId) return;
    const target = clinics.find((c) => c.id === selectedClinicId);
    if (target && typeof target.lat === 'number' && typeof target.lng === 'number') {
      map.panTo({ lat: target.lat, lng: target.lng });
    }
  }, [map, selectedClinicId, clinics]);

  return null;
}

function ClinicMarkerItem({
  clinic,
  isSelected,
  onSelect,
}: {
  clinic: ClinicResult & { lat: number; lng: number };
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: clinic.lat, lng: clinic.lng }}
        title={clinic.name}
        onClick={onSelect}
        zIndex={isSelected ? 20 : 1}
      >
        <Pin
          background={isSelected ? '#094C52' : '#0D636A'}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={250}
          onCloseClick={onSelect}
        >
          <div className="p-0.5 space-y-1.5 text-[#10242A]">
            <p className="text-[11px] font-semibold text-[#0D636A]">
              {clinic.categoryLabel}
            </p>
            <p className="text-xs font-semibold leading-snug">{clinic.name}</p>
            <p className="text-[11px] text-[#4A5E64] leading-snug">
              {clinic.shortAddress || clinic.address}
            </p>
            <a
              href={clinic.directionsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D636A] hover:underline pt-0.5"
            >
              <Navigation className="w-3 h-3" aria-hidden="true" />
              <span>Directions in Google Maps</span>
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function InnerGoogleMap({
  clinics,
  selectedClinicId,
  onSelectClinic,
  searchOrigin,
  heightClassName,
}: ClinicMapPanelProps) {
  const status = useApiLoadingStatus();

  const initialCenter = useMemo(() => {
    if (searchOrigin) return { lat: searchOrigin.lat, lng: searchOrigin.lng };
    const firstWithCoords = clinics.find(
      (c) => typeof c.lat === 'number' && typeof c.lng === 'number'
    );
    if (firstWithCoords) {
      return { lat: firstWithCoords.lat!, lng: firstWithCoords.lng! };
    }
    return FALLBACK_CENTER;
  }, [clinics, searchOrigin]);

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div
        className={`${heightClassName || 'h-[320px] lg:h-[520px]'} bg-[#F7F8F7] flex flex-col items-center justify-center p-6 text-center space-y-2`}
      >
        <AlertCircle className="w-7 h-7 text-[#A65E0A]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#10242A]">
          Interactive map unavailable
        </p>
        <p className="text-xs text-[#4A5E64] max-w-xs">
          You can still browse all verified clinic listings and open Google Maps
          directions directly from each card.
        </p>
      </div>
    );
  }

  const mappableClinics = clinics.filter(
    (c): c is ClinicResult & { lat: number; lng: number } =>
      typeof c.lat === 'number' && typeof c.lng === 'number'
  );

  return (
    <div className={`${heightClassName || 'h-[320px] lg:h-[520px]'} w-full relative`}>
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={initialCenter}
        defaultZoom={12}
        gestureHandling="cooperative"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={false}
        internalUsageAttributionIds={[SOLUTION_ATTRIBUTION_ID]}
        className="w-full h-full"
      >
        <MapViewportSync
          clinics={clinics}
          selectedClinicId={selectedClinicId}
          searchOrigin={searchOrigin}
        />

        {searchOrigin && (
          <AdvancedMarker
            position={{ lat: searchOrigin.lat, lng: searchOrigin.lng }}
            title={
              searchOrigin.source === 'device_gps'
                ? 'Your approximate location'
                : searchOrigin.label || 'Searched area'
            }
          >
            <div className="w-4 h-4 rounded-full bg-[#168C94] border-2 border-white shadow-md" />
          </AdvancedMarker>
        )}

        {mappableClinics.map((clinic) => (
          <ClinicMarkerItem
            key={clinic.id}
            clinic={clinic}
            isSelected={clinic.id === selectedClinicId}
            onSelect={() => onSelectClinic(clinic.id)}
          />
        ))}
      </GoogleMap>
    </div>
  );
}

export function ClinicMapPanel(props: ClinicMapPanelProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const isConfigured =
    Boolean(apiKey) &&
    apiKey !== 'MY_GOOGLE_MAPS_API_KEY' &&
    apiKey !== 'YOUR_API_KEY';

  if (!isConfigured) {
    return (
      <div
        className={`${props.heightClassName || 'h-[320px] lg:h-[520px]'} bg-[#EFF3F2] flex flex-col items-center justify-center p-6 text-center space-y-2`}
      >
        <MapPin className="w-7 h-7 text-[#0D636A]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#10242A]">
          Map preview waiting for Maps key
        </p>
        <p className="text-xs text-[#4A5E64] max-w-xs">
          Set VITE_GOOGLE_MAPS_API_KEY to view the interactive map. Directions links on
          each clinic card remain active.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} libraries={['marker']} language="en">
      <InnerGoogleMap {...props} />
    </APIProvider>
  );
}
