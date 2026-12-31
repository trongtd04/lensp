import { CheckCircle2, Clock, Trash2, Undo2 } from 'lucide-react';
import type { ChangeStatus, UIChangeSpec } from '../../types/change-spec';
import type { SupportedCssProperty } from '../../types/messages';
import { rgbToHex } from '../../utils/default-tokens';
import { useI18n } from '../../utils/i18n';

interface ChangeQueuePMProps {
  items: UIChangeSpec[];
  onUpdateRationale: (specId: string, rationale: string) => void;
  onToggleStatus: (specId: string, nextStatus: ChangeStatus) => void;
  onRevertItem: (specId: string, selector: string) => void;
  onRevertProperty: (specId: string, selector: string, property: SupportedCssProperty) => void;
  onSelectItem?: (selector: string, focusProperty?: SupportedCssProperty) => void;
}

export function ChangeQueuePM({
  items,
  onUpdateRationale,
  onToggleStatus,
  onRevertItem,
  onRevertProperty,
  onSelectItem,
}: ChangeQueuePMProps) {
  const { t } = useI18n();
  const propLabel = (prop: string): string => {
    const map: Record<string, string> = {
      color: t('propColor'),
      backgroundColor: t('propBg'),
      padding: 'Padding',
      gap: 'Gap',
      borderRadius: t('propRadius'),
      boxShadow: t('propShadow'),
      fontSize: t('propFontSize'),
      width: 'Width',
      height: 'Height',
      opacity: t('propOpacity'),
      backdropFilter: t('propGlass'),
      border: t('propBorder'),
      transition: t('propTransition'),
      animation: 'Animation',
      hoverEffect: t('propHover'),
      textContent: t('elText'),
    };
    return map[prop] ?? prop;
  };
  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => {
        const isReady = item.status === 'ready';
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
                <p className="truncate text-xs font-semibold text-[#f3f4f6]">
                  {item.element.friendlyLabel}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleStatus(item.id, isReady ? 'draft' : 'ready');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                      isReady
                        ? 'bg-[#22c55e]/15 text-[#4ade80]'
                        : 'bg-[#f59e0b]/15 text-[#fbbf24]'
                    }`}
                  >
                    {isReady ? (
                      <CheckCircle2 className="h-2.5 w-2.5" />
                    ) : (
                      <Clock className="h-2.5 w-2.5" />
                    )}
                    <span>{isReady ? 'Ready' : 'Draft'}</span>
                  </button>
                  <span className="text-[10px] text-[#6b7280]">
                    {t('queueChangesCount', { n: item.changes.length })}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRevertItem(item.id, item.element.selector);
                }}
                title={t('queueUndoItemTooltip')}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium text-[#6b7280] transition hover:bg-[#f87171]/15 hover:text-[#f87171]"
              >
                <Trash2 className="h-3 w-3" />
                <span>{t('queueUndo')}</span>
              </button>
            </div>

            <div className="mt-2 flex flex-col gap-1">
              {item.changes.map((chg) => {
                const isColor = chg.property === 'color' || chg.property === 'backgroundColor';
                const beforeHex = isColor ? rgbToHex(chg.cssBefore) : null;
                const afterHex = isColor ? rgbToHex(chg.cssAfter) : null;
                return (
                  <div
                    key={chg.property}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#13151a] px-2 py-1 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem?.(
                          item.element.selector,
                          chg.property as SupportedCssProperty,
                        );
                      }}
                      title={t('queueClickPropTooltip')}
                      className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-left transition hover:text-white"
                    >
                      <span className="font-medium text-[#9ca3af]">
                        {propLabel(chg.property)}:
                      </span>
                      {beforeHex && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                          style={{ backgroundColor: beforeHex }}
                        />
                      )}
                      <span className="truncate text-[#6b7280] line-through">{chg.tokenBefore}</span>
                      <span className="text-[#6b7280]">→</span>
                      {afterHex && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                          style={{ backgroundColor: afterHex }}
                        />
                      )}
                      <span className="truncate font-semibold text-[#93c5fd]">
                        {chg.tokenAfter}
                      </span>
                    </button>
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
                      title={t('queueUndoPropTooltip')}
                      className="shrink-0 rounded p-0.5 text-[#6b7280] hover:bg-white/10 hover:text-white"
                    >
                      <Undo2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-2">
              <input
                type="text"
                value={item.uxRationale}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateRationale(item.id, e.target.value)}
                placeholder={t('queueRationalePlaceholder')}
                className="w-full rounded-lg border border-white/10 bg-[#13151a] px-2.5 py-1 text-[11px] text-[#f3f4f6] placeholder:text-[#6b7280] focus:border-[#4f8cff] focus:outline-none"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
