import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  useCameraDevice,
  useObjectOutput,
  isScannedCode,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { requestCamera } from '../../utils/permissions';

interface QRScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScan: (value: string) => void;
  title?: string;
}

/**
 * Full-screen QR scanner used to mark student attendance by scanning their QR.
 * Uses react-native-vision-camera v5's object-output scanning API.
 */
export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  visible,
  onClose,
  onScan,
  title = 'Scan student QR',
}) => {
  const device = useCameraDevice('back');
  const [granted, setGranted] = useState(false);
  const lastScan = useRef(0);

  useEffect(() => {
    if (visible) {
      requestCamera().then(setGranted);
    }
  }, [visible]);

  const objectOutput = useObjectOutput({
    types: ['qr'],
    onObjectsScanned: objects => {
      const now = Date.now();
      // Debounce repeated reads of the same code.
      if (now - lastScan.current < 1500) {
        return;
      }
      const code = objects.find(isScannedCode);
      const value = code?.value;
      if (value) {
        lastScan.current = now;
        onScan(value);
      }
    },
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {granted && device ? (
          <Camera
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={visible}
            outputs={[objectOutput]}
          />
        ) : (
          <View style={styles.fallback}>
            <Icon name="camera-off" size={48} color="#fff" />
            <Text style={styles.fallbackText}>
              {device ? 'Camera permission needed' : 'No camera available'}
            </Text>
          </View>
        )}

        <View style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topRow}>
            <Text style={styles.title}>{title}</Text>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={12}>
              <Icon name="close" size={26} color="#fff" />
            </Pressable>
          </View>
          <View style={styles.frame} />
          <Text style={styles.hint}>Align the QR code within the frame</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  fallback: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fallbackText: { color: '#fff', marginTop: 12, fontSize: 15 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topRow: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: '#fff', fontSize: 18, fontWeight: '800' },
  closeBtn: { padding: 4 },
  frame: {
    width: 240,
    height: 240,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: colors.accent,
    backgroundColor: 'transparent',
  },
  hint: { color: '#fff', marginTop: 24, fontSize: 14, opacity: 0.9 },
});
