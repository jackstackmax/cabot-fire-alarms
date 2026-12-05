export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

export const CABOT_LOGO_URL = withBase('assets/aistudio/cabotfire_logo.png');
export const CABOT_LOGO_WHITE_URL = withBase('assets/aistudio/cabotfire_logo_white.png');
