import React, {useState} from 'react';
import {ChevronDown, ExternalLink} from 'lucide-react';
import {TranslationBundle} from '../i18n/types';

interface EditorialSeoSectionProps {
  t: TranslationBundle;
}

export const EditorialSeoSection: React.FC<EditorialSeoSectionProps> = ({t}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      id="guide"
      aria-labelledby="editorial-heading"
      className="no-print space-y-8"
    >
      {/* Practical Training & Challenge Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8">
        <h2 id="editorial-heading" className="text-2xl font-bold text-slate-900 text-balance">
          {t.editorial.heading}
        </h2>
        <p className="text-base text-slate-600 mt-2.5 max-w-3xl leading-relaxed">
          {t.editorial.intro}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-7">
          {t.editorial.sections.map((sec, idx) => (
            <div key={idx} className="border-t border-slate-200 pt-4">
              <h3 className="text-base font-bold text-slate-900">{sec.title}</h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </div>

        {/* Challenge Format Ideas */}
        <div className="mt-8 pt-6 border-t border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">{t.editorial.formatsTitle}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {t.editorial.formats.map((fmt, idx) => (
              <div key={idx} className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-4">
                <h4 className="text-sm font-bold text-slate-900">{fmt.title}</h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{fmt.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Transparent Client-Side Architecture Notice */}
        <div className="mt-6 rounded-lg bg-[#F8FAFC] border border-slate-200 px-4 py-3 text-xs text-slate-600 leading-relaxed">
          {t.editorial.transparentNotice}
        </div>
      </div>

      {/* Interactive FAQ Accordion */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8">
        <h2 className="text-xl font-bold text-slate-900 mb-4">{t.editorial.faqTitle}</h2>
        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {t.editorial.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-start hover:text-[#1E40AF] transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-900">{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="pb-4 text-sm text-slate-600 leading-relaxed animate-settle">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Related Bastelar Ecosystem Links */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">{t.related.heading}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <a
            href="https://chessscoutai.bastelar.com"
            target="_blank"
            rel="noopener noreferrer"
            className="group border border-slate-200 rounded-lg p-4 bg-[#F8FAFC] hover:border-[#1E40AF] transition-colors flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 group-hover:text-[#1E40AF] transition-colors">
                ChessScoutAI — chessscoutai.bastelar.com
              </div>
              <p className="text-xs text-slate-600 mt-1">{t.related.chessScoutDesc}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E40AF] whitespace-nowrap shrink-0">
              {t.related.visitLabel}
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </a>

          <a
            href="https://logicmathcue.bastelar.com"
            target="_blank"
            rel="noopener noreferrer"
            className="group border border-slate-200 rounded-lg p-4 bg-[#F8FAFC] hover:border-[#1E40AF] transition-colors flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 group-hover:text-[#1E40AF] transition-colors">
                LogicMathCue — logicmathcue.bastelar.com
              </div>
              <p className="text-xs text-slate-600 mt-1">{t.related.logicMathDesc}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E40AF] whitespace-nowrap shrink-0">
              {t.related.visitLabel}
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
};
