import React, { useMemo, useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    Modal,
    TouchableOpacity,
    Platform,
    useWindowDimensions,
} from 'react-native';
import {
    Camera,
    useCameraDevice,
    useCameraPermission,
    useCodeScanner,
} from 'react-native-vision-camera';
import ScreenWrapper from '../components/UI/screenWrapper';

export default function ScanTicketScreen() {
    /* ▸ geometry for focus square (70 % of width) */
    const { width: winW, height: winH } = useWindowDimensions();
    const sizeRatio = 0.8;                     // 70 %
    const roi = useMemo(
        () => ({
            x: (1 - sizeRatio) / 2,                // 0–1 coords
            y: (1 - (sizeRatio * winW) / winH) / 2,
            width: sizeRatio,
            height: (sizeRatio * winW) / winH,
        }),
        [winW, winH],
    );

    /* ▸ state */
    const device = useCameraDevice('back');
    const { hasPermission, requestPermission } = useCameraPermission();
    const [isActive, setIsActive] = useState(true);
    const [show, setShow] = useState(false);
    const [value, setValue] = useState(null);

    /* ▸ helper – is centre inside ROI (all normalised) */
    const inROI = (code, frame) => {
        // centre of code in normalised coords
        const cx = (code.frame.x + code.frame.width / 2) / frame.width;
        const cy = (code.frame.y + code.frame.height / 2) / frame.height;
        return (
            cx >= roi.x &&
            cx <= roi.x + roi.width &&
            cy >= roi.y &&
            cy <= roi.y + roi.height
        );
    };

    /* ▸ code scanner */
    const scanner = useCodeScanner({
        codeTypes: ['qr', 'ean-13', 'upc-a', 'code-128'],
        regionOfInterest: roi,                 // iOS‑optimised
        onCodeScanned: (codes, frame) => {
            const hit = codes.find(c => inROI(c, frame)); // universal filter
            if (hit) {
                setValue(hit.value);
                setShow(true);
                setIsActive(false);                // pause preview
            }
        },
    });

    useEffect(() => {
        if (hasPermission === false) requestPermission();
    }, [hasPermission, requestPermission]);

    const close = () => {
        setShow(false);
        setValue(null);
        setIsActive(true);                     // resume preview
    };

    if (!device || hasPermission === false)
        return (
            <View style={styles.center}>
                <Text>Requesting camera permission…</Text>
            </View>
        );

    /* ▸ pixel values for overlay */
    const boxW = winW * sizeRatio;
    const boxH = boxW;                       // square
    const left = (winW - boxW) / 2;
    const top = (winH - boxH) / 2.5;

    return (
        <ScreenWrapper title="Scan">
            <Camera
                style={styles.camera}
                device={device}
                isActive={isActive}
                codeScanner={scanner}
            />

            {/* focus box */}
            <View
                pointerEvents="none"
                style={[
                    styles.box,
                    { width: boxW, height: boxH, left, top },
                ]}
            />

            {/* dimmed slabs */}
            <View style={[styles.dim, { height: top }]} />
            <View style={[styles.dim, { top: top + boxH, height: winH - (top + boxH) }]} />
            <View style={[styles.dim, { top, height: boxH, width: left }]} />
            <View style={[styles.dim, { top, height: boxH, left: left + boxW, width: left }]} />

            {/* modal */}
            <Modal transparent visible={show} animationType="fade" statusBarTranslucent>
                <View style={styles.modalBG}>
                    <View style={styles.card}>
                        <Text style={styles.label}>Scanned value</Text>
                        <Text selectable style={styles.result}>{value}</Text>
                        <TouchableOpacity style={styles.btn} onPress={close}>
                            <Text style={styles.btnTxt}>OK</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </ScreenWrapper>
    );
}

/* ▸ styles */
const styles = StyleSheet.create({
    camera: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    box: { position: 'absolute', borderWidth: 2, borderColor: '#00E0FF', borderRadius: 5 },
    dim: { position: 'absolute', width: '100%', backgroundColor: 'rgba(0,0,0,0.55)' },
    modalBG: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
    card: { backgroundColor: '#fff', borderRadius: 14, padding: 24, maxWidth: 380, width: '100%' },
    label: { fontSize: 14, color: '#666', textTransform: 'uppercase' },
    result: { fontSize: 18, fontWeight: '600', marginVertical: 16, color: '#222' },
    btn: { alignSelf: 'flex-end', backgroundColor: Platform.OS === 'ios' ? '#007AFF' : '#2196F3', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
    btnTxt: { color: '#fff', fontSize: 15, fontWeight: '600' },
});