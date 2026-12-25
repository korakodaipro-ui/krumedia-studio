export interface ParsedVideo {
  kind: 'youtube' | 'gdrive' | 'vimeo' | 'direct' | 'external' | 'empty';
  embedUrl: string;
  originalUrl: string;
}

/**
 * Validates that a URL is either empty or an http/https URL, blocking javascript: or data: protocols.
 */
export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Normalizes an image link (including Google Drive share links) into a directly displayable URL.
 * Returns empty string when no valid image URL has been set by the teacher.
 */
export function resolveImageUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !isSafeMediaUrl(trimmed)) return '';

  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w1600`;
  }

  const driveIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/);
  if (driveIdMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w1600`;
  }

  return trimmed;
}

/**
 * Parses YouTube, Google Drive, Vimeo, or direct MP4/WebM links into embeddable players.
 */
export function parseVideoUrl(rawUrl: string): ParsedVideo {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !isSafeMediaUrl(trimmed)) {
    return { kind: 'empty', embedUrl: '', originalUrl: '' };
  }

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`,
      originalUrl: trimmed,
    };
  }

  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return {
      kind: 'gdrive',
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      originalUrl: trimmed,
    };
  }

  const driveOpenMatch = trimmed.match(/drive\.google\.com\/open\?(?:.*&)?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return {
      kind: 'gdrive',
      embedUrl: `https://drive.google.com/file/d/${driveOpenMatch[1]}/preview`,
      originalUrl: trimmed,
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      originalUrl: trimmed,
    };
  }

  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return {
      kind: 'direct',
      embedUrl: trimmed,
      originalUrl: trimmed,
    };
  }

  return {
    kind: 'external',
    embedUrl: trimmed,
    originalUrl: trimmed,
  };
}
