import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { AppButton } from './AppButton';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { useAppState } from '../state/AppContext';
import {
  DEFAULT_MAP_CENTER,
  formatCoordsLabel,
  GeocodedAddressFields,
  openCoordinatesInMaps,
  reverseGeocodeCoordinates,
  searchPlaceByAddress,
  SearchPlaceResult,
} from '../utils/branchLocation';
import {
  RADII,
  SHADOWS,
  SPACING,
  ThemeColors,
  ThemeTypography,
} from '../theme/tokens';

export interface ConfirmedPinResult {
  latitude: number;
  longitude: number;
  address: GeocodedAddressFields | null;
}

interface LocationPinModalProps {
  visible: boolean;
  branchName?: string;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  initialSearchQuery?: string;
  onClose: () => void;
  onConfirm: (result: ConfirmedPinResult) => void;
}

function buildLeafletHtml(
  startLat: number,
  startLng: number,
  isDark: boolean,
  accentColor: string
): string {
  const bg = isDark ? '#0B1220' : '#E8EEF5';
  const ring = isDark ? 'rgba(15, 23, 42, 0.95)' : '#FFFFFF';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: ${bg};
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
    body.dark-street .leaflet-tile-pane {
      filter: invert(92%) hue-rotate(180deg) brightness(94%) contrast(90%);
    }
    .store-pin {
      width: 34px;
      height: 34px;
      border-radius: 50% 50% 50% 0;
      background: ${accentColor};
      transform: rotate(-45deg);
      border: 3px solid ${ring};
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .store-pin-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #ffffff;
      transform: rotate(45deg);
    }
  </style>
</head>
<body class="${isDark ? 'dark-street' : ''}">
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var initialLat = ${startLat};
      var initialLng = ${startLng};
      var darkMode = ${isDark ? 'true' : 'false'};
      var map = L.map('map', {
        center: [initialLat, initialLng],
        zoom: 16,
        zoomControl: false,
        attributionControl: false
      });

      var osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxNativeZoom: 19,
        maxZoom: 20
      });

      var esriStreetLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        maxNativeZoom: 17,
        maxZoom: 20
      });

      var esriSatelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxNativeZoom: 17,
        maxZoom: 20
      });

      var activeStreetLayer = osmLayer;
      var osmErrors = 0;
      osmLayer.on('tileerror', function () {
        osmErrors += 1;
        if (osmErrors >= 2 && activeStreetLayer === osmLayer && map.hasLayer(osmLayer)) {
          map.removeLayer(osmLayer);
          activeStreetLayer = esriStreetLayer;
          esriStreetLayer.addTo(map);
        }
      });

      activeStreetLayer.addTo(map);

      var pinIcon = L.divIcon({
        className: 'custom-pin-wrap',
        html: '<div class="store-pin"><div class="store-pin-dot"></div></div>',
        iconSize: [34, 34],
        iconAnchor: [17, 34]
      });

      var marker = L.marker([initialLat, initialLng], {
        draggable: true,
        icon: pinIcon
      }).addTo(map);

      function emitPin(lat, lng) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'pin',
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6))
          }));
        }
      }

      map.on('click', function (e) {
        marker.setLatLng(e.latlng);
        emitPin(e.latlng.lat, e.latlng.lng);
      });

      marker.on('dragend', function () {
        var pos = marker.getLatLng();
        emitPin(pos.lat, pos.lng);
      });

      window.setPinFromNative = function (lat, lng, zoom) {
        var target = L.latLng(lat, lng);
        marker.setLatLng(target);
        map.setView(target, zoom || Math.max(map.getZoom(), 16), { animate: true });
      };

      window.zoomMapBy = function (delta) {
        map.setZoom(map.getZoom() + delta);
      };

      window.setMapStyle = function (style) {
        if (style === 'satellite') {
          if (map.hasLayer(activeStreetLayer)) map.removeLayer(activeStreetLayer);
          if (!map.hasLayer(esriSatelliteLayer)) esriSatelliteLayer.addTo(map);
          document.body.classList.remove('dark-street');
        } else {
          if (map.hasLayer(esriSatelliteLayer)) map.removeLayer(esriSatelliteLayer);
          if (!map.hasLayer(activeStreetLayer)) activeStreetLayer.addTo(map);
          if (darkMode) document.body.classList.add('dark-street');
        }
      };

      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
      }
    })();
  </script>
