import { Capacitor } from '@capacitor/core';
import { setNativeActive } from './appVisibility';
import { ATLAS_WEB_URL } from './viewState';

export const isNative = Capacitor.isNativePlatform();
export const ATLAS_OPEN_URL_EVENT = 'atlas-open-url';
let pendingAtlasOpenUrl: string | null = null;

export function isCompactViewport() {
  return document.documentElement.classList.contains('native-app') || window.matchMedia('(max-width: 1023px)').matches;
}
export function isAppleMobileBrowser() {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
export function publishAtlasOpenUrl(url: string) {
  if (!url) return;
  pendingAtlasOpenUrl = url;
  window.dispatchEvent(new CustomEvent(ATLAS_OPEN_URL_EVENT, { detail: url }));
}
export function takePendingAtlasOpenUrl() {
  const url = pendingAtlasOpenUrl;
  pendingAtlasOpenUrl = null;
  return url;
}
export function shareBaseUrl() { return isNative || import.meta.env.MODE === 'ios' ? ATLAS_WEB_URL : window.location.href; }
export async function copyText(text: string) {
  if (isNative) {
    const { Clipboard } = await import('@capacitor/clipboard');
    await Clipboard.write({ string: text });
  } else await navigator.clipboard.writeText(text);
}
export async function shareView(url: string) {
  const { Share } = await import('@capacitor/share');
  await Share.share({ title: 'World Daylight Atlas', url, dialogTitle: 'Share this view' });
}
export async function initializeNative() {
  if (!isNative) return;
  const { App } = await import('@capacitor/app');
  await App.addListener('appStateChange', ({ isActive }) => setNativeActive(isActive));
  await App.addListener('appUrlOpen', ({ url }) => publishAtlasOpenUrl(url));
  const launch = await App.getLaunchUrl();
  if (launch?.url) publishAtlasOpenUrl(launch.url);
  const state = await App.getState();
  setNativeActive(state.isActive);
}
