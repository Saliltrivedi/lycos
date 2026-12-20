import Image, { type ImageProps } from 'next/image';
import { SHIMMER } from '@/lib/utils';

/** next/image with a blur placeholder and a graceful fallback when the src is empty. */
export default function Img({ src, alt, ...rest }: Omit<ImageProps, 'src'> & { src?: string | null }) {
  if (!src) {
    return <span className="skeleton d-block w-100 h-100" style={{ animation: 'none', borderRadius: 0 }} role="img" aria-label={alt} />;
  }
  // `fill` images always crop (never stretch) unless a caller overrides object-fit.
  const style = rest.fill ? { objectFit: 'cover' as const, ...rest.style } : rest.style;
  return <Image src={src} alt={alt} placeholder="blur" blurDataURL={SHIMMER} {...rest} style={style} />;
}
