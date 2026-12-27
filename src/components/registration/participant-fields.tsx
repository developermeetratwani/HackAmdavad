'use client';

import React, { useId } from 'react';
import {
  DIETARY_OPTIONS,
  ExperienceLevel,
  GenderOption,
  ParticipantFormInput,
  ProfileType,
  SKILLS_OPTIONS,
  TSHIRT_SIZES,
  TshirtSize,
} from '@/types/registration';

export interface EmailAvailabilityStatus {
  checking?: boolean;
  available?: boolean;
  message?: string | null;
}

interface ParticipantFieldsProps {
  value: ParticipantFormInput;
  onChange: (next: ParticipantFormInput) => void;
  roleLabel?: string;
  emailStatus?: EmailAvailabilityStatus;
  onEmailBlur?: (email: string) => void;
}

export function sanitizePhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

const INPUT_CLASS =
  'w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] focus-visible:outline-2 focus-visible:outline-[#F97316] transition-colors font-averta-std text-base sm:text-sm';

export function createEmptyParticipant(): ParticipantFormInput {
  return {
    fullName: '',
    email: '',
    phone: '',
    whatsappNumber: '',
    gender: 'prefer-not-to-say',
    profileType: 'college',
    organization: '',
    degreeOrRole: '',
    graduationYear: '2027',
    city: 'Ahmedabad',
    state: 'Gujarat',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    skills: [],
    experienceLevel: 'first-time',
    tshirtSize: 'L',
    dietaryPreference: 'veg',
    emergencyContactName: '',
    emergencyContactPhone: '',
    agreedCodeOfConduct: false,
    agreedTerms: false,
  };
}

