'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';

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
    <div className="relative w-full max-w-2xl mx-auto mt-6 px-4">
      {/* Heritage Orange & Gold Folder Tab */}
      <div className="flex items-end pl-4">
        <div className="h-5 w-28 sm:w-36 rounded-t-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] border-t-2 border-l-2 border-r-2 border-[#D4A853] flex items-center justify-center">
          <span className="w-10 h-1 rounded-full bg-[#FFF9F0]/70" />
        </div>
      </div>

      {/* Main Folder Container */}
      <div className="rounded-2xl rounded-tl-none border-2 border-[#D4A853] bg-[#F97316] p-1 shadow-[0_10px_28px_-12px_rgba(249,115,22,0.45)] transition-all">
        {/* Clickable Question Header */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="w-full text-left bg-[#171717] hover:bg-[#24211E] rounded-xl px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors border border-[#D4A853]/40"
        >
          <h3 className="font-averta-std text-[#FFF9F0] font-semibold text-base sm:text-lg mb-0 leading-snug">
            {question}
          </h3>
          <span className="shrink-0 w-8 h-8 rounded-full bg-[#F97316]/15 border border-[#D4A853]/60 flex items-center justify-center">
            <Plus
              size={20}
              color="#D4A853"
              className={`transition-transform duration-300 ${
                isOpen ? 'rotate-45 text-[#F97316]' : 'rotate-0'
              }`}
            />
          </span>
        </button>

        {/* Smooth Auto-Height Answer Drawer (stays mounted in DOM for crawlability) */}
        <motion.div
          id={panelId}
          initial={false}
          animate={{
            height: isOpen ? 'auto' : 0,
            opacity: isOpen ? 1 : 0,
          }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          aria-hidden={!isOpen}
          className="overflow-hidden"
        >
          <div className="mt-1.5 rounded-xl bg-[#FFF9F0] border border-[#D4A853] px-5 py-4">
            <p className="font-averta-std text-[#171717] text-sm sm:text-base leading-relaxed mb-0">
              {answer}
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
