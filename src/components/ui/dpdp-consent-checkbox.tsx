'use client';

import React from 'react';
import Link from 'next/link';

export function DpdpConsentCheckbox({
  id,
  checked,
  onChange,
  includeMinorNotice = true,
  className = '',
}: {
  id: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  includeMinorNotice?: boolean;
  className?: string;
}) {
  const inputProps =
    checked !== undefined && onChange
      ? {
          checked,
          onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
            onChange(e.target.checked),
        }
      : {};

  return (
    <label
      htmlFor={id}
      className={`flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface-page/80 px-3.5 py-2.5 text-[11px] sm:text-xs text-ink-secondary leading-relaxed cursor-pointer ${className}`}
    >
      <input
        id={id}
        type="checkbox"
        required
        {...inputProps}
        className="mt-0.5 size-4 shrink-0 rounded accent-[#F97316] cursor-pointer"
      />
      <span>
        I consent to Amdavad Hacks 2027 processing my details for event
        registration, tickets, and official updates under the{' '}
        <Link
          href="/privacy"
          target="_blank"
          className="text-ink-accent font-bold underline"
        >
          Privacy Policy
        </Link>{' '}
        and{' '}
        <Link
          href="/terms"
          target="_blank"
          className="text-ink-accent font-bold underline"
        >
          Terms &amp; Conditions
        </Link>
        {includeMinorNotice && (
          <>
            {' '}
            (participants aged 14–17 confirm parent/guardian consent under
            India’s DPDP Act, 2023)
          </>
        )}
        .
      </span>
    </label>
  );
}