export function ParticipantFields({
  value,
  onChange,
  roleLabel = 'Participant',
  emailStatus,
  onEmailBlur,
}: ParticipantFieldsProps) {
  const uid = useId();

  const update = <K extends keyof ParticipantFormInput>(
    field: K,
    fieldValue: ParticipantFormInput[K]
  ) => {
    onChange({ ...value, [field]: fieldValue });
  };

  const toggleSkill = (skill: string) => {
    const exists = value.skills.includes(skill);
    const nextSkills = exists
      ? value.skills.filter((s) => s !== skill)
      : value.skills.length < 8
        ? [...value.skills, skill]
        : value.skills;
    update('skills', nextSkills);
  };

  const orgLabel =
    value.profileType === 'college'
      ? 'College / University Name'
      : value.profileType === 'school'
        ? 'School Name'
        : 'Company / Organization Name';

  const orgPlaceholder =
    value.profileType === 'college'
      ? 'e.g., LD College of Engineering, Nirma University'
      : value.profileType === 'school'
        ? 'e.g., St. Xavier’s High School, Ahmedabad'
        : 'e.g., Independent / Tech Studio';

  return (
    <div className="space-y-7">
      {/* Personal & Contact */}
      <fieldset className="space-y-4">
        <legend className="font-averta-std text-sm font-extrabold uppercase tracking-wider text-ink-accent pb-2 border-b border-border-subtle w-full">
          {roleLabel} Contact Details
        </legend>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${uid}-fullName`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
            >
              Full Name{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <p className="text-xs text-ink-muted mb-1.5">
              Printed on your official E-Ticket &amp; certificate
            </p>
            <input
              id={`${uid}-fullName`}
              name="fullName"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              enterKeyHint="next"
              value={value.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              placeholder="Enter full name"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-email`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
            >
              Email Address{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <p className="text-xs text-ink-muted mb-1.5">
              Confirmation ticket &amp; QR pass sent here
            </p>
            <input
              id={`${uid}-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              value={value.email}
              onChange={(e) => update('email', e.target.value)}
              onBlur={() => onEmailBlur?.(value.email)}
              aria-invalid={emailStatus?.available === false ? true : undefined}
              placeholder="you@example.com"
              className={`${INPUT_CLASS} ${
                emailStatus?.available === false
                  ? '!border-red-500 bg-red-50/40 dark:bg-red-950/30'
                  : emailStatus?.available === true
                    ? '!border-green-500'
                    : ''
              }`}
            />
            {emailStatus?.checking && (
              <p className="text-xs font-semibold text-ink-muted mt-1">
                Checking email availability...
              </p>
            )}
            {!emailStatus?.checking && emailStatus?.available === false && (
              <p
                role="alert"
                className="text-xs font-semibold text-red-700 dark:text-red-300 mt-1"
              >
                {emailStatus.message ||
                  'This email is already registered. Please use a different email.'}
              </p>
            )}
            {!emailStatus?.checking && emailStatus?.available === true && (
              <p className="text-xs font-semibold text-green-700 dark:text-green-300 mt-1">
                Email available
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${uid}-phone`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
            >
              Mobile Number{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <p className="text-xs text-ink-muted mb-1.5">
              Exact 10 digits only (numbers only, no +91 or letters)
            </p>
            <input
              id={`${uid}-phone`}
              name="phone"
              type="tel"
              inputMode="numeric"
              required
              minLength={10}
              maxLength={10}
              pattern="[0-9]{10}"
              autoComplete="tel-national"
              enterKeyHint="next"
              value={value.phone}
              onChange={(e) => {
                const nextPhone = sanitizePhoneInput(e.target.value);
                onChange({
                  ...value,
                  phone: nextPhone,
                  whatsappNumber:
                    !value.whatsappNumber ||
                    value.whatsappNumber === value.phone
                      ? nextPhone
                      : value.whatsappNumber,
                });
              }}
              placeholder="9876543210"
              title="Enter an exact 10-digit numeric mobile number"
              className={INPUT_CLASS}
            />
            {value.phone.length > 0 && value.phone.length < 10 && (
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mt-1">
                {value.phone.length}/10 digits entered
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor={`${uid}-whatsapp`}
                className="block font-averta-std text-sm font-bold text-ink-primary"
              >
                WhatsApp Number{' '}
                <span className="text-[#F97316]" aria-hidden="true">
                  *
                </span>
              </label>
              <button
                type="button"
                onClick={() => update('whatsappNumber', value.phone)}
                className="text-xs font-semibold text-ink-accent hover:underline cursor-pointer"
              >
                Same as mobile
              </button>
            </div>
            <p className="text-xs text-ink-muted mb-1.5">
              Exact 10 digits only for team updates &amp; announcements
            </p>
            <input
              id={`${uid}-whatsapp`}
              name="whatsappNumber"
              type="tel"
              inputMode="numeric"
              required
              minLength={10}
              maxLength={10}
              pattern="[0-9]{10}"
              autoComplete="tel-national"
              enterKeyHint="next"
              value={value.whatsappNumber}
              onChange={(e) =>
                update('whatsappNumber', sanitizePhoneInput(e.target.value))
              }
              placeholder="9876543210"
              title="Enter an exact 10-digit numeric WhatsApp number"
              className={INPUT_CLASS}
            />
            {value.whatsappNumber.length > 0 &&
              value.whatsappNumber.length < 10 && (
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mt-1">
                  {value.whatsappNumber.length}/10 digits entered
                </p>
              )}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${uid}-gender`}
            className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
          >
            Gender
          </label>
          <select
            id={`${uid}-gender`}
            name="gender"
            value={value.gender}
            onChange={(e) => update('gender', e.target.value as GenderOption)}
            className={INPUT_CLASS}
          >
            <option value="prefer-not-to-say">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="non-binary">Non-binary</option>
          </select>
        </div>
      </fieldset>

      {/* Academic / Professional */}
      <fieldset className="space-y-4">
        <legend className="font-averta-std text-sm font-extrabold uppercase tracking-wider text-ink-accent pb-2 border-b border-border-subtle w-full">
          Academic &amp; Location
        </legend>

        <div>
          <span className="block font-averta-std text-sm font-bold text-ink-primary mb-2">
            Current Background{' '}
            <span className="text-[#F97316]" aria-hidden="true">
              *
            </span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'college' as ProfileType, label: 'College Student' },
              { id: 'school' as ProfileType, label: 'School Student' },
              { id: 'professional' as ProfileType, label: 'Professional' },
            ].map((option) => {
              const active = value.profileType === option.id;
              return (
                <label
                  key={option.id}
                  className={`flex items-center justify-center py-3 px-3 rounded-xl border-2 text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#F97316] text-white border-ink-primary/70 shadow-[0_3px_0_0_#171717]'
                      : 'bg-surface-page text-ink-secondary border-border-subtle hover:border-[#D4A853]'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${uid}-profileType`}
                    value={option.id}
                    checked={active}
                    onChange={() => update('profileType', option.id)}
                    className="visually-hidden"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor={`${uid}-organization`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              {orgLabel}{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${uid}-organization`}
              name="organization"
              type="text"
              required
              autoComplete="organization"
              value={value.organization}
              onChange={(e) => update('organization', e.target.value)}
              placeholder={orgPlaceholder}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-degreeOrRole`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              {value.profileType === 'professional'
                ? 'Job Title / Role'
                : value.profileType === 'school'
                  ? 'Grade / Stream'
                  : 'Degree & Branch'}{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${uid}-degreeOrRole`}
              name="degreeOrRole"
              type="text"
              required
              value={value.degreeOrRole}
              onChange={(e) => update('degreeOrRole', e.target.value)}
              placeholder={
                value.profileType === 'professional'
                  ? 'e.g., Full-Stack Developer'
                  : value.profileType === 'school'
                    ? 'e.g., Class 12 Science'
                    : 'e.g., B.Tech Computer Engineering'
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-graduationYear`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              {value.profileType === 'professional'
                ? 'Years of Experience'
                : 'Expected Graduation Year'}
            </label>
            <input
              id={`${uid}-graduationYear`}
              name="graduationYear"
              type="text"
              inputMode={
                value.profileType === 'professional' ? 'text' : 'numeric'
              }
              maxLength={value.profileType === 'professional' ? 16 : 4}
              pattern={
                value.profileType === 'professional' ? undefined : '[0-9]{4}'
              }
              value={value.graduationYear}
              onChange={(e) =>
                update(
                  'graduationYear',
                  value.profileType === 'professional'
                    ? e.target.value
                    : e.target.value.replace(/\D/g, '').slice(0, 4)
                )
              }
              placeholder={
                value.profileType === 'professional'
                  ? 'e.g., 2 years'
                  : 'e.g., 2027'
              }
              title={
                value.profileType === 'professional'
                  ? undefined
                  : 'Enter a 4-digit graduation year'
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-city`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              City{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${uid}-city`}
              name="city"
              type="text"
              required
              autoComplete="address-level2"
              value={value.city}
              onChange={(e) => update('city', e.target.value)}
              placeholder="Ahmedabad"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-state`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              State{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${uid}-state`}
              name="state"
              type="text"
              required
              autoComplete="address-level1"
              value={value.state}
              onChange={(e) => update('state', e.target.value)}
              placeholder="Gujarat"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </fieldset>

      {/* Builder Profile & Skills */}
      <fieldset className="space-y-4">
        <legend className="font-averta-std text-sm font-extrabold uppercase tracking-wider text-ink-accent pb-2 border-b border-border-subtle w-full">
          Hacker Profile &amp; Links
        </legend>

        <div>
          <span className="block font-averta-std text-sm font-bold text-ink-primary mb-1">
            Primary Skills (select up to 8)
          </span>
          <p className="text-xs text-ink-muted mb-2.5">
            Helps mentors &amp; sponsors understand your strengths
          </p>
          <div className="flex flex-wrap gap-2">
            {SKILLS_OPTIONS.map((skill) => {
              const selected = value.skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleSkill(skill)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#171717] text-[#FFF9F0] border-ink-primary/70'
                      : 'bg-surface-page text-ink-secondary border-border-subtle hover:border-[#F97316]'
                  }`}
                >
                  {selected ? '✓ ' : '+ '}
                  {skill}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block font-averta-std text-sm font-bold text-ink-primary mb-2">
            Hackathon Experience
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                id: 'first-time' as ExperienceLevel,
                label: 'First-Time Hacker',
              },
              {
                id: 'intermediate' as ExperienceLevel,
                label: '1–3 Hackathons',
              },
              { id: 'veteran' as ExperienceLevel, label: '4+ Hackathons' },
            ].map((lvl) => {
              const active = value.experienceLevel === lvl.id;
              return (
                <label
                  key={lvl.id}
                  className={`text-center py-2.5 px-3 rounded-xl border-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-surface-tint text-ink-accent border-[#F97316]'
                      : 'bg-surface-input text-ink-secondary border-border-subtle hover:border-[#D4A853]'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${uid}-experience`}
                    value={lvl.id}
                    checked={active}
                    onChange={() => update('experienceLevel', lvl.id)}
                    className="visually-hidden"
                  />
                  {lvl.label}
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor={`${uid}-github`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              GitHub Profile
            </label>
            <input
              id={`${uid}-github`}
              name="githubUrl"
              type="url"
              inputMode="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value.githubUrl || ''}
              onChange={(e) => update('githubUrl', e.target.value)}
              placeholder="https://github.com/username"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-linkedin`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              LinkedIn Profile
            </label>
            <input
              id={`${uid}-linkedin`}
              name="linkedinUrl"
              type="url"
              inputMode="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value.linkedinUrl || ''}
              onChange={(e) => update('linkedinUrl', e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-portfolio`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              Portfolio / Resume Link
            </label>
            <input
              id={`${uid}-portfolio`}
              name="portfolioUrl"
              type="url"
              inputMode="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value.portfolioUrl || ''}
              onChange={(e) => update('portfolioUrl', e.target.value)}
              placeholder="https://your-site.dev"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </fieldset>

      {/* Event Logistics & Safety */}
      <fieldset className="space-y-4">
        <legend className="font-averta-std text-sm font-extrabold uppercase tracking-wider text-ink-accent pb-2 border-b border-border-subtle w-full">
          Onsite Logistics &amp; Emergency Contact
        </legend>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${uid}-tshirt`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              T-Shirt Size{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id={`${uid}-tshirt`}
              name="tshirtSize"
              required
              value={value.tshirtSize}
              onChange={(e) =>
                update('tshirtSize', e.target.value as TshirtSize)
              }
              className={INPUT_CLASS}
            >
              {TSHIRT_SIZES.map((sz) => (
                <option key={sz} value={sz}>
                  {sz} (Unisex Regular Fit)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${uid}-dietary`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              Dietary Preference{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id={`${uid}-dietary`}
              name="dietaryPreference"
              required
              value={value.dietaryPreference}
              onChange={(e) =>
                update(
                  'dietaryPreference',
                  e.target.value as ParticipantFormInput['dietaryPreference']
                )
              }
              className={INPUT_CLASS}
            >
              {DIETARY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${uid}-emergencyName`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              Emergency Contact Name{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${uid}-emergencyName`}
              name="emergencyContactName"
              type="text"
              required
              value={value.emergencyContactName}
              onChange={(e) => update('emergencyContactName', e.target.value)}
              placeholder="Parent / Guardian / Relative Name"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-emergencyPhone`}
              className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
            >
              Emergency Contact Phone{' '}
              <span className="text-[#F97316]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${uid}-emergencyPhone`}
              name="emergencyContactPhone"
              type="tel"
              inputMode="numeric"
              required
              minLength={10}
              maxLength={10}
              pattern="[0-9]{10}"
              value={value.emergencyContactPhone}
              onChange={(e) =>
                update(
                  'emergencyContactPhone',
                  sanitizePhoneInput(e.target.value)
                )
              }
              placeholder="9876543210"
              title="Enter an exact 10-digit numeric emergency contact phone number"
              className={INPUT_CLASS}
            />
            {value.emergencyContactPhone.length > 0 &&
              value.emergencyContactPhone.length < 10 && (
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mt-1">
                  {value.emergencyContactPhone.length}/10 digits entered
                </p>
              )}
          </div>
        </div>
      </fieldset>

      {/* Agreements */}
      <fieldset className="space-y-3 rounded-2xl bg-surface-page border border-border-subtle p-4">
        <legend className="sr-only">Code of Conduct and Rules Consent</legend>
        <label className="flex items-start gap-3 cursor-pointer text-sm text-ink-primary">
          <input
            type="checkbox"
            required
            checked={value.agreedCodeOfConduct}
            onChange={(e) => update('agreedCodeOfConduct', e.target.checked)}
            className="mt-0.5 size-4 accent-[#F97316] shrink-0"
          />
          <span>
            I agree to follow the{' '}
            <a
              href="/code-of-conduct"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-ink-accent underline underline-offset-2"
            >
              Amdavad Hacks 2027 Code of Conduct
            </a>{' '}
            and maintain an inclusive, respectful, plagiarism-free hacking
            environment. <span className="text-[#F97316]">*</span>
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer text-sm text-ink-primary">
          <input
            type="checkbox"
            required
            checked={value.agreedTerms}
            onChange={(e) => update('agreedTerms', e.target.checked)}
            className="mt-0.5 size-4 accent-[#F97316] shrink-0"
          />
          <span>
            I confirm that the above details are accurate and acknowledge that
            the <strong>₹99/person ticket covers Round 1 (Online)</strong>; fees
            for shortlisted Round 2 finalists will be declared later.{' '}
            <span className="text-[#F97316]">*</span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}
