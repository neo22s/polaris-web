export const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const href = (path = '/'): string =>
  `${base}${path.startsWith('/') ? path : `/${path}`}`;

export const homeHref = (lang: 'en' | 'es'): string =>
  lang === 'es' ? href('/es/') : href('/');

export const docsHref = (lang: 'en' | 'es', slug = ''): string => {
  const prefix = lang === 'es' ? '/es/docs' : '/docs';
  const suffix = slug === '' ? '/' : `/${slug}/`;

  return href(prefix + suffix);
};

export const switchHref = (lang: 'en' | 'es', slug?: string): string => {
  const other = lang === 'en' ? 'es' : 'en';

  return slug === undefined ? homeHref(other) : docsHref(other, slug);
};

export const languageLabel = (lang: 'en' | 'es'): string =>
  lang === 'en' ? 'Español' : 'English';

export const languageCode = (lang: 'en' | 'es'): string =>
  lang === 'en' ? 'ES' : 'EN';
