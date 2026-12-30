import { useState } from 'react';
import { Check, Code, Copy, Trash2, Undo2 } from 'lucide-react';
import type { UIChangeSpec } from '../../types/change-spec';
import type { SupportedCssProperty } from '../../types/messages';
import { suggestTailwindClass } from '../../utils/tailwind-mapper';
import { useI18n } from '../../utils/i18n';

interface ChangeQueueSWEProps {
  items: UIChangeSpec[];
  onRevertItem: (specId: string, selector: string) => void;
  onRevertProperty: (specId: string, selector: string, property: SupportedCssProperty) => void;
  onSelectItem?: (selector: string, focusProperty?: SupportedCssProperty) => void;
}

export function ChangeQueueSWE({
  items,
  onRevertItem,
  onRevertProperty,
  onSelectItem,
}: ChangeQueueSWEProps) {
  const { t } = useI18n();
  const [expandedJsonId, setExpandedJsonId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyItemJson = async (item: UIChangeSpec) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(item, null, 2));
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => {
        const showJson = expandedJsonId === item.id;
        return (
          <div
            key={item.id}
            onClick={() =>
              onSelectItem?.(
                item.element.selector,
                item.changes[item.changes.length - 1]?.property as
                  | SupportedCssProperty
                  | undefined,
              )
            }
            title={t('queueClickCardTooltip')}
            className="lp-glass-tile cursor-pointer p-2.5 transition hover:border-[#3b82f6]/50"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#e5e7eb]">
                    {item.element.tagName}
                  </span>
                  <span className="truncate text-xs font-semibold text-[#f3f4f6]">
                    {item.element.friendlyLabel}
                  </span>
                </div>
                <code className="mt-1 block break-all font-mono text-[10px] text-[#93c5fd]">
                  {item.element.selector}
                </code>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleCopyItemJson(item);
                  }}
                  title={t('queueCopyJsonTooltip')}
                  className="rounded-md p-1 text-[#9ca3af] hover:bg-white/10 hover:text-white"
                >
                  {copiedId === item.id ? (
                    <Check className="h-3.5 w-3.5 text-[#22c55e]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedJsonId(showJson ? null : item.id);
                  }}
                  title={t('queueViewJsonTooltip')}
                  className={`rounded-md p-1 transition ${
                    showJson
                      ? 'bg-[#4f8cff]/20 text-[#93c5fd]'
                      : 'text-[#9ca3af] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Code className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRevertItem(item.id, item.element.selector);
                  }}
                  title="Revert element"
                  className="rounded-md p-1 text-[#9ca3af] hover:bg-[#f87171]/15 hover:text-[#f87171]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-col gap-1">
              {item.changes.map((chg) => {
                const tw = suggestTailwindClass(chg.property as SupportedCssProperty, chg.cssAfter);
                return (
                  <div
                    key={chg.property}
                    className="rounded-lg border border-white/[0.06] bg-[#13151a] px-2 py-1.5 font-mono text-[10px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#e5e7eb]">{chg.property}</span>
                      <div className="flex items-center gap-1.5">
                        {tw && (
                          <span className="rounded bg-[#2dd4bf]/14 px-1.5 py-0.5 text-[9px] font-semibold text-[#5eead4]">
                            {tw}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRevertProperty(
                              item.id,
                              item.element.selector,
                              chg.property as SupportedCssProperty,
                            );
                          }}
                          className="text-[#6b7280] hover:text-[#f87171]"
                        >
                          <Undo2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-[#f87171]">- {chg.cssBefore}</span>
                      <span className="text-[#4ade80]">+ {chg.cssAfter}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {showJson && (
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg border border-white/10 bg-[#0d0e11] p-2.5 font-mono text-[10px] leading-relaxed text-[#d1d5db]">
                {JSON.stringify(item, null, 2)}
              </pre>
            )}
          </div>
        );
      })}
    </div>
  );
}
