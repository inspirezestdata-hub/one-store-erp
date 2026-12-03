import React, { useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassChrome } from '../components/GlassChrome';
import { ScreenBackground } from '../components/ScreenBackground';
import { useAppState } from '../state/AppContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../theme/tokens';

export default function SmartScanScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { openModal, storeProducts } = useAppState();

  const [permission, requestPermission] = useCameraPermissions();
  const [zoom, setZoom] = useState(1.0);
  const [autoFocus, setAutoFocus] = useState(true);
  const [flashOn, setFlashOn] = useState(false);
  const [scannedOnce, setScannedOnce] = useState(false);

  const adjustZoom = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setZoom((prev) =>
      Math.min(3.0, Math.max(1.0, Number((prev + delta).toFixed(1))))
    );
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scannedOnce) return;
    setScannedOnce(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const match =
      storeProducts.find(
        (p) => p.sku === data || p.imei === data || data.includes(p.brand)
      ) ?? storeProducts[0];
    openModal({ type: 'scanned-product', product: match });
  };

  const handlePickFromPhoto = async () => {
    Haptics.selectionAsync().catch(() => {});
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0 && storeProducts[0]) {
      openModal({ type: 'scanned-product', product: storeProducts[0] });
    }
  };

  const simulateQuickScan = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    if (storeProducts[0]) {
      openModal({ type: 'scanned-product', product: storeProducts[0] });
    }
  };

  const cameraZoomNormalized = (zoom - 1.0) / 2.0;

  return (
    <ScreenBackground dark>
      <View
        style={[
          styles.container,
          {
            paddingTop: Math.max(insets.top, 12) + 6,
            paddingBottom: Math.max(insets.bottom, 16) + 4,
          },
        ]}
      >
        {/* Top HUD Bar */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.hudCircleBtn}
            onPress={() => router.back()}
            accessibilityLabel="Close scanner"
          >
            <GlassChrome tone="dark" intensity={56} />
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitles}>
            <Text style={styles.title}>Smart Scan</Text>
            <Text style={styles.subtitle}>QR · Barcode · IMEI lookup</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.hudCircleBtn, flashOn && styles.hudCircleActive]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setFlashOn((v) => !v);
            }}
            accessibilityLabel="Toggle flash"
          >
            <GlassChrome
              tone="dark"
              intensity={56}
              tintColor={flashOn ? COLORS.scanAccentSoft : undefined}
            />
            <Ionicons
              name={flashOn ? 'flash' : 'flash-off-outline'}
              size={19}
              color={flashOn ? COLORS.scanBracket : '#FFFFFF'}
            />
          </TouchableOpacity>
        </View>

        {/* Camera Viewfinder */}
        <View style={styles.viewfinderContainer}>
          {permission?.granted ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              zoom={cameraZoomNormalized}
              enableTorch={flashOn}
              autofocus={autoFocus ? 'on' : 'off'}
              barcodeScannerSettings={{
                barcodeTypes: ['qr', 'ean13', 'code128'],
              }}
              onBarcodeScanned={handleBarcodeScanned}
            />
          ) : (
            <View style={styles.permissionFallback}>
              <View style={styles.fallbackIconRing}>
                <Ionicons
                  name="qr-code-outline"
                  size={40}
                  color={COLORS.scanBracket}
                />
              </View>
              <Text style={styles.fallbackTitle}>Camera access needed</Text>
              <Text style={styles.fallbackSub}>
                Allow camera access for live scanning, or run a sample product
                lookup right away.
              </Text>
              <View style={styles.fallbackButtons}>
                <TouchableOpacity
                  style={styles.fallbackBtn}
                  onPress={() => {
                    if (permission?.canAskAgain !== false) {
                      requestPermission();
                    } else {
                      Alert.alert(
                        'Camera Permission',
                        'Enable camera access in device settings to scan live QR codes.'
                      );
                    }
                  }}
                >
                  <Text style={styles.fallbackBtnText}>Enable Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.fallbackBtn, styles.fallbackBtnAlt]}
                  onPress={simulateQuickScan}
                >
                  <Text style={styles.fallbackBtnText}>Demo Scan</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={1}
            style={styles.reticleOverlay}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setScannedOnce(false);
            }}
          >
            <View style={styles.reticleBox}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
              <View style={styles.scanLine} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Bottom HUD Controls Dock */}
        <View style={styles.controlsArea}>
          <View style={styles.promptGroup}>
            <Text style={styles.promptTitle}>Align QR or IMEI inside frame</Text>
            <Text style={styles.promptSub}>Tap viewfinder to focus</Text>
          </View>

          <View style={styles.controlRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.hudPill, styles.zoomStepBtn]}
              onPress={() => adjustZoom(-0.5)}
            >
              <GlassChrome tone="dark" intensity={56} />
              <Ionicons name="remove" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.zoomReadout}>
              <Text style={styles.zoomText}>{zoom.toFixed(1)}×</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.hudPill, styles.zoomStepBtn]}
              onPress={() => adjustZoom(0.5)}
            >
              <GlassChrome tone="dark" intensity={56} />
              <Ionicons name="add" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.hudPill, styles.autoBtn]}
              onPress={() => setAutoFocus((v) => !v)}
            >
              <GlassChrome tone="dark" intensity={56} />
              <Ionicons
                name="aperture-outline"
                size={16}
                color={autoFocus ? COLORS.scanBracket : '#FFFFFF'}
              />
              <Text style={styles.pillText}>
                {autoFocus ? 'Auto On' : 'Manual'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.hudPill, styles.photoBtn]}
              onPress={handlePickFromPhoto}
            >
              <GlassChrome tone="dark" intensity={56} />
              <Ionicons name="image-outline" size={16} color="#FFFFFF" />
              <Text style={styles.pillText}>Photo</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.ctaButton}
            onPress={() => openModal({ type: 'unique-number' })}
          >
            <Ionicons name="keypad-outline" size={18} color="#FFFFFF" />
            <Text style={styles.ctaText}>Enter Unique Number</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenBackground>
  );
}

