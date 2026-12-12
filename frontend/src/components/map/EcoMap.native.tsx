import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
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
  height = 320,
  onSelectPoint,
  pickerCoordinate,
  onPickCoordinate,
}: EcoMapProps) {
  const setScrollLocked = useScrollLock();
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

  useEffect(() => {
    return () => {
      setScrollLocked(false);
    };
  }, [setScrollLocked]);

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

  const source = useMemo(() => ({ html }), [html]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as {
        source?: string;
        type?: string;
        id?: number;
        latitude?: number;
        longitude?: number;
        active?: boolean;
      };

      if (parsed.source !== 'ecocoleta-map') {
        return;
      }

      if (parsed.type === 'interaction' && typeof parsed.active === 'boolean') {
        setScrollLocked(parsed.active);
      } else if (
        parsed.type === 'selectPoint' &&
        typeof parsed.id === 'number' &&
        onSelectPointRef.current
      ) {
        onSelectPointRef.current(parsed.id);
      } else if (
        parsed.type === 'pickCoordinate' &&
        typeof parsed.latitude === 'number' &&
        typeof parsed.longitude === 'number' &&
        onPickCoordinateRef.current
      ) {
        const coords = { latitude: parsed.latitude, longitude: parsed.longitude };
        lastPickedFromMapRef.current = coords;
        onPickCoordinateRef.current(coords);
      }
    } catch {
      // Ignore malformed messages
    }
  };

  return (
    <View
      style={[styles.container, { height }]}
      onTouchStart={() => setScrollLocked(true)}
      onTouchEnd={() => setScrollLocked(false)}
      onTouchCancel={() => setScrollLocked(false)}
    >
      <WebView
        originWhitelist={['*']}
        source={source}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled
        overScrollMode="never"
        bounces={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={styles.webview}
      />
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
  webview: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
  },
});
