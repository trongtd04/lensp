import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Loader2,
  Palette,
  Plus,
  RotateCcw,
  ScanSearch,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BrandKit } from '../../types/brand-kit';
import {
  createBrandKitFromTemplate,
  exportBrandKitToCss,
  parseBrandKitFile,
} from '../../utils/brand-kit';
import { useI18n } from '../../utils/i18n';
import type { UserRoleView } from './RoleToggle';

interface BrandKitDrawerProps {
  siteKey: string;
  kit: BrandKit | null;
  isDirty?: boolean;
  role: UserRoleView;
  isSiteDisabled?: boolean;
  canSyncToCode: boolean;
  syncing: boolean;
  scanning: boolean;
  onBack: () => void;
  onResetLive?: () => void;
  onScanWholeSite: () => void;
  onChangeKit: (next: BrandKit) => void;
  onSaveAndSyncAll: (kit: BrandKit) => void;
}

export function BrandKitDrawer({
  siteKey,
  kit,
  isDirty = false,
  role,
  isSiteDisabled = false,
  canSyncToCode,
  syncing,
  scanning,
  onBack,
  onResetLive,
  onScanWholeSite,
  onChangeKit,
  onSaveAndSyncAll,
}: BrandKitDrawerProps) {
  const { t } = useI18n();
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [hexDrafts, setHexDrafts] = useState<Record<string, string>>({});
  const [scaleDrafts, setScaleDrafts] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync controlled drafts whenever kit changes (Templates, Scan, Upload, Ctrl+Z)
  useEffect(() => {
    if (!kit) {
      setHexDrafts({});
      setScaleDrafts({});
      return;
    }
    const nextHex: Record<string, string> = {};
    kit.colors.forEach((c) => {
      nextHex[c.id] = c.value;
    });
    const nextScales: Record<string, string> = {};
    kit.radii.forEach((r) => {
      nextScales[`radii:${r.id}`] = r.value;
    });
    kit.fontSizes.forEach((f) => {
      nextScales[`fontSizes:${f.id}`] = f.value;
    });
    setHexDrafts(nextHex);
    setScaleDrafts(nextScales);
  }, [kit]);

  const handleFileSelected = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseBrandKitFile(siteKey, file.name, text);
      onChangeKit(parsed);
      setImportFeedback(t('brandKitImportedFeedback', { n: parsed.colors.length, file: file.name }));
      window.setTimeout(() => setImportFeedback(null), 3000);
    } catch {
      setImportFeedback(t('brandKitImportError'));
      window.setTimeout(() => setImportFeedback(null), 3500);
    }
  };

  const handleDownloadSampleCss = () => {
    const sample = kit ?? createBrandKitFromTemplate(siteKey, 'dark-saas');
    const css = exportBrandKitToCss(sample);
    const blob = new Blob([css], { type: 'text/css;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lensp-brand-kit.css';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateColor = (id: string, patch: { value?: string; label?: string }) => {
    if (!kit) return;
    const next: BrandKit = {
      ...kit,
      updatedAt: new Date().toISOString(),
      colors: kit.colors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    };
    onChangeKit(next);
  };

  const addColor = () => {
    const base = kit ?? createBrandKitFromTemplate(siteKey, 'dark-saas');
    const idx = base.colors.length + 1;
    onChangeKit({
      ...base,
      updatedAt: new Date().toISOString(),
      colors: [
        ...base.colors,
        {
          id: `c_custom_${Date.now().toString(36)}`,
          label: t('brandKitColorNew', { n: idx }),
          cssVar: `--ds-color-${idx}`,
          value: '#EC4899',
        },
      ],
    });
  };

  const removeColor = (id: string) => {
    if (!kit || kit.colors.length <= 1) return;
    onChangeKit({
      ...kit,
      updatedAt: new Date().toISOString(),
      colors: kit.colors.filter((c) => c.id !== id),
    });
  };

  const commitHexDraft = (id: string, raw: string) => {
    if (!kit) return;
    const trimmed = raw.trim();
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (/^#[0-9a-f]{6}$/i.test(withHash)) {
      updateColor(id, { value: withHash.toUpperCase() });
      return;
    }
    if (/^#[0-9a-f]{3}$/i.test(withHash)) {
      const expanded = `#${withHash[1]}${withHash[1]}${withHash[2]}${withHash[2]}${withHash[3]}${withHash[3]}`.toUpperCase();
      updateColor(id, { value: expanded });
      return;
    }
    const existing = kit.colors.find((c) => c.id === id);
    if (existing) {
      setHexDrafts((prev) => ({ ...prev, [id]: existing.value }));
    }
  };

  const updateScale = (
    field: 'radii' | 'fontSizes',
    id: string,
    rawVal: string,
  ) => {
    if (!kit) return;
    const cleaned = rawVal.trim().replace(/px$/i, '');
    const num = Number.parseFloat(cleaned);
    const minVal = field === 'fontSizes' ? 8 : 0;
    const maxVal = field === 'fontSizes' ? 120 : 64;
    if (Number.isNaN(num)) {
      const existing = kit[field].find((i) => i.id === id);
      if (existing) {
        setScaleDrafts((prev) => ({ ...prev, [`${field}:${id}`]: existing.value }));
      }
      return;
    }
    const clamped = Math.min(maxVal, Math.max(minVal, Math.round(num)));
    const nextVal = `${clamped}px`;
    setScaleDrafts((prev) => ({ ...prev, [`${field}:${id}`]: nextVal }));
    onChangeKit({
      ...kit,
      updatedAt: new Date().toISOString(),
      [field]: kit[field].map((item) => (item.id === id ? { ...item, value: nextVal } : item)),
    });
  };

  return (
    <div data-lensp-panel="brand-kit" className="flex flex-col select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-1.5 border-b border-white/[0.08] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('brandKitBack')}
            data-lensp-action="close-brand-kit"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <Palette className="h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
          <span className="truncate text-xs font-semibold whitespace-nowrap text-[#f4f4f5]">
            {t('brandKitTitle')}
          </span>
          {kit && (
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium whitespace-nowrap ${
                isDirty
                  ? 'bg-[#3b82f6]/20 text-[#93c5fd]'
                  : 'bg-[#22c55e]/15 text-[#4ade80]'
              }`}
            >
              {isDirty ? t('brandKitUnsaved') : t('brandKitSynced')}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {kit && onResetLive && (
            <button
              type="button"
              onClick={onResetLive}
              data-lensp-action="brand-reset-live"
              title={t('brandKitResetTooltip')}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f87171]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t('brandKitReset')}</span>
            </button>
          )}
        </div>
      </div>

      {isSiteDisabled && (
        <div className="border-b border-white/[0.08] bg-[#ef4444]/10 px-3 py-2 text-[10px] font-medium text-[#fca5a5]">
          {t('brandKitSiteDisabledNotice')}
        </div>
      )}

      {/* Top Sources (Scan & Upload) + Separate Preset Themes Dropdown */}
      <div className="border-b border-white/[0.08] px-3 py-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={scanning}
            onClick={onScanWholeSite}
            data-lensp-action="brand-scan-whole-site"
            className="flex items-center justify-center gap-1.5 rounded-[8px] bg-[#222226] px-2.5 py-2 text-[11px] font-medium text-[#e4e4e7] transition hover:bg-[#2a2a2f] hover:text-white disabled:opacity-50"
          >
            {scanning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60a5fa]" />
            ) : (
              <ScanSearch className="h-3.5 w-3.5 text-[#60a5fa]" />
            )}
            <span>{t('brandKitScan')}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-lensp-action="brand-upload-file"
            title={t('brandKitUploadTooltip')}
            className="flex items-center justify-center gap-1.5 rounded-[8px] bg-[#222226] px-2.5 py-2 text-[11px] font-medium text-[#e4e4e7] transition hover:bg-[#2a2a2f] hover:text-white"
          >
            <Upload className="h-3.5 w-3.5 text-[#a1a1aa]" />
            <span>{t('brandKitUpload')}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".css,.json,.md,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelected(file);
              e.target.value = '';
            }}
          />
        </div>

        {importFeedback && (
          <div className="mt-2 rounded-md bg-[#3b82f6]/15 px-2 py-1 text-[10px] font-medium text-[#93c5fd]">
            {importFeedback}
          </div>
        )}
      </div>

      {/* Main Editable Library */}
      {!kit ? (
        <div className="px-4 py-6 text-center">
          <p className="text-xs font-medium text-[#e4e4e7]">{t('brandKitEmptyTitle')}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#71717a]">
            {t('brandKitEmptyBody')}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 px-3.5 py-3">
          {/* Colors */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#f4f4f5]">
                {t('brandKitColors')}{' '}
                {kit.scannedPagesCount ? t('brandKitPagesCount', { n: kit.scannedPagesCount }) : ''}
              </span>
              <button
                type="button"
                onClick={addColor}
                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#93c5fd] hover:bg-white/[0.08]"
              >
                <Plus className="h-2.5 w-2.5" />
                <span>{t('brandKitAddColor')}</span>
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {kit.colors.map((c) => (
                <div
                  key={c.id}
                  className="group flex h-8 items-center justify-between gap-2 rounded-[7px] bg-[#222226] px-2 transition hover:bg-[#2a2a2f]"
                >
                  <label
                    title={`Đổi màu ${c.label} (tự cập nhật toàn trang ngay)`}
                    className="relative h-4 w-4 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-white/25"
                    style={{ backgroundColor: c.value }}
                  >
                    <input
                      type="color"
                      aria-label={`Đổi ${c.label}`}
                      value={/^#[0-9a-f]{6}$/i.test(c.value) ? c.value : '#3B82F6'}
                      onChange={(e) => updateColor(c.id, { value: e.target.value.toUpperCase() })}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>

                  <input
                    type="text"
                    aria-label={`Tên ${c.label}`}
                    value={c.label}
                    onChange={(e) => updateColor(c.id, { label: e.target.value })}
                    className="min-w-0 flex-1 bg-transparent text-[11px] font-medium text-[#f4f4f5] focus:outline-none"
                  />

                  {role === 'swe' ? (
                    <span className="shrink-0 font-mono text-[10px] text-[#a1a1aa]">{c.cssVar}</span>
                  ) : (
                    <input
                      type="text"
                      aria-label={`Mã màu ${c.label}`}
                      data-lensp-input={`brand-hex-${c.id}`}
                      value={hexDrafts[c.id] ?? c.value}
                      onChange={(e) =>
                        setHexDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      onBlur={(e) => commitHexDraft(c.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                          commitHexDraft(c.id, e.currentTarget.value);
                        }
                      }}
                      className="w-[62px] shrink-0 rounded bg-[#18181b] px-1 py-0.5 text-right font-mono text-[10px] text-[#d4d4d8] focus:ring-1 focus:ring-[#3b82f6] focus:outline-none"
                    />
                  )}

                  {kit.colors.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeColor(c.id)}
                      aria-label={`Xóa ${c.label}`}
                      className="shrink-0 rounded p-0.5 text-[#71717a] opacity-0 transition group-hover:opacity-100 hover:text-[#f87171]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Radii */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-[#f4f4f5]">{t('brandKitRadii')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {kit.radii.map((r) => (
                <div key={r.id} className="rounded-[7px] bg-[#222226] px-2 py-1.5">
                  <div className="text-[9px] text-[#a1a1aa]">{r.label}</div>
                  <input
                    type="text"
                    aria-label={`Bo góc ${r.label}`}
                    data-lensp-input={`brand-radius-${r.id}`}
                    value={scaleDrafts[`radii:${r.id}`] ?? r.value}
                    onChange={(e) =>
                      setScaleDrafts((prev) => ({ ...prev, [`radii:${r.id}`]: e.target.value }))
                    }
                    onBlur={(e) => updateScale('radii', r.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                        updateScale('radii', r.id, e.currentTarget.value);
                      }
                    }}
                    className="mt-0.5 w-full bg-transparent font-mono text-[11px] font-medium text-[#f4f4f5] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Font sizes */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-[#f4f4f5]">{t('brandKitFontSizes')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {kit.fontSizes.map((f) => (
                <div key={f.id} className="rounded-[7px] bg-[#222226] px-2 py-1.5">
                  <div className="truncate text-[9px] text-[#a1a1aa]">{f.label}</div>
                  <input
                    type="text"
                    aria-label={`Cỡ chữ ${f.label}`}
                    data-lensp-input={`brand-font-${f.id}`}
                    value={scaleDrafts[`fontSizes:${f.id}`] ?? f.value}
                    onChange={(e) =>
                      setScaleDrafts((prev) => ({
                        ...prev,
                        [`fontSizes:${f.id}`]: e.target.value,
                      }))
                    }
                    onBlur={(e) => updateScale('fontSizes', f.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                        updateScale('fontSizes', f.id, e.currentTarget.value);
                      }
                    }}
                    className="mt-0.5 w-full bg-transparent font-mono text-[11px] font-medium text-[#f4f4f5] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Output Action Footer: Primary Save & Sync + Export File */}
          <div className="mt-1 flex items-center gap-1.5">
            <button
              type="button"
              disabled={syncing || isSiteDisabled}
              onClick={() => onSaveAndSyncAll(kit)}
              data-lensp-action="brand-save-sync-all"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-[9px] bg-[#2563eb] py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>
                {syncing
                  ? t('saving')
                  : canSyncToCode
                    ? t('brandKitSaveSync')
                    : t('brandKitSaveProject')}
              </span>
            </button>

            <button
              type="button"
              disabled={!kit}
              onClick={handleDownloadSampleCss}
              data-lensp-action="brand-export-file"
              title={t('brandKitExportTooltip')}
              className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[9px] border border-white/[0.12] bg-[#222226] px-3 py-2 text-xs font-medium text-[#e4e4e7] transition hover:border-white/25 hover:bg-[#2a2a2f] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 text-[#93c5fd]" />
              <span>{t('brandKitExport')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
