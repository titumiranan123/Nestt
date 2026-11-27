import { Share as NativeShare } from 'react-native';
import FileShare from 'react-native-share';
import { WEB_BASE_URL } from '../config';
import { saveARDesign } from '../api/nestt-api';
import { designImageUri, type LocalDesign, type RoomLayout } from '../storage/local-designs';

function toPreviewRoom(room: RoomLayout) {
  return {
    ...room,
    items: room.items.map((item) => ({ ...item, y: 0, rotation: item.rotation * Math.PI / 180 })),
  };
}

export function designPreviewUrl(room: RoomLayout) {
  return `${WEB_BASE_URL.replace(/\/$/, '')}/room-planner?design=${encodeURIComponent(JSON.stringify(toPreviewRoom(room)))}`;
}

export async function shareDesign(design: LocalDesign) {
  let url = designPreviewUrl(design.room);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const { shareId } = await saveARDesign(design.title, toPreviewRoom(design.room), true, controller.signal);
    if (shareId) url = `${WEB_BASE_URL.replace(/\/$/, '')}/room-planner?share=${encodeURIComponent(shareId)}`;
  } catch { /* The link still carries the layout when the service is unavailable. */ }
  finally { clearTimeout(timeout); }
  const image = designImageUri(design);
  if (image) {
    const type = /\.jpe?g$/i.test(image) ? 'image/jpeg' : 'image/png';
    await FileShare.open({ title: design.title, subject: design.title, message: `See my Nestt room design: ${url}`, url: image, type, failOnCancel: false });
  } else {
    await NativeShare.share({ title: design.title, message: `See my Nestt room design: ${url}`, url });
  }
}
