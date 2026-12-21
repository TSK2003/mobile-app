import { getFirebaseStorage } from './firebase';
import { logger } from '@/utils/errors';

/**
 * Uploads a user's profile image to Firebase Storage under their own UID folder
 * and returns the download URL.
 */
export async function uploadProfilePhoto(uid: string, localUri: string): Promise<string> {
  try {
    const ref = getFirebaseStorage().ref(`profilePhotos/${uid}/avatar.jpg`);
    await ref.putFile(localUri, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=86400',
    });
    return await ref.getDownloadURL();
  } catch (error) {
    logger.error('StorageService', 'Profile photo upload failed', error);
    throw error;
  }
}
