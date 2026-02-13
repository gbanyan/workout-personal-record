import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'zh-TW'] as const,
  defaultLocale: 'zh-TW',
  localePrefix: 'always'
});
