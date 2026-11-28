import React from 'react';
import {ExternalLink} from 'lucide-react';
import {AFFILIATE_PRODUCTS, buildAmazonEsUrl} from '../config/affiliate';
import {TranslationBundle} from '../i18n/types';

interface AffiliateShowcaseProps {
  t: TranslationBundle;
}

const ClockProductSvg: React.FC = () => (
  <svg viewBox="0 0 240 180" className="w-full h-full object-cover" aria-hidden="true">
    <rect width="240" height="180" fill="#F1F5F9" />
    <ellipse cx="120" cy="145" rx="84" ry="10" fill="#CBD5E1" opacity="0.55" />
    {/* Clock body */}
    <rect x="34" y="60" width="172" height="78" rx="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
    <rect x="40" y="66" width="160" height="66" rx="6" fill="#0F172A" />
    {/* Rocker levers */}
    <path d="M52 60 L98 48 L108 60 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
    <path d="M132 60 L142 54 L188 60 Z" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
    {/* Dual LCD displays */}
    <rect x="50" y="76" width="62" height="38" rx="4" fill="#D1FAE5" stroke="#34D399" strokeWidth="1" />
    <rect x="128" y="76" width="62" height="38" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
    <text x="81" y="101" textAnchor="middle" fontSize="17" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#064E3B">
      05:00
    </text>
    <text x="159" y="101" textAnchor="middle" fontSize="17" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
      04:52
    </text>
    {/* Center control buttons */}
    <circle cx="120" cy="122" r="4" fill="#D97706" />
    <rect x="74" y="120" width="16" height="4" rx="2" fill="#475569" />
    <rect x="150" y="120" width="16" height="4" rx="2" fill="#475569" />
  </svg>
);

const BookProductSvg: React.FC = () => (
  <svg viewBox="0 0 240 180" className="w-full h-full object-cover" aria-hidden="true">
    <rect width="240" height="180" fill="#F1F5F9" />
    <ellipse cx="120" cy="152" rx="76" ry="9" fill="#CBD5E1" opacity="0.55" />
    {/* Book cover */}
    <rect x="64" y="24" width="108" height="124" rx="6" fill="#1E40AF" stroke="#1E3A8A" strokeWidth="2" />
    <rect x="64" y="24" width="14" height="124" rx="2" fill="#1E3A8A" />
    <rect x="86" y="38" width="74" height="18" rx="2" fill="#FFFFFF" opacity="0.95" />
    <rect x="92" y="44" width="62" height="5" rx="1" fill="#1E40AF" />
    {/* Mini chessboard artwork on cover */}
    <g transform="translate(95, 68)">
      <rect width="56" height="56" fill="#FFFFFF" rx="2" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) =>
          (r + c) % 2 === 1 ? (
            <rect key={`${r}-${c}`} x={c * 14} y={r * 14} width="14" height="14" fill="#1E3A8A" opacity="0.85" />
          ) : null
        )
      )}
      <circle cx="35" cy="21" r="4.5" fill="#D97706" />
    </g>
    {/* Page edges */}
    <rect x="70" y="144" width="98" height="5" rx="1" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
  </svg>
);

export const AffiliateShowcase: React.FC<AffiliateShowcaseProps> = ({t}) => {
  return (
    <section
      id="gear"
      aria-labelledby="affiliate-heading"
      className="no-print bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-5">
        <div>
          <h2 id="affiliate-heading" className="text-xl font-bold text-slate-900">
            {t.affiliate.sectionTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-1">{t.affiliate.sectionSubtitle}</p>
        </div>
        <span className="text-xs text-slate-500 whitespace-nowrap">{t.affiliate.priceNote}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {AFFILIATE_PRODUCTS.map((item) => {
          const copy = t.affiliate.products[item.id];
          const href = buildAmazonEsUrl(item.amazonSearchTerms);

          return (
            <article
              key={item.id}
              className="border border-slate-200 rounded-lg bg-[#F8FAFC] overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300"
            >
              <div>
                <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                  {item.imageSrc ? (
                    <img
                      src={item.imageSrc}
                      alt={copy.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : item.svgType === 'clock' ? (
                    <ClockProductSvg />
                  ) : (
                    <BookProductSvg />
                  )}
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                    <span>{copy.badge}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-slate-700 font-medium">{item.ratingText}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{copy.title}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{copy.subtitle}</p>
                </div>
              </div>

              <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-slate-200/70 bg-white">
                <span className="text-base font-bold font-mono-tabular text-slate-900">{item.priceEur}</span>
                <a
                  href={href}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E40AF] text-white text-xs font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{copy.cta}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100 leading-relaxed">
        {t.affiliate.disclosure}
      </p>
    </section>
  );
};