const CORNER_SIZE = 28;
const CORNER_THICKNESS = 3.5;

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  hudCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.scanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hudCircleActive: {
    borderColor: COLORS.scanBracket,
    backgroundColor: COLORS.scanAccentSoft,
  },
  headerTitles: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: '#94A3B8',
  },
  viewfinderContainer: {
    flex: 1,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    backgroundColor: '#0A1026',
    borderWidth: 1,
    borderColor: COLORS.scanBorder,
  },
  permissionFallback: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
    backgroundColor: '#0F1733',
  },
  fallbackIconRing: {
    width: 72,
    height: 72,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.scanAccentSoft,
    borderWidth: 1,
    borderColor: COLORS.scanBracket,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  fallbackSub: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 19,
  },
  fallbackButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  fallbackBtn: {
    minHeight: 42,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blue,
    justifyContent: 'center',
  },
  fallbackBtnAlt: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  fallbackBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  reticleOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleBox: {
    width: 230,
    height: 230,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: COLORS.scanBracket,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: 6,
  },
  scanLine: {
    width: '88%',
    height: 1.5,
    backgroundColor: 'rgba(94, 234, 212, 0.78)',
  },
  controlsArea: {
    gap: SPACING.md,
  },
  promptGroup: {
    alignItems: 'center',
    gap: 2,
  },
  promptTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  promptSub: {
    fontSize: 12,
    color: '#94A3B8',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  hudPill: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.scanBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  zoomStepBtn: {
    width: 44,
  },
  zoomReadout: {
    minWidth: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.scanBracket,
  },
  autoBtn: {
    flex: 1,
    paddingHorizontal: 10,
  },
  photoBtn: {
    flex: 0.9,
    paddingHorizontal: 10,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  ctaButton: {
    height: 52,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
