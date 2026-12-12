import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../../constants/theme';
import { useScrollLock } from '../layout/AppShell';
import { buildLeafletHtml } from './leafletHtml';
import type { EcoMapProps, UserCoordinates } from './types';

function sameCoords(
  a: UserCoordinates | null | undefined,
  b: UserCoordinates | null | undefined
): boolean {
  if (!a || !b) return !a && !b;
  return (
    Math.abs(a.latitude - b.latitude) < 1e-6 &&
    Math.abs(a.longitude - b.longitude) < 1e-6
  );
}

export function EcoMap({
  points,
  userLocation,
  height = 340,
  onSelectPoint,
  pickerCoordinate,
  onPickCoordinate,
}: EcoMapProps) {
  const setScrollLocked = useScrollLock();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastPickedFromMapRef = useRef<UserCoordinates | null>(null);
  const committedPickerRef = useRef<UserCoordinates | null | undefined>(pickerCoordinate);
  const onSelectPointRef = useRef(onSelectPoint);
  const onPickCoordinateRef = useRef(onPickCoordinate);

  useEffect(() => {
    onSelectPointRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    onPickCoordinateRef.current = onPickCoordinate;
  }, [onPickCoordinate]);

  if (!sameCoords(pickerCoordinate, lastPickedFromMapRef.current)) {
    committedPickerRef.current = pickerCoordinate;
    lastPickedFromMapRef.current = null;
  }

  const stablePickerCoordinate = committedPickerRef.current;
  const enablePointSelection = Boolean(onSelectPoint);
  const enableCoordinatePicker = Boolean(onPickCoordinate);

  const html = useMemo(
    () =>
      buildLeafletHtml(
        points,
        userLocation,
        enablePointSelection,
        stablePickerCoordinate,
        enableCoordinatePicker
      ),
    [points, userLocation, enablePointSelection, stablePickerCoordinate, enableCoordinatePicker]
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      if (
        iframeRef.current?.contentWindow &&
        event.source &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }

      const data = event.data as
        | {
            source?: string;
            type?: string;
            id?: number;
            latitude?: number;
            longitude?: number;
            active?: boolean;
          }
        | undefined;

      if (!data || data.source !== 'ecocoleta-map') {
        return;
      }

      if (data.type === 'interaction' && typeof data.active === 'boolean') {
        setScrollLocked(data.active);
      } else if (
        data.type === 'selectPoint' &&
        typeof data.id === 'number' &&
        onSelectPointRef.current
      ) {
        onSelectPointRef.current(data.id);
      } else if (
        data.type === 'pickCoordinate' &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number' &&
        onPickCoordinateRef.current
      ) {
        const coords = { latitude: data.latitude, longitude: data.longitude };
        lastPickedFromMapRef.current = coords;
        onPickCoordinateRef.current(coords);
      }
    };

    const handleReleaseOutside = () => {
      setScrollLocked(false);
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('touchend', handleReleaseOutside, { passive: true });
    window.addEventListener('touchcancel', handleReleaseOutside, { passive: true });
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('touchend', handleReleaseOutside);
      window.removeEventListener('touchcancel', handleReleaseOutside);
      setScrollLocked(false);
    };
  }, [setScrollLocked]);

  return (
    <View
      style={[styles.container, { height }]}
      onTouchStart={() => setScrollLocked(true)}
      onTouchEnd={() => setScrollLocked(false)}
      onTouchCancel={() => setScrollLocked(false)}
    >
      {React.createElement('iframe', {
        ref: iframeRef,
        title: 'Mapa de pontos de coleta EcoColeta',
        srcDoc: html,
        style: {
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
          touchAction: 'none',
          overscrollBehavior: 'none',
        },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
});
