import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  type CameraRef,
  type PressEvent,
} from '@maplibre/maplibre-react-native';
import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, type NativeSyntheticEvent } from 'react-native';
import {
  findNearestVertexIndex,
  generateZoneGeoJSON,
} from '../../services/geofence';
import { DEFAULT_CENTER_LNG_LAT, DEFAULT_ZOOM, getMapStyleUrl } from '../../theme/mapStyle';
import { useHimpilTheme } from '../../theme/ThemeContext';
import type { AlertZone, LngLat } from '../../types/himpil';

export interface HimpilMapProps {
  center?: LngLat;
  zoom?: number;
  zone?: AlertZone | null;
  selectedVertexIndex?: number | null;
  userPosition?: LngLat | null;
  routeCoords?: LngLat[];
  interactive?: boolean;
  onMapPress?: (coord: LngLat) => void;
  onSelectVertex?: (index: number | null) => void;
  onAddVertex?: (coord: LngLat) => void;
}

/**
 * Real MapLibre v11 Vector Map rendering:
 * - Free OpenFreeMap Positron (light) / Dark vector tiles
 * - Circle & Polygon Turf.js GeoJSON alert zones
 * - Interactive polygon vertex dots + highlighted selected vertex halo
 * - Optional OSRM / Demo route polyline & live commuter puck
 */
export function HimpilMap({
  center = DEFAULT_CENTER_LNG_LAT,
  zoom = DEFAULT_ZOOM,
  zone = null,
  selectedVertexIndex = null,
  userPosition = null,
  routeCoords = [],
  interactive = true,
  onMapPress,
  onSelectVertex,
  onAddVertex,
}: HimpilMapProps) {
  const { palette, isDark } = useHimpilTheme();
  const cameraRef = useRef<CameraRef>(null);

  useEffect(() => {
    cameraRef.current?.easeTo({
      center,
      zoom,
      duration: 450,
    });
  }, [center[0], center[1], zoom]);

  const zoneGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!zone) return { type: 'FeatureCollection', features: [] };
    return generateZoneGeoJSON(zone);
  }, [zone]);

  const verticesGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!zone || zone.type !== 'polygon') {
      return { type: 'FeatureCollection', features: [] };
    }
    return {
      type: 'FeatureCollection',
      features: zone.vertices.map((coord, idx) => ({
        type: 'Feature',
        id: idx,
        properties: {
          idx,
          selected: idx === selectedVertexIndex ? 1 : 0,
        },
        geometry: {
          type: 'Point',
          coordinates: coord,
        },
      })),
    };
  }, [zone, selectedVertexIndex]);

  const circleCenterGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!zone || zone.type !== 'circle') {
      return { type: 'FeatureCollection', features: [] };
    }
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: zone.center },
        },
      ],
    };
  }, [zone]);

  const routeGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (routeCoords.length < 2) {
      return { type: 'FeatureCollection', features: [] };
    }
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: routeCoords,
          },
        },
      ],
    };
  }, [routeCoords]);

  const userGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!userPosition) return { type: 'FeatureCollection', features: [] };
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: userPosition },
        },
      ],
    };
  }, [userPosition]);

  const handlePress = (event: NativeSyntheticEvent<PressEvent>) => {
    if (!interactive) return;
    const lngLat = event.nativeEvent.lngLat;
    if (!lngLat) return;
    const coord: LngLat = [lngLat[0], lngLat[1]];

    // Swapped intuitive Polygon editing:
    // - Tap an existing vertex -> select that vertex
    // - Tap empty map while a vertex is selected -> unselect it
    // - Tap empty map while none selected -> add a new vertex
    if (zone?.type === 'polygon' && onSelectVertex) {
      const hitIdx = findNearestVertexIndex(coord, zone.vertices, 140);
      if (hitIdx >= 0) {
        onSelectVertex(hitIdx);
        return;
      }
      if (selectedVertexIndex !== null) {
        onSelectVertex(null);
        return;
      }
      onAddVertex?.(coord);
      return;
    }

    onMapPress?.(coord);
  };

  const zoneFillColor = zone?.type === 'polygon' ? palette.amber : palette.green;
  const zoneStrokeColor = zone?.type === 'polygon' ? palette.amber : palette.green;

  return (
    <View style={styles.container}>
      <Map
        style={styles.map}
        mapStyle={getMapStyleUrl(isDark)}
        logo={false}
        attribution={false}
        compass={false}
        onPress={handlePress}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{
            center,
            zoom,
          }}
        />

        {/* Route Polyline */}
        <GeoJSONSource id="himpil-route-src" data={routeGeoJson}>
          <Layer
            id="himpil-route-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': palette.green,
              'line-width': 4.5,
              'line-opacity': 0.9,
            }}
          />
        </GeoJSONSource>

        {/* Active Alert Zone Fill & Outline */}
        <GeoJSONSource id="himpil-zone-src" data={zoneGeoJson}>
          <Layer
            id="himpil-zone-fill"
            type="fill"
            paint={{
              'fill-color': zoneFillColor,
              'fill-opacity': zone?.type === 'polygon' ? 0.2 : 0.16,
            }}
          />
          <Layer
            id="himpil-zone-outline"
            type="line"
            paint={{
              'line-color': zoneStrokeColor,
              'line-width': 2.5,
            }}
          />
        </GeoJSONSource>

        {/* Circle Center Pin */}
        <GeoJSONSource id="himpil-circle-center-src" data={circleCenterGeoJson}>
          <Layer
            id="himpil-circle-center-dot"
            type="circle"
            paint={{
              'circle-radius': 6.5,
              'circle-color': palette.green,
              'circle-stroke-color': '#FFFFFF',
              'circle-stroke-width': 2.5,
            }}
          />
        </GeoJSONSource>

        {/* Polygon Vertices + Selected Vertex Halo */}
        <GeoJSONSource id="himpil-vertices-src" data={verticesGeoJson}>
          <Layer
            id="himpil-vertex-selected-halo"
            type="circle"
            filter={['==', ['get', 'selected'], 1]}
            paint={{
              'circle-radius': 16,
              'circle-color': palette.amber,
              'circle-opacity': 0.26,
              'circle-stroke-color': palette.amber,
              'circle-stroke-width': 2,
            }}
          />
          <Layer
            id="himpil-vertex-dots"
            type="circle"
            paint={{
              'circle-radius': ['case', ['==', ['get', 'selected'], 1], 8.5, 6.5],
              'circle-color': ['case', ['==', ['get', 'selected'], 1], palette.amber, '#FFFFFF'],
              'circle-stroke-color': [
                'case',
                ['==', ['get', 'selected'], 1],
                '#FFFFFF',
                palette.amber,
              ],
              'circle-stroke-width': 2.8,
            }}
          />
        </GeoJSONSource>

        {/* Live Commuter Location Puck */}
        <GeoJSONSource id="himpil-user-src" data={userGeoJson}>
          <Layer
            id="himpil-user-halo"
            type="circle"
            paint={{
              'circle-radius': 16,
              'circle-color': palette.blue,
              'circle-opacity': 0.22,
            }}
          />
          <Layer
            id="himpil-user-dot"
            type="circle"
            paint={{
              'circle-radius': 7.5,
              'circle-color': palette.blue,
              'circle-stroke-color': '#FFFFFF',
              'circle-stroke-width': 2.8,
            }}
          />
        </GeoJSONSource>
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
});
