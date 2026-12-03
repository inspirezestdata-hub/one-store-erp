import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Uploads a local Expo ImagePicker URI to Firebase Cloud Storage and returns its download URL.
 */
export async function uploadImageToStorage(
  localUri: string,
  storagePath: string
): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();
  const storageRef = ref(storage, storagePath);
  const metadata = {
    contentType: blob.type && blob.type.startsWith('image/') ? blob.type : 'image/jpeg',
  };
  await uploadBytes(storageRef, blob, metadata);
  return getDownloadURL(storageRef);
}
