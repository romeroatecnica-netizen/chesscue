import React, {useEffect} from 'react';
import {
  CANONICAL_ORIGIN,
  LangCode,
  getAllHreflangUrls,
  getCanonicalUrl,
  getLanguageMeta,
} from '../config/site';
import {TranslationBundle} from '../i18n/types';

interface SeoHeadSyncProps {
  lang: LangCode;
  t: TranslationBundle;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const SeoHeadSync: React.FC<SeoHeadSyncProps> = ({lang, t}) => {
  useEffect(() => {
    const meta = getLanguageMeta(lang);
    const canonicalUrl = getCanonicalUrl(lang);

    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    document.title = t.seo.title;

    upsertMeta('name', 'description', t.seo.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', t.seo.title);
    upsertMeta('property', 'og:description', t.seo.description);
    upsertMeta('property', 'og:locale', meta.ogLocale);
    upsertMeta('name', 'twitter:title', t.seo.title);
    upsertMeta('name', 'twitter:description', t.seo.description);

    upsertLink('canonical', canonicalUrl);
    for (const alt of getAllHreflangUrls()) {
      upsertLink('alternate', alt.href, alt.hreflang);
    }

    // Dynamic JSON-LD (WebApplication + HowTo + FAQPage) pointing strictly to CANONICAL_ORIGIN
    const jsonLdId = 'chesscue-structured-data';
    let scriptEl = document.getElementById(jsonLdId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = jsonLdId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }

    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          '@id': `${CANONICAL_ORIGIN}/#webapp`,
          name: 'ChessCue',
          url: canonicalUrl,
          inLanguage: lang,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'All',
          browserRequirements: 'Requires JavaScript',
          description: t.seo.description,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'EUR',
          },
        },
        {
          '@type': 'HowTo',
          '@id': `${CANONICAL_ORIGIN}/#howto`,
          name: t.editorial.heading,
          description: t.editorial.intro,
          inLanguage: lang,
          step: t.editorial.sections.map((sec, idx) => ({
            '@type': 'HowToStep',
            position: idx + 1,
            name: sec.title,
            text: sec.body,
          })),
        },
        {
          '@type': 'FAQPage',
          '@id': `${CANONICAL_ORIGIN}/#faq`,
          inLanguage: lang,
          mainEntity: t.editorial.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.a,
            },
          })),
        },
      ],
    };

    scriptEl.textContent = JSON.stringify(structuredData);
  }, [lang, t]);

  return null;
};
