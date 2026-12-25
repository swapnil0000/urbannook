// A gallery entry that is an .mp4 URL is a video slide (a variant's 3D flip loop); everything else is an image.
export const isVideoSrc = (src) => typeof src === 'string' && /\.mp4(\?|$)/i.test(src);
