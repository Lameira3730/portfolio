import { useEffect, useRef, useState } from 'react';
import Arrow from './Arrow.jsx';

let mapLibrePromise;
function loadMapLibre() {
  if (!mapLibrePromise) {
    const stylesheet = new Promise((resolve, reject) => {
      if (document.querySelector('link[data-maplibre-css]')) { resolve(); return; }
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.css';
      link.dataset.maplibreCss = 'true';
      link.onload = resolve;
      link.onerror = () => reject(new Error('Não foi possível carregar o estilo do mapa.'));
      document.head.appendChild(link);
    });
    mapLibrePromise = Promise.all([
      import(/* @vite-ignore */ 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs'),
      stylesheet,
    ]).then(([maplibre]) => maplibre).catch((error) => { mapLibrePromise = undefined; throw error; });
  }
  return mapLibrePromise;
}

export function MapCard({ place, theme, enabled }) {
  const mapElementRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const [mapStatus, setMapStatus] = useState('idle');
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    setMapStatus('loading');
    loadMapLibre().then(({ Map, Marker }) => {
      if (cancelled || !mapElementRef.current || mapInstanceRef.current) return;
      const map = new Map({
        container: mapElementRef.current,
        style: themeRef.current === 'light' ? 'https://tiles.openfreemap.org/styles/positron' : 'https://tiles.openfreemap.org/styles/dark',
        center: [place.longitude, place.latitude],
        zoom: 12.8,
        attributionControl: false,
        interactive: false,
        dragRotate: false,
      });
      map.once('load', () => { if (!cancelled) setMapStatus('ready'); });
      map.on('error', () => { if (!cancelled) setMapStatus('error'); });
      const markerElement = document.createElement('span');
      markerElement.className = 'location-map-marker';
      markerElement.setAttribute('aria-label', place.name);
      markerRef.current = new Marker({ element: markerElement, anchor: 'bottom' }).setLngLat([place.longitude, place.latitude]).addTo(map);
      mapInstanceRef.current = map;
    }).catch(() => { if (!cancelled) setMapStatus('error'); });
    return () => { cancelled = true; };
  }, [enabled, place]);
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    setMapStatus('loading');
    mapInstanceRef.current.once('style.load', () => setMapStatus('ready'));
    mapInstanceRef.current.setStyle(theme === 'light' ? 'https://tiles.openfreemap.org/styles/positron' : 'https://tiles.openfreemap.org/styles/dark');
  }, [theme]);
  useEffect(() => () => { markerRef.current?.remove(); mapInstanceRef.current?.remove(); mapInstanceRef.current = null; }, []);
  return <article className="location-map-card">
    <div className="location-map-stage" data-theme={theme}>
      <div className="location-map-view" ref={mapElementRef} aria-label={`Mapa de ${place.name}`} />
      {mapStatus !== 'ready' && <div className="location-map-status">{mapStatus === 'error' ? 'Mapa indisponível' : 'A carregar mapa…'}</div>}
    </div>
    <div className="location-map-caption"><strong>{place.name}</strong><a aria-label={`Abrir ${place.name} no Apple Maps`} href={`https://maps.apple.com/?ll=${place.latitude},${place.longitude}&q=${encodeURIComponent(place.name)}`} target="_blank" rel="noreferrer"><Arrow /></a></div>
  </article>;
}
