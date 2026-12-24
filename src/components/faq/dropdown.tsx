'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';

type DropdownProps = {
  index?: number;
  question: string;
  answer: string;
};

export const Dropdown: React.FC<DropdownProps> = ({
  index = 0,
  question,
  answer,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = `faq-answer-${index}`;

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      {/* Heritage Orange & Gold Folder Tab */}
      <div className="flex items-end pl-4">
        <div className="h-4.5 w-28 sm:w-36 rounded-t-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] border-t-2 border-l-2 border-r-2 border-[#D4A853] flex items-center justify-center">
          <span className="w-10 h-1 rounded-full bg-[#FFF9F0]/75" />
        </div>
      </div>

      {/* Main Folder Container */}
      <div className="rounded-2xl rounded-tl-none border-2 border-[#D4A853] bg-[#F97316] p-1 shadow-[0_10px_28px_-12px_rgba(249,115,22,0.4)] transition-all">
        {/* Clickable Question Header */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="w-full text-left bg-[#1A1714] hover:bg-[#24201C] rounded-xl px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors border border-[#D4A853]/40"
        >
          <h3 className="font-averta-std text-[#F7F0E4] font-semibold text-base sm:text-lg mb-0 leading-snug">
            {question}
          </h3>
          <span className="shrink-0 w-8 h-8 rounded-full bg-[#F97316]/15 border border-[#D4A853]/60 flex items-center justify-center">
            <Plus
              size={20}
              className={`text-[#E5BC66] transition-transform duration-300 ${
                isOpen ? 'rotate-45 text-[#FB923C]' : 'rotate-0'
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {/* Smooth Auto-Height Answer Drawer (stays mounted for crawlability) */}
        <motion.div
          id={panelId}
          initial={false}
          animate={{
            height: isOpen ? 'auto' : 0,
            opacity: isOpen ? 1 : 0,
          }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden={!isOpen}
          className="overflow-hidden"
        >
          <div className="mt-1.5 rounded-xl bg-surface-card border border-border-gold px-5 py-4">
            <p className="font-averta-std text-ink-primary text-sm sm:text-base leading-relaxed mb-0">
              <HighlightPrizeText text={answer} />
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
