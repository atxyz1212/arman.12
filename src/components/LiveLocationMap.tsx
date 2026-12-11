import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, LocateFixed, Navigation } from 'lucide-react';

interface LiveLocationMapProps {
  latitude: number;
  longitude: number;
  storeName: string;
  address: string;
  mapsShareUrl: string;
}

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const LiveLocationMap: React.FC<LiveLocationMapProps> = ({
  latitude,
  longitude,
  storeName,
  address,
  mapsShareUrl,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const storeMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [latitude, longitude],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const storeIcon = L.divIcon({
      className: 'custom-store-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#C4122F;color:#fff;font-family:Outfit,sans-serif;font-weight:700;font-size:11px;padding:4px 8px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.22);border:2px solid #fff;">
            ${storeName}
          </div>
          <div style="width:14px;height:14px;background:#C4122F;border:3px solid #fff;border-radius:9999px;margin-top:3px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const marker = L.marker([latitude, longitude], { icon: storeIcon }).addTo(map);
    marker.bindPopup(`<strong>${storeName}</strong><br/>${address}`);

    mapRef.current = map;
    storeMarkerRef.current = marker;

    const handleResize = () => {
      map.invalidateSize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      map.remove();
      mapRef.current = null;
      storeMarkerRef.current = null;
      userMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, []);

  // Update store pin if admin updates coordinates
  useEffect(() => {
    if (!mapRef.current || !storeMarkerRef.current) return;
    storeMarkerRef.current.setLatLng([latitude, longitude]);
    storeMarkerRef.current.setPopupContent(`<strong>${storeName}</strong><br/>${address}`);
    if (!userCoords) {
      mapRef.current.setView([latitude, longitude], 16, { animate: true });
    }
  }, [latitude, longitude, storeName, address, userCoords]);

  // Update live user location marker & route polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userCoords) return;

    const userIcon = L.divIcon({
      className: 'custom-user-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="width:18px;height:18px;background:#2563EB;border:3px solid #fff;border-radius:9999px;box-shadow:0 0 0 6px rgba(37,99,235,0.22);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    if (!userMarkerRef.current) {
      userMarkerRef.current = L.marker([userCoords.lat, userCoords.lng], { icon: userIcon }).addTo(map);
      userMarkerRef.current.bindPopup('Your Live Location');
    } else {
      userMarkerRef.current.setLatLng([userCoords.lat, userCoords.lng]);
    }

    if (routeLineRef.current) {
      routeLineRef.current.setLatLngs([
        [userCoords.lat, userCoords.lng],
        [latitude, longitude],
      ]);
    } else {
      routeLineRef.current = L.polyline(
        [
          [userCoords.lat, userCoords.lng],
          [latitude, longitude],
        ],
        {
          color: '#C4122F',
          weight: 3,
          dashArray: '6, 8',
          opacity: 0.85,
        }
      ).addTo(map);
    }

    const bounds = L.latLngBounds([
      [userCoords.lat, userCoords.lng],
      [latitude, longitude],
    ]);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
  }, [userCoords, latitude, longitude]);

  const handleTrackLiveLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Live GPS is not supported on this browser.');
      return;
    }

    setLocating(true);
    setLocationError(null);

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);

        watchIdRef.current = navigator.geolocation.watchPosition(
          (livePos) => {
            setUserCoords({
              lat: livePos.coords.latitude,
              lng: livePos.coords.longitude,
            });
          },
          () => {
            // Keep last known position quietly
          },
          { enableHighAccuracy: true, maximumAge: 10000 }
        );
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError('Location access denied. Tap "Open in Maps" for live Google Maps navigation.');
        } else {
          setLocationError('Could not detect GPS right now. Use "Open in Maps" for live navigation.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const distanceKm = userCoords
    ? haversineDistanceKm(userCoords.lat, userCoords.lng, latitude, longitude)
    : null;

  const formattedDistance =
    distanceKm !== null
      ? distanceKm < 1
        ? `${Math.round(distanceKm * 1000)} m away`
        : `${distanceKm.toFixed(1)} km away`
      : null;

  const estimatedDriveMins =
    distanceKm !== null ? Math.max(2, Math.round((distanceKm / 26) * 60)) : null;

  const liveDirectionsUrl = userCoords
    ? `https://www.google.com/maps/dir/?api=1&origin=${userCoords.lat},${userCoords.lng}&destination=${latitude},${longitude}`
    : mapsShareUrl;

  return (
    <div className="space-y-3">
      <div className="relative rounded-2xl overflow-hidden border border-[#E6E2DD] bg-[#EAE6DF] h-[250px] sm:h-[320px] shadow-sm">
        {/* Stylized local vector backdrop in case map tiles take a moment */}
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          aria-hidden="true"
          style={{
            backgroundImage:
              'radial-gradient(#C7BFB3 1px, transparent 1px), linear-gradient(to right, #DFD9CE 1px, transparent 1px), linear-gradient(to bottom, #DFD9CE 1px, transparent 1px)',
            backgroundSize: '24px 24px, 72px 72px, 72px 72px',
          }}
        />

        <div ref={mapContainerRef} className="relative z-10 w-full h-full" />

        {/* Top-left "Open in Maps" floating button matching reference screenshot */}
        <a
          href={mapsShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 inline-flex items-center gap-1.5 bg-white hover:bg-[#FAF9F7] text-[#1D4ED8] font-semibold text-[11px] sm:text-xs px-2.5 py-2 sm:px-3 rounded-lg shadow-md border border-[#E6E2DD] transition-colors whitespace-nowrap"
        >
          <span>Open in Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        {/* Top-right Live GPS button */}
        <button
          type="button"
          onClick={handleTrackLiveLocation}
          className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 inline-flex items-center gap-1.5 bg-[#1E1B18] hover:bg-[#332E2A] text-white font-medium text-[11px] sm:text-xs px-2.5 py-2 sm:px-3 rounded-lg shadow-md transition-colors whitespace-nowrap cursor-pointer"
        >
          <LocateFixed className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
          <span>{locating ? 'Locating...' : userCoords ? 'Live GPS On' : 'My Live Location'}</span>
        </button>

        {/* Bottom-left live distance readout when user shares GPS */}
        {formattedDistance && (
          <div className="absolute bottom-2.5 left-2.5 right-14 sm:right-auto sm:bottom-3 sm:left-3 z-20 bg-white/95 backdrop-blur-sm border border-[#E6E2DD] rounded-xl px-3 py-2 shadow-md flex items-center justify-between sm:justify-start gap-3">
            <div className="text-xs min-w-0">
              <p className="font-semibold text-[#1E1B18] tabular-nums truncate">{formattedDistance}</p>
              <p className="text-[#6B6259] tabular-nums">Approx. {estimatedDriveMins} min drive</p>
            </div>
            <a
              href={liveDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 bg-[#C4122F] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-[#A50E27] transition-colors whitespace-nowrap shrink-0"
            >
              <Navigation className="w-3 h-3" />
              <span>Route</span>
            </a>
          </div>
        )}
      </div>

      {locationError && (
        <p className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FED7AA] rounded-lg px-3 py-2">
          {locationError}
        </p>
      )}
    </div>
  );
};
