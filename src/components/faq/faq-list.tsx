import React from 'react';
import Link from 'next/link';

import { Dropdown } from '@/components/faq/dropdown';
import { questions } from '@/config/faq';

const ESSENTIAL_FAQ_INDICES = [2, 3, 4, 6, 10]; // Eligibility, fees, team size, rounds, finale

export const FaqList: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const visibleQuestions = compact
    ? ESSENTIAL_FAQ_INDICES.map((i) => questions[i]).filter(Boolean)
    : questions;

  return (
    <section
      className="flex flex-col items-center justify-center py-20 md:py-28 w-full px-4 sm:px-8"
      id="faqs"
    >
      <div className="relative w-full max-w-5xl mx-auto">
        {/* Stepwell Squares fixed at top-left */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute top-4 left-4 lg:left-8"
        >
          <div className="relative w-16 h-16">
            <div className="absolute top-0 left-0 w-9 h-9 border border-[#D4A853] bg-[#F97316]/30" />
            <div className="absolute top-7 left-7 w-9 h-9 border border-[#D4A853] bg-[#D4A853]/30" />
          </div>
        </div>

        {/* Centered FAQ Title */}
        <div className="flex flex-col items-center justify-center pb-6 w-full text-center">
          <h2 className="font-normal font-wc-rough-trad text-[#F7F0E4] text-[clamp(3rem,5vw,5.2rem)] leading-tight">
            FAQs
          </h2>
          <p className="text-[#E8D5B5] font-averta-std text-sm sm:text-base mt-2">
            Frequently Asked Questions about Amdavad Hacks 2027
          </p>
        </div>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-5 mt-8">
        {visibleQuestions.map((question, index) => (
          <Dropdown
            key={`question-${index}`}
            index={index}
            question={question.question}
            answer={question.answer}
          />
        ))}
      </div>

      {compact && (
        <Link
          href="/faqs"
          className="mt-10 inline-flex items-center justify-center px-6 py-2.5 rounded bg-[#F97316] text-white border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853,inset_0_0_0_2px_#FB923C] text-sm font-bold hover:brightness-105 active:translate-y-0.5 transition-transform duration-150"
        >
          View All FAQs →
        </Link>
      )}
    </section>
  );
};