</body>
</html>`;
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: COLORS.canvas,
    },
    header: {
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.sm,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
      backgroundColor: COLORS.surfaceStrong,
      gap: SPACING.sm,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
    },
    circleBtn: {
      width: 40,
      height: 40,
      borderRadius: RADII.md,
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitles: {
      flex: 1,
    },
    headerTitle: {
      ...TYPOGRAPHY.cardTitle,
      color: COLORS.textPrimary,
    },
    headerSub: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
    },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.sm + 2,
      minHeight: 42,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: COLORS.textPrimary,
      paddingVertical: 6,
    },
    searchActionBtn: {
      height: 42,
      paddingHorizontal: SPACING.md,
      borderRadius: RADII.md,
      backgroundColor: COLORS.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchActionText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    resultsStrip: {
      maxHeight: 44,
    },
    resultsStripContent: {
      gap: 8,
      paddingVertical: 2,
    },
    resultChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      maxWidth: 240,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADII.pill,
      backgroundColor: COLORS.blueSoft,
      borderWidth: 1,
      borderColor: COLORS.blueBorder,
    },
    resultChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.blue,
    },
    mapStage: {
      flex: 1,
      position: 'relative',
      backgroundColor: COLORS.fieldBg,
    },
    webView: {
      flex: 1,
      backgroundColor: COLORS.fieldBg,
    },
    hintPill: {
      position: 'absolute',
      top: SPACING.md,
      left: SPACING.lg,
      right: 68,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: COLORS.surfaceStrong,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: RADII.pill,
      paddingHorizontal: 12,
      paddingVertical: 7,
      ...SHADOWS.soft,
    },
    hintText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.textPrimary,
    },
    floatingControls: {
      position: 'absolute',
      top: SPACING.md,
      right: SPACING.md,
      gap: SPACING.xs,
    },
    mapFab: {
      width: 42,
      height: 42,
      borderRadius: RADII.md,
      backgroundColor: COLORS.surfaceStrong,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: 'center',
      justifyContent: 'center',
      ...SHADOWS.soft,
    },
    offlineFallback: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.xl,
      gap: SPACING.md,
    },
    offlineTitle: {
      ...TYPOGRAPHY.cardTitle,
      color: COLORS.textPrimary,
      textAlign: 'center',
    },
    offlineBody: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
    },
    bottomSheet: {
      backgroundColor: COLORS.surfaceStrong,
      borderTopWidth: 1,
      borderTopColor: COLORS.border,
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.md,
      gap: SPACING.sm,
      ...SHADOWS.card,
    },
    coordHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
    },
    coordPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: COLORS.emeraldSoft,
      borderWidth: 1,
      borderColor: COLORS.emeraldBorder,
      borderRadius: RADII.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    coordText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.emerald,
    },
    openMapsLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    openMapsText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: COLORS.blue,
    },
    addressPreviewBox: {
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      minHeight: 46,
      justifyContent: 'center',
    },
    addressLoadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    addressPreviewText: {
      fontSize: 13,
      fontWeight: '600',
      color: COLORS.textPrimary,
      lineHeight: 18,
    },
    addressPreviewMuted: {
      fontSize: 12.5,
      color: COLORS.textSecondary,
    },
    autoFillRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.md,
    },
    autoFillLabel: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: COLORS.textPrimary,
    },
  });

function LocationPinModalContent({
  branchName,
  initialLatitude,
  initialLongitude,
  initialSearchQuery,
  onClose,
  onConfirm,
}: Omit<LocationPinModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useAppState();
  const webViewRef = useRef<WebView<object> | null>(null);
  const preGeocodedKeyRef = useRef<string>('');

  const hasInitial =
    typeof initialLatitude === 'number' &&
    Number.isFinite(initialLatitude) &&
    typeof initialLongitude === 'number' &&
    Number.isFinite(initialLongitude);

  const [initialCoords] = useState(() => ({
    lat: hasInitial ? initialLatitude : DEFAULT_MAP_CENTER.latitude,
    lng: hasInitial ? initialLongitude : DEFAULT_MAP_CENTER.longitude,
  }));

  const [pinLat, setPinLat] = useState(initialCoords.lat);
  const [pinLng, setPinLng] = useState(initialCoords.lng);
  const [mapStyle, setMapStyle] = useState<'street' | 'satellite'>('street');
  const [mapLoadError, setMapLoadError] = useState(false);

  const [searchQuery, setSearchQuery] = useState(initialSearchQuery ?? '');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchPlaceResult[]>([]);
  const [locatingGps, setLocatingGps] = useState(false);
  const [geocodeState, setGeocodeState] = useState<{
    key: string;
    address: GeocodedAddressFields | null;
  }>({ key: '', address: null });
  const [applyAddressOnSave, setApplyAddressOnSave] = useState(true);

  const coordKey = `${pinLat.toFixed(6)},${pinLng.toFixed(6)}`;
  const geocoding = geocodeState.key !== coordKey;
  const resolvedAddress =
    geocodeState.key === coordKey ? geocodeState.address : null;

  useEffect(() => {
    if (preGeocodedKeyRef.current === coordKey) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      reverseGeocodeCoordinates(pinLat, pinLng)
        .then((res) => {
          if (!cancelled) {
            setGeocodeState({ key: coordKey, address: res });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setGeocodeState({ key: coordKey, address: null });
          }
        });
    }, 380);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [coordKey, pinLat, pinLng]);

  const moveMapPin = useCallback((lat: number, lng: number, zoom?: number) => {
    setPinLat(lat);
    setPinLng(lng);
    if (Platform.OS !== 'web') {
      webViewRef.current?.injectJavaScript(
        `window.setPinFromNative && window.setPinFromNative(${lat}, ${lng}, ${
          zoom ?? 16
        }); true;`
      );
    }
  }, []);

  const handleUseCurrentGps = useCallback(async () => {
    if (locatingGps) return;
    setLocatingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast(
          'Location permission is required to read your current GPS position.',
          'warning'
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      preGeocodedKeyRef.current = '';
      moveMapPin(pos.coords.latitude, pos.coords.longitude, 17);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    } catch {
      showToast(
        'Could not get GPS fix. Make sure device Location is turned on.',
        'error'
      );
    } finally {
      setLocatingGps(false);
    }
  }, [locatingGps, moveMapPin, showToast]);

  const handleSearchPlace = useCallback(async () => {
    if (!searchQuery.trim() || searching) return;
    Keyboard.dismiss();
    setSearching(true);
    try {
      const results = await searchPlaceByAddress(searchQuery);
      if (results.length === 0) {
        showToast('No matching place found. Try a street or city name.', 'info');
        setSearchResults([]);
        return;
      }
      setSearchResults(results);
      const first = results[0];
      const nextKey = `${first.latitude.toFixed(6)},${first.longitude.toFixed(6)}`;
      if (first.address) {
        preGeocodedKeyRef.current = nextKey;
        setGeocodeState({ key: nextKey, address: first.address });
      } else {
        preGeocodedKeyRef.current = '';
      }
      moveMapPin(first.latitude, first.longitude, 16);
    } catch {
      showToast('Unable to search address right now.', 'error');
    } finally {
      setSearching(false);
    }
  }, [searchQuery, searching, moveMapPin, showToast]);

  const handleWebViewMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        lat?: number;
        lng?: number;
      };
      if (
        payload.type === 'pin' &&
        typeof payload.lat === 'number' &&
        typeof payload.lng === 'number'
      ) {
        preGeocodedKeyRef.current = '';
        setPinLat(payload.lat);
        setPinLng(payload.lng);
        Haptics.selectionAsync().catch(() => {});
      }
    } catch {
      // Ignore non-JSON messages
    }
  }, []);

  const leafletHtml = useMemo(
    () =>
      buildLeafletHtml(
        initialCoords.lat,
        initialCoords.lng,
        isDark,
        colors.blue
      ),
    [initialCoords.lat, initialCoords.lng, isDark, colors.blue]
  );

  return (
      <View style={styles.root}>
        <View
          style={[
            styles.header,
            { paddingTop: Math.max(insets.top, 12) + 4 },
          ]}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.circleBtn}
              onPress={onClose}
              accessibilityLabel="Close map picker"
            >
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>

            <View style={styles.headerTitles}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                Pin Branch Location
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {branchName?.trim() || 'Tap map or drag pin to exact spot'}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.circleBtn}
              onPress={handleUseCurrentGps}
              disabled={locatingGps}
              accessibilityLabel="Use current GPS"
            >
              {locatingGps ? (
                <ActivityIndicator size="small" color={colors.blue} />
              ) : (
                <Ionicons name="locate" size={20} color={colors.blue} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search street, landmark, or city..."
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                returnKeyType="search"
                onSubmitEditing={handleSearchPlace}
              />
              {searchQuery.length > 0 ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons
                    name="close-circle"
                    size={16}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.searchActionBtn}
              onPress={handleSearchPlace}
              disabled={searching}
            >
              {searching ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.searchActionText}>Find</Text>
              )}
            </TouchableOpacity>
          </View>

          {searchResults.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.resultsStrip}
              contentContainerStyle={styles.resultsStripContent}
            >
              {searchResults.map((res, idx) => (
                <TouchableOpacity
                  key={`${res.latitude}-${res.longitude}-${idx}`}
                  activeOpacity={0.8}
                  style={styles.resultChip}
                  onPress={() => {
                    const nextKey = `${res.latitude.toFixed(6)},${res.longitude.toFixed(6)}`;
                    if (res.address) {
                      preGeocodedKeyRef.current = nextKey;
                      setGeocodeState({ key: nextKey, address: res.address });
                    } else {
                      preGeocodedKeyRef.current = '';
                    }
                    moveMapPin(res.latitude, res.longitude, 16);
                  }}
                >
                  <Ionicons name="location" size={13} color={colors.blue} />
                  <Text style={styles.resultChipText} numberOfLines={1}>
                    {res.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}
        </View>

        <View style={styles.mapStage}>
          {Platform.OS === 'web' || mapLoadError ? (
            <View style={styles.offlineFallback}>
              <Ionicons
                name="map-outline"
                size={44}
                color={colors.textMuted}
              />
              <Text style={styles.offlineTitle}>
                {Platform.OS === 'web'
                  ? 'Web Coordinate & GPS Pin'
                  : 'Map tiles could not load'}
              </Text>
              <Text style={styles.offlineBody}>
                {Platform.OS === 'web'
                  ? 'Use Place Search, Current GPS, or open the preview in Maps to verify your branch pin.'
                  : 'Check internet access to render map tiles, or tap "My GPS" above to capture exact coordinates.'}
              </Text>
              <AppButton
                title="Use Current GPS"
                icon="locate"
                onPress={handleUseCurrentGps}
                disabled={locatingGps}
              />
              <AppButton
                title="Preview in Maps"
                variant="secondary"
                icon="open-outline"
                onPress={() =>
                  openCoordinatesInMaps(pinLat, pinLng, branchName)
                }
              />
            </View>
          ) : (
            <>
              <WebView<object>
                ref={webViewRef}
                style={styles.webView}
                originWhitelist={['*']}
                javaScriptEnabled
                domStorageEnabled
                source={{ html: leafletHtml, baseUrl: 'https://myonestore.app/' }}
                onMessage={handleWebViewMessage}
                onError={() => setMapLoadError(true)}
                onShouldStartLoadWithRequest={(req) =>
                  req.url.startsWith('https://myonestore.app') ||
                  req.url === 'about:blank' ||
                  req.url.startsWith('data:')
                }
              />

              <View style={styles.hintPill}>
                <Ionicons name="finger-print" size={14} color={colors.blue} />
                <Text style={styles.hintText} numberOfLines={1}>
                  Tap anywhere or drag the pin
                </Text>
              </View>

              <View style={styles.floatingControls}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.mapFab}
                  onPress={() =>
                    webViewRef.current?.injectJavaScript(
                      'window.zoomMapBy && window.zoomMapBy(1); true;'
                    )
                  }
                  accessibilityLabel="Zoom in"
                >
                  <Ionicons name="add" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.mapFab}
                  onPress={() =>
                    webViewRef.current?.injectJavaScript(
                      'window.zoomMapBy && window.zoomMapBy(-1); true;'
                    )
                  }
                  accessibilityLabel="Zoom out"
                >
                  <Ionicons
                    name="remove"
                    size={20}
                    color={colors.textPrimary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.mapFab,
                    mapStyle === 'satellite' && {
                      backgroundColor: colors.blue,
                      borderColor: colors.blue,
                    },
                  ]}
                  onPress={() => {
                    const nextStyle =
                      mapStyle === 'street' ? 'satellite' : 'street';
                    setMapStyle(nextStyle);
                    webViewRef.current?.injectJavaScript(
                      `window.setMapStyle && window.setMapStyle('${nextStyle}'); true;`
                    );
                  }}
                  accessibilityLabel="Toggle satellite view"
                >
                  <Ionicons
                    name={
                      mapStyle === 'satellite' ? 'map-outline' : 'earth-outline'
                    }
                    size={19}
                    color={
                      mapStyle === 'satellite' ? '#FFFFFF' : colors.textPrimary
                    }
                  />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        <View
          style={[
            styles.bottomSheet,
            { paddingBottom: Math.max(insets.bottom, 14) + 4 },
          ]}
        >
          <View style={styles.coordHeader}>
            <View style={styles.coordPill}>
              <Ionicons name="pin" size={14} color={colors.emerald} />
              <Text style={styles.coordText}>
                {formatCoordsLabel(pinLat, pinLng)}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.openMapsLink}
              onPress={() => openCoordinatesInMaps(pinLat, pinLng, branchName)}
            >
              <Text style={styles.openMapsText}>Open in Maps</Text>
              <Ionicons name="open-outline" size={14} color={colors.blue} />
            </TouchableOpacity>
          </View>

          <View style={styles.addressPreviewBox}>
            {geocoding ? (
              <View style={styles.addressLoadingRow}>
                <ActivityIndicator size="small" color={colors.blue} />
                <Text style={styles.addressPreviewMuted}>
                  Detecting street address for pinned point...
                </Text>
              </View>
            ) : resolvedAddress?.formatted ? (
              <Text style={styles.addressPreviewText} numberOfLines={2}>
                {resolvedAddress.formatted}
              </Text>
            ) : (
              <Text style={styles.addressPreviewMuted}>
                Exact GPS pin ready. Address fields can also be edited manually.
              </Text>
            )}
          </View>

          <View style={styles.autoFillRow}>
            <Text style={styles.autoFillLabel}>
              Auto-fill address fields from pinned location
            </Text>
            <Switch
              value={applyAddressOnSave}
              onValueChange={setApplyAddressOnSave}
              trackColor={{ true: colors.blue, false: colors.switchTrackOff }}
            />
          </View>

          <AppButton
            title="Confirm Pin Location"
            icon="checkmark-circle-outline"
            onPress={() => {
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              ).catch(() => {});
              onConfirm({
                latitude: Number(pinLat.toFixed(6)),
                longitude: Number(pinLng.toFixed(6)),
                address: applyAddressOnSave ? resolvedAddress : null,
              });
            }}
            fullWidth
          />
        </View>
      </View>
  );
}

export function LocationPinModal({
  visible,
  branchName,
  initialLatitude,
  initialLongitude,
  initialSearchQuery,
  onClose,
  onConfirm,
}: LocationPinModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {visible ? (
        <LocationPinModalContent
          branchName={branchName}
          initialLatitude={initialLatitude}
          initialLongitude={initialLongitude}
          initialSearchQuery={initialSearchQuery}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}
