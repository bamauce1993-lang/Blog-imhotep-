import React from 'react';

/**
 * Rendu sécurisé du texte enrichi léger (sans dangerouslySetInnerHTML) :
 * gère **gras**, *italique*, [texte](https://...), les listes (- item) et les citations (> texte).
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const k = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={k} className="font-semibold text-[#1C241E]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={k} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={k}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#1F3D2B] underline decoration-[#B8963E] underline-offset-4 hover:text-[#6B4A33]"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={k}>{part}</React.Fragment>;
  });
}

export const RichTextParagraph: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyIdx: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyIdx}`} className="list-disc pl-6 space-y-1.5 text-[16px] leading-[1.78]">
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${keyIdx}-${i}`)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }
    if (trimmed.startsWith('- ')) {
      listItems.push(trimmed.slice(2));
      return;
    }
    flushList(idx);
    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`bq-${idx}`}
          className="py-4 px-5 border border-[#E8DCC4] bg-[#F2EBD9]/45 font-serif italic text-[20px] leading-snug text-[#1F3D2B]"
        >
          {renderInline(trimmed.slice(2), `bq-${idx}`)}
        </blockquote>
      );
      return;
    }
    blocks.push(
      <p key={`p-${idx}`} className="text-[16px] leading-[1.82] text-[#1C241E]">
        {renderInline(trimmed, `p-${idx}`)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-4">{blocks}</div>;
};
