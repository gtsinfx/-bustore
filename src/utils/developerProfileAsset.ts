export const DEV_GOOGLE_26_PROFILE_PNG = '/assets/developer-google-2.6-profile.png';
export const DEV_GOOGLE_26_PROFILE_SVG = '/assets/developer-google-2.6-profile.svg';
export const DEV_GOOGLE_26_DOWNLOAD_PNG_NAME = 'Developer_Google_2.6_Profile.png';
export const DEV_GOOGLE_26_DOWNLOAD_SVG_NAME = 'Developer_Google_2.6_Profile.svg';

export interface ProfileSubject {
  displayName: string;
  handle: string;
  subtitle?: string;
}

export async function downloadDeveloperProfileToDevice(
  format: 'png' | 'svg' = 'png'
): Promise<{ ok: boolean; fileName: string; byteSize: number }> {
  const sourceUrl = format === 'svg' ? DEV_GOOGLE_26_PROFILE_SVG : DEV_GOOGLE_26_PROFILE_PNG;
  const fileName =
    format === 'svg' ? DEV_GOOGLE_26_DOWNLOAD_SVG_NAME : DEV_GOOGLE_26_DOWNLOAD_PNG_NAME;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, fileName, byteSize: 0 };
  }

  try {
    const response = await fetch(sourceUrl, { cache: 'force-cache' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

    return { ok: true, fileName, byteSize: blob.size };
  } catch {
    try {
      const link = document.createElement('a');
      link.href = sourceUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return { ok: true, fileName, byteSize: 0 };
    } catch {
      return { ok: false, fileName, byteSize: 0 };
    }
  }
}
