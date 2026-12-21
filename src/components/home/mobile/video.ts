/** Cloudinary video helpers for the mobile homepage. */

// Small, short previews: ~0.5 MB instead of the full upload
export const PREVIEW = 'q_auto:eco,vc_auto,w_480,du_15';
export const POSTER = 'so_1,w_480,q_auto';

export const cld = (url: string, transform: string, ext: 'mp4' | 'jpg') =>
    url.replace('/video/upload/', `/video/upload/${transform}/`).replace(/\.[a-z0-9]+$/i, '') + `.${ext}`;
