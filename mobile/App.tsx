import React, { useEffect, useState } from 'react';
import { Alert, BackHandler, Linking, NativeModules, PermissionsAndroid, Platform, StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { isARSupportedOnDevice, requestRequiredPermissions } from '@reactvision/react-viro';
import { fetchARCatalog, mapCatalogToARProducts, restoreSession, signOut } from './src/api/nestt-api';
import { arProducts, getARProduct, setARProducts, type ARProduct } from './src/catalog/ar-products';
import { EntryFlow, ReadyScreen, SplashScreen, type NesttUser } from './src/screens/EntryFlow';
import { RoomARScreen } from './src/screens/RoomARScreen';
import { SavedDesignsScreen } from './src/screens/SavedDesignsScreen';
import { beginRoom, beginRoomFromDesign } from './src/state/ar-room-store';
import type { LocalDesign } from './src/storage/local-designs';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';

type Screen = 'ready' | 'ar' | 'saved';
function NesttApp() {
  const [user, setUser] = useState<NesttUser | null>(null);
  const [guest, setGuest] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const [starting, setStarting] = useState(true);
  const [screen, setScreen] = useState<Screen>('ready');
  const [products, setProducts] = useState<ARProduct[]>(arProducts);
  const [design, setDesign] = useState<LocalDesign | null>(null);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    let active = true;
    const delay = new Promise<void>((resolve) => setTimeout(resolve, 2800));
    void Promise.all([restoreSession().catch(() => null), delay]).then(([session]) => {
      if (active) { setUser(session?.user ?? null); setStarting(false); }
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    void fetchARCatalog(controller.signal).then(mapCatalogToARProducts).then((catalog) => {
      if (!controller.signal.aborted) { const available = [...catalog, ...arProducts]; setARProducts(available); setProducts(available); }
    }).catch(() => undefined).finally(() => clearTimeout(timeout));
    return () => { controller.abort(); clearTimeout(timeout); };
  }, []);
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'ready') return false;
      setScreen('ready'); setDesign(null); return true;
    });
    return () => listener.remove();
  }, [screen]);
  async function openAR(saved?: LocalDesign) {
    if (opening) return;
    const product = saved ? saved.room.items.map((item) => getARProduct(item.productVariantId ?? item.slug ?? '')).find((item) => item?.placement === 'floor') : products.find((item) => item.placement === 'floor');
    if (!product) { Alert.alert('Furniture unavailable', 'No compatible furniture was found.'); return; }
    setOpening(true);
    try {
      let cameraAllowed: boolean;
      if (Platform.OS === 'android') {
        const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
        cameraAllowed = status === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        cameraAllowed = Boolean((await requestRequiredPermissions(['camera'])).camera);
      }
      if (!cameraAllowed) { Alert.alert('Camera access needed', 'Allow camera access to use AR. You can also enable it in app settings.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Open settings', onPress: () => { void Linking.openSettings(); } }]); return; }
      try {
        if (Platform.OS === 'android') {
          let status = 'UNKNOWN_CHECKING';
          for (let attempt = 0; attempt < 5; attempt++) {
            status = await NativeModules.NesttOrientation.checkARAvailability() as string;
            if (!['UNKNOWN_CHECKING', 'UNKNOWN_TIMED_OUT'].includes(status)) break;
            await new Promise<void>((resolve) => setTimeout(resolve, 700));
          }
          if (status === 'SUPPORTED_NOT_INSTALLED' || status === 'SUPPORTED_APK_TOO_OLD') {
            Alert.alert('Google Play Services for AR needed', 'This device supports AR, but Google Play Services for AR needs to be installed or updated.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Open Play Store', onPress: () => { void Linking.openURL('https://play.google.com/store/apps/details?id=com.google.ar.core'); } }]);
            return;
          }
          if (status !== 'SUPPORTED_INSTALLED') throw new Error(status);
        } else {
          const support = await isARSupportedOnDevice();
          if (!support.isARSupported) throw new Error('UNSUPPORTED_DEVICE_NOT_CAPABLE');
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        if (reason === 'UNSUPPORTED_DEVICE_NOT_CAPABLE') {
          Alert.alert('AR not supported on this phone', 'Camera access is allowed, but this phone does not support ARCore floor tracking. Please use an ARCore-supported phone.');
        } else {
          Alert.alert('Could not check AR support', `Camera access is allowed, but AR support could not be confirmed (${reason}). Check your internet connection and try again.`);
        }
        return;
      }
      if (Platform.OS === 'android' && await NativeModules.NesttOrientation.emulatorRendererEnabled()) {
        if (saved) { Alert.alert('Not available in emulator test', 'Saved room layouts can be reopened on a supported phone.'); return; }
        await NativeModules.NesttOrientation.openEmulatorAR();
        return;
      }
      if (saved) beginRoomFromDesign(saved.room); else beginRoom(product.id);
      setDesign(saved ?? null); setScreen('ar');
    } catch { Alert.alert('Could not start AR', 'Check camera access and device support, then try again.'); }
    finally { setOpening(false); }
  }
  function exitAccount() {
    setScreen('ready'); setWelcome(true); setGuest(false);
    void signOut().finally(() => setUser(null));
  }
  if (starting) return <SplashScreen />;
  if (!user && !guest) return <EntryFlow initialWelcome={welcome} onGuest={() => setGuest(true)} onAuthenticated={(account) => { setUser(account); setGuest(false); }} />;
  return <View style={{ flex: 1 }}><StatusBar barStyle="dark-content" backgroundColor="#f8f6f2" />{screen === 'ar' ? <RoomARScreen products={products} initialDesign={design} onClose={() => { setDesign(null); setScreen('ready'); }} /> : screen === 'saved' ? <SavedDesignsScreen onBack={() => setScreen('ready')} onOpen={(saved) => { void openAR(saved); }} /> : <ReadyScreen user={user} onStart={() => { void openAR(); }} onSavedDesigns={() => setScreen('saved')} onSignOut={exitAccount} onLogin={() => { setWelcome(true); setGuest(false); }} />}</View>;
}
export default function App() { return <AppErrorBoundary><SafeAreaProvider><NesttApp /></SafeAreaProvider></AppErrorBoundary>; }
