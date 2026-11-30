import React from 'react';

/**
 * Renders a person's display name while styling any trailing parenthetical
 * nickname (e.g., "(Max)") in a flowing cursive script font.
 */
export function StyledName({
  name,
  nicknameClassName = 'font-cursive-script text-[1.4em] font-normal text-[#F97316] ml-1 inline-block leading-none tracking-normal',
}: {
  name?: string;
  nicknameClassName?: string;
}) {
  if (!name) return null;
  const match = name.match(/^(.*?)\s*(\([^)]+\))$/);
  if (!match) return <>{name}</>;

  const [, baseName, nick] = match;
  return (
    <>
      {baseName}{' '}
      <span className={nicknameClassName}>{nick}</span>
    </>
  );
}
