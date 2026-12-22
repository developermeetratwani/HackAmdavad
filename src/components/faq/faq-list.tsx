import React from 'react';

import { Dropdown } from '@/components/faq/dropdown';
import { questions } from '@/config/faq';

export const FaqList: React.FC = () => {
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
        {questions.map((question, index) => (
          <Dropdown
            key={`question-${index}`}
            index={index}
            question={question.question}
            answer={question.answer}
          />
        ))}
      </div>
    </section>
  );
};
