import Image from 'next/image';
import { Icon } from '@/components/Icon';

type Props = {
  /** A file under public/, or null while the photo has not been supplied. */
  src: string | null;
  alt: string;
  /** Set for the photo seen first on a page. */
  priority?: boolean;
  /** A small picture in a list: a missing photo shows its icon only. */
  compact?: boolean;
};

/** A photo, or a marked space of the same shape that says what belongs there. */
export function Photo({ src, alt, priority = false, compact = false }: Props) {
  if (!src) {
    return (
      <span className="photo photo-space" role="img" aria-label={alt}>
        <Icon name="photo" size={26} />
        {compact ? null : <span>{alt}</span>}
      </span>
    );
  }
  return <Image className="photo" src={src} alt={alt} width={1200} height={1500} loading={priority ? 'eager' : 'lazy'} unoptimized />;
}
