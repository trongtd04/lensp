import { useId } from 'react';
import { KeyRound } from 'lucide-react';
import claudeSvg from '@lobehub/icons-static-svg/icons/claude-color.svg?raw';
import deepseekSvg from '@lobehub/icons-static-svg/icons/deepseek-color.svg?raw';
import geminiSvg from '@lobehub/icons-static-svg/icons/gemini-color.svg?raw';
import grokSvg from '@lobehub/icons-static-svg/icons/grok.svg?raw';
import openaiSvg from '@lobehub/icons-static-svg/icons/openai.svg?raw';
import openrouterSvg from '@lobehub/icons-static-svg/icons/openrouter-color.svg?raw';
import qwenSvg from '@lobehub/icons-static-svg/icons/qwen-color.svg?raw';
import type { AiProviderId } from '../../types/ai';

const BRAND_SVG_MAP: Partial<Record<AiProviderId, string>> = {
  gemini: geminiSvg,
  openai: openaiSvg,
  claude: claudeSvg,
  deepseek: deepseekSvg,
  grok: grokSvg,
  qwen: qwenSvg,
  openrouter: openrouterSvg,
};

interface AiBrandIconProps {
  provider: AiProviderId;
  size?: number;
  className?: string;
}

export function AiBrandIcon({ provider, size = 14, className = '' }: AiBrandIconProps) {
  const uid = useId().replace(/:/g, '');
  const raw = BRAND_SVG_MAP[provider];

  if (!raw) {
    return <KeyRound style={{ width: size, height: size }} className={`shrink-0 text-[#a1a1aa] ${className}`} />;
  }

  // Scope internal SVG gradient/clipPath IDs so multiple icons in the same Shadow DOM never collide
  const scopedSvg = raw
    .replace(/id="([^"]+)"/g, `id="$1_${uid}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1_${uid})`);

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size }}
      className={`inline-flex shrink-0 items-center justify-center leading-none text-[#f4f4f5] ${className}`}
      dangerouslySetInnerHTML={{ __html: scopedSvg }}
    />
  );
}
