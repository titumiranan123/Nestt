import FileShare from 'react-native-share';
import { designImageUri, type LocalDesign } from '../storage/local-designs';

export async function shareDesign(design: LocalDesign) {
  const image = designImageUri(design);
  if (!image) throw new Error('This design does not have a photo to share.');
  await FileShare.open({ title: design.title, url: image, type: /\.jpe?g$/i.test(image) ? 'image/jpeg' : 'image/png', failOnCancel: false });
}
