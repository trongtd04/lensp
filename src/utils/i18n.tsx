import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadLocale, saveLocale } from './storage';

export type LensPLocale = 'vi' | 'en' | 'ja' | 'ko' | 'zh' | 'es';

export interface LocaleMeta {
  code: LensPLocale;
  shortLabel: string;
  nativeName: string;
  speechLang: string;
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'vi', shortLabel: 'VI', nativeName: 'Tiếng Việt', speechLang: 'vi-VN' },
  { code: 'en', shortLabel: 'EN', nativeName: 'English', speechLang: 'en-US' },
  { code: 'ja', shortLabel: 'JA', nativeName: '日本語', speechLang: 'ja-JP' },
  { code: 'ko', shortLabel: 'KO', nativeName: '한국어', speechLang: 'ko-KR' },
  { code: 'zh', shortLabel: 'ZH', nativeName: '简体中文', speechLang: 'zh-CN' },
  { code: 'es', shortLabel: 'ES', nativeName: 'Español', speechLang: 'es-ES' },
];

export const VALID_LOCALE_CODES = new Set<LensPLocale>(
  SUPPORTED_LOCALES.map((l) => l.code),
);

export function detectDefaultLocale(_navLang?: string): LensPLocale {
  return 'en';
}

export interface TranslationDict {
  // Header & Toolbars
  openBrandKit: string;
  brandKitTooltip: string;
  pickUiOn: string;
  pickUiOff: string;
  pickUiTooltipOn: string;
  pickUiTooltipOff: string;
  siteDisabledTooltip: string;
  languageLabel: string;
  minimizeTooltip: string;
  closeTooltip: string;
  reopenTooltip: string;

  // Onboarding & Empty State
  onboardingTitleIdlePrefix: string;
  onboardingTitleIdleAction: string;
  onboardingTitleIdleSuffix: string;
  onboardingTitleActivePrefix: string;
  onboardingTitleActiveAction: string;
  onboardingTitleActiveSuffix: string;
  onboardingStep1Title: string;
  onboardingStep1Body: string;
  onboardingStep2Title: string;
  onboardingStep2BodyBefore: string;
  onboardingStep2BodyAfter: string;
  onboardingStep3Title: string;
  onboardingStep3BodyMid: string;
  onboardingStep3BodyEnd: string;
  onboardingStep4Title: string;
  onboardingStep4Body: string;
  onboardingStep5Title: string;
  onboardingStep5Body: string;
  onboardingStep6Title: string;
  onboardingStep6Body: string;
  onboardingTryPlayground: string;

  // Element Friendly Kinds
  elButton: string;
  elLink: string;
  elHeading: string;
  elImage: string;
  elIcon: string;
  elInput: string;
  elNav: string;
  elHeader: string;
  elFooter: string;
  elSection: string;
  elText: string;
  elListItem: string;
  elList: string;

  // PromptComposer & Mode Menu
  previewDesc: string;
  disableOnSite: string;
  enableOnSite: string;
  systemPageLocked: string;
  selectAiProvider: string;
  addCustomApi: string;
  backLabel: string;
  saveLabel: string;
  createLabel: string;
  useLabel: string;
  lockedLabel: string;
  readyLabel: string;
  weeklyLabel: string;
  deleteKeyLabel: string;
  quickWebLabel: string;
  savedLocallyHint: string;
  manageApiKeys: string;
  openKeyPage: string;
  noProjectsHint: string;
  fixedChatLinkOptional: string;

  // ChatDrawer
  chatEmptyPrompt: string;
  chatApply: string;
  chatHideCode: string;
  chatViewCode: string;
  chatCopied: string;
  chatCopyCode: string;
  chatUpdatedFile: string;
  chatLines: string;
  chatPreviewOnPage: string;
  chatSaveToCode: string;
  chatDownloadImage: string;
  chatWaitingUi: string;
  chatWaitingReply: string;
  chatStop: string;
  chatSyncReply: string;
  chatOpenTab: string;
  chatClose: string;

  // Inspector extra labels
  animNone: string;
  animFadeUp: string;
  animBlurIn: string;
  animZoomIn: string;
  animFloat: string;
  animPulseGlow: string;
  glassBlurLabel: string;
  shadowLight: string;
  shadowMedium: string;
  shadowDeep: string;
  glowBlue: string;
  glowPurple: string;
  glowGreen: string;
  hoverPreviewHint: string;
  easeSmooth: string;
  easeSpring: string;
  replayLabel: string;
  closeLabel: string;
  transparentLabel: string;
  siteDisabledTitle: string;
  siteDisabledHintBefore: string;
  siteDisabledHintAction: string;
  siteDisabledHintAfter: string;

  // Selection Header & Layers
  backToList: string;
  backToListTooltip: string;
  selectedMultiple: string; // "{n} components selected"
  layersToggle: string;
  attachComponent: string;

  // Inspector Sections & Actions
  saveCode: string; // "Sync Code ({n})"
  saving: string;
  saveCodeTooltip: string;
  rescanTokens: string;
  tabAutoLayout: string;
  tabEffects: string;
  tabMotion: string;
  tabOpenHint: string; // "Click to open {tab}"
  tabAppliedHint: string; // "{tab} is applied (click to adjust)"
  chooseEffect: string;
  chooseMotion: string;
  hoverToPreview: string;
  effectNone: string;
  effectGlass: string;
  effectShadow: string;
  effectGlow: string;
  effectLift: string;
  effectShimmer: string;
  effectScale: string;
  opacityLabel: string;
  shadowDepthLabel: string;
  glowColorLabel: string;
  motionNone: string;
  motionFadeUp: string;
  motionBlurIn: string;
  motionZoomIn: string;
  motionFloat: string;
  motionPulseGlow: string;
  motionReplay: string;
  motionSpeed: string;
  motionEasing: string;

  // Change Queue
  queuePending: string; // "Pending ({n})"
  queuePendingTooltip: string;
  queueSaveAll: string; // "Sync All ({n})"
  queueSaveAllTooltip: string;
  queueChangesCount: string; // "{n} changes"
  queueUndo: string;
  queueUndoItemTooltip: string;
  queueUndoPropTooltip: string;
  queueClickCardTooltip: string;
  queueClickPropTooltip: string;
  queueRationalePlaceholder: string;
  queueCopyJsonTooltip: string;
  queueViewJsonTooltip: string;

  // Property Labels
  propColor: string;
  propBg: string;
  propRadius: string;
  propShadow: string;
  propFontSize: string;
  propOpacity: string;
  propGlass: string;
  propBorder: string;
  propTransition: string;
  propHover: string;

  // Brand Kit (Style) Drawer
  brandKitTitle: string;
  brandKitBack: string;
  brandKitSynced: string;
  brandKitUnsaved: string;
  brandKitReset: string;
  brandKitResetTooltip: string;
  brandKitScan: string;
  brandKitUpload: string;
  brandKitUploadTooltip: string;
  brandKitEmptyTitle: string;
  brandKitEmptyBody: string;
  brandKitColors: string;
  brandKitPagesCount: string; // "{n} pages"
  brandKitAddColor: string;
  brandKitRadii: string;
  brandKitFontSizes: string;
  brandKitSaveSync: string;
  brandKitSaveProject: string;
  brandKitExport: string;
  brandKitExportTooltip: string;
  brandKitSiteDisabledNotice: string;
  brandKitImportedFeedback: string; // "Imported {n} colors from {file}"
  brandKitImportError: string;
  brandKitColorNew: string; // "Accent {n}"

  // Prompt Composer & Voice
  promptPlaceholder: string;
  promptChooseAi: string;
  promptChooseAiFirst: string;
  promptSendAria: string;
  promptVoiceStart: string;
  promptVoiceStop: string;
  promptVoiceMicDenied: string;
  promptVoiceUnsupported: string;
  promptResetAllTooltip: string;
  promptCopyTooltip: string;
  promptDisabledBanner: string;
  promptDisableOnSite: string;
  promptEnableOnSite: string;
  promptDisabledBadge: string;
  promptEnvAria: string;
  promptProjectAria: string;
  promptNoProjects: string;

  // Toasts
  toastLanguageChanged: string; // "Language: {lang}"
  toastBrandReset: string;
  toastUndoSelection: string;
  toastUndoBrandCode: string;
  toastRedoBrandCode: string;

  // Save / Publish Confirmation Modal
  confirmSyncTitleLocal: string;
  confirmSyncTitleLive: string;
  confirmSyncTitlePr: string;
  confirmSyncNoteLocal: string;
  confirmSyncNoteLive: string;
  confirmSyncNotePr: string;
  confirmBrandKitSummary: string; // "Sync {n} Brand Kit colors & tokens"
  confirmCancel: string;
  confirmActionLocal: string;
  confirmActionLive: string;
  confirmActionPr: string;
  confirmFooterHint: string;
}

const VI: TranslationDict = {
  openBrandKit: 'Mở Phong cách dự án',
  brandKitTooltip: 'Phong cách (Quét màu toàn web, chỉnh 1 chỗ đồng bộ tất cả)',
  pickUiOn: 'Tắt chế độ chọn UI',
  pickUiOff: 'Bật chế độ chọn UI',
  pickUiTooltipOn: 'Đang bật chọn (Click để pick · Kéo để khoanh vùng · Bấm lại để tắt)',
  pickUiTooltipOff: 'Bật chọn phần tử (Click để pick hoặc Kéo để khoanh vùng)',
  siteDisabledTooltip: 'Trang này đang ở chế độ vô hiệu hóa chỉnh sửa',
  languageLabel: 'Ngôn ngữ',
  minimizeTooltip: 'Thu gọn giao diện LensP (Alt+L)',
  closeTooltip: 'Ẩn hoàn toàn LensP',
  reopenTooltip: 'Mở lại giao diện LensP (Alt+L)',

  onboardingTitleIdlePrefix: 'Bấm nút ',
  onboardingTitleIdleAction: 'Chọn UI',
  onboardingTitleIdleSuffix: ' ở trên để bắt đầu',
  onboardingTitleActivePrefix: 'Đang bật ',
  onboardingTitleActiveAction: 'Chọn UI',
  onboardingTitleActiveSuffix: ' — click vào phần tử trên trang',
  onboardingStep1Title: '1. Chọn nhanh:',
  onboardingStep1Body: 'Click 1 phát chọn phần tử, hoặc kéo chuột khoanh nhiều khối.',
  onboardingStep2Title: '2. Kéo cạnh Resize:',
  onboardingStep2BodyBefore: 'Kéo viền xanh để đổi cỡ (tự bắt nấc Tailwind · giữ',
  onboardingStep2BodyAfter: 'kéo tự do).',
  onboardingStep3Title: '3. Hoàn tác 2 tầng:',
  onboardingStep3BodyMid: 'lùi cả code vừa lưu & UI ·',
  onboardingStep3BodyEnd: 'để làm lại.',
  onboardingStep4Title: '4. Kết nối AI & Giọng nói:',
  onboardingStep4Body: 'Chọn hãng AI ở đáy (tài khoản Web hoặc API Key), kéo thả component vào chat hoặc bấm Mic để nói.',
  onboardingStep5Title: '5. Lưu code 0-Token:',
  onboardingStep5Body: 'Bấm Sync Code trên localhost, hoặc nối GitHub 1-click để Publish Live thẳng lên web đang chạy (nên chỉnh nhiều chỗ xong rồi lưu gộp 1 lần cho nhanh).',
  onboardingStep6Title: '6. Phong cách toàn web:',
  onboardingStep6Body: 'Bấm icon bảng màu ở trên để quét màu cả trang và đồng bộ toàn dự án.',
  onboardingTryPlayground: 'Mở trang Playground để test ngay ↗',
  elButton: 'Nút',
  elLink: 'Liên kết',
  elHeading: 'Tiêu đề',
  elImage: 'Hình ảnh',
  elIcon: 'Biểu tượng',
  elInput: 'Ô nhập',
  elNav: 'Thanh điều hướng',
  elHeader: 'Đầu trang',
  elFooter: 'Chân trang',
  elSection: 'Khối nội dung',
  elText: 'Văn bản',
  elListItem: 'Mục danh sách',
  elList: 'Danh sách',
  previewDesc: 'Xem nháp trên trình duyệt (F5 về gốc)',
  disableOnSite: 'Vô hiệu hóa trên trang này',
  enableOnSite: 'Bật lại chỉnh sửa trang này',
  systemPageLocked: 'Trang hệ thống / bảo mật tự động khóa chỉnh sửa.',
  selectAiProvider: 'Chọn hãng AI',
  addCustomApi: 'Tự thêm API (Key / OpenRouter)',
  backLabel: 'Quay lại',
  saveLabel: 'Lưu',
  createLabel: 'Tạo',
  useLabel: 'Dùng',
  lockedLabel: 'Khóa',
  readyLabel: 'Sẵn sàng',
  weeklyLabel: 'Tuần',
  deleteKeyLabel: 'Xóa key',
  quickWebLabel: 'Dùng nhanh Web (0 Key)',
  savedLocallyHint: 'Lưu cục bộ trên trình duyệt của bạn.',
  manageApiKeys: 'Quản lý API Key (Setup 1 lần, chạy tại chỗ)',
  openKeyPage: 'Mở trang lấy Key',
  noProjectsHint: 'Chưa có dự án nào. Khi bạn chỉnh sửa, LensP sẽ tự tạo theo tên trang web.',
  fixedChatLinkOptional: 'Link chat Web cố định (tùy chọn)',
  chatEmptyPrompt: 'Nhập lệnh ở khung chat phía dưới để bắt đầu trò chuyện với {provider}.',
  chatApply: 'Áp dụng',
  chatHideCode: 'Ẩn code',
  chatViewCode: 'Xem code',
  chatCopied: 'Đã chép',
  chatCopyCode: 'Copy code',
  chatUpdatedFile: 'Đã cập nhật {file}',
  chatLines: '{count} dòng',
  chatPreviewOnPage: 'Chèn thử vào web',
  chatSaveToCode: 'Lưu vào code',
  chatDownloadImage: 'Tải ảnh về máy',
  chatWaitingUi: 'Đang chờ {provider} xử lý & cập nhật UI...',
  chatWaitingReply: 'Đang chờ {provider} trả lời...',
  chatStop: 'Dừng',
  chatSyncReply: 'Đồng bộ kết quả',
  chatOpenTab: 'Mở tab {provider}',
  chatClose: 'Đóng',
  animNone: 'Không',
  animFadeUp: 'Trượt lên',
  animBlurIn: 'Rõ từ mờ',
  animZoomIn: 'Phóng nhẹ',
  animFloat: 'Lơ lửng',
  animPulseGlow: 'Nhịp sáng',
  glassBlurLabel: 'Độ nhòe kính',
  shadowLight: 'Nhẹ',
  shadowMedium: 'Vừa',
  shadowDeep: 'Sâu',
  glowBlue: 'Xanh dương',
  glowPurple: 'Tím',
  glowGreen: 'Xanh lá',
  hoverPreviewHint: 'Rê chuột lên phần tử trên web để xem.',
  easeSmooth: 'Mượt',
  easeSpring: 'Nảy',
  replayLabel: 'Chạy thử lại',
  closeLabel: 'Đóng',
  transparentLabel: 'Trong suốt',
  siteDisabledTitle: 'Chế độ chỉnh sửa đang tắt trên trang này',
  siteDisabledHintBefore: 'Mở menu ',
  siteDisabledHintAction: 'Vô hiệu hóa ▾',
  siteDisabledHintAfter: ' ở thanh dưới để bật lại chỉnh sửa.',

  backToList: 'Quay lại danh sách',
  backToListTooltip: 'Quay lại (bỏ chọn component hiện tại)',
  selectedMultiple: '{n} components đã chọn',
  layersToggle: 'Mở hoặc ẩn cây Layers',
  attachComponent: 'Gắn component đang chọn vào ô Prompt',

  saveCode: 'Lưu code ({n})',
  saving: 'Đang lưu...',
  saveCodeTooltip: 'Ghi thẳng các chỉnh sửa xuống code ngay (0 token · hỗ trợ Ctrl+Z hoàn tác)',
  rescanTokens: 'Quét lại biến Design System trên trang',
  tabAutoLayout: 'Auto Layout',
  tabEffects: 'Hiệu ứng',
  tabMotion: 'Chuyển động',
  tabOpenHint: 'Bấm để mở bảng {tab}',
  tabAppliedHint: '{tab} đang được áp dụng cho component này (bấm để tùy chỉnh)',
  chooseEffect: 'Chọn hiệu ứng',
  chooseMotion: 'Chọn chuyển động',
  hoverToPreview: 'Rê để xem thử',
  effectNone: 'Không có',
  effectGlass: 'Kính mờ',
  effectShadow: 'Bóng đổ',
  effectGlow: 'Phát sáng',
  effectLift: 'Nổi nhẹ khi rê',
  effectShimmer: 'Ánh sáng lướt',
  effectScale: 'Phóng nhẹ khi rê',
  opacityLabel: 'Độ mờ (Opacity)',
  shadowDepthLabel: 'Độ sâu bóng đổ',
  glowColorLabel: 'Màu phát sáng',
  motionNone: 'Không',
  motionFadeUp: 'Trượt lên',
  motionBlurIn: 'Rõ từ mờ',
  motionZoomIn: 'Phóng nhẹ',
  motionFloat: 'Lơ lửng',
  motionPulseGlow: 'Nhịp sáng',
  motionReplay: 'Phát lại',
  motionSpeed: 'Tốc độ',
  motionEasing: 'Độ mượt',

  queuePending: 'Đang chờ ({n})',
  queuePendingTooltip: 'Danh sách các thay đổi tạm thời chưa lưu xuống file code',
  queueSaveAll: 'Lưu tất cả ({n})',
  queueSaveAllTooltip: 'Lưu toàn bộ thay đổi đang chờ xuống file code thật (0 token · hỗ trợ Ctrl+Z)',
  queueChangesCount: '{n} thay đổi',
  queueUndo: 'Hoàn tác',
  queueUndoItemTooltip: 'Hoàn tác phần tử này',
  queueUndoPropTooltip: 'Hoàn tác thông số này',
  queueClickCardTooltip: 'Bấm vào thẻ để mở bảng chỉnh sửa component này',
  queueClickPropTooltip: 'Bấm để mở đúng mục chỉnh sửa này',
  queueRationalePlaceholder: 'Ghi chú lý do UX...',
  queueCopyJsonTooltip: 'Copy JSON mục này',
  queueViewJsonTooltip: 'Xem JSON Spec',

  propColor: 'Màu chữ',
  propBg: 'Màu nền',
  propRadius: 'Bo góc',
  propShadow: 'Shadow / Glow',
  propFontSize: 'Cỡ chữ',
  propOpacity: 'Độ mờ',
  propGlass: 'Kính mờ',
  propBorder: 'Viền',
  propTransition: 'Chuyển mượt',
  propHover: 'Hiệu ứng Hover',

  brandKitTitle: 'Phong cách',
  brandKitBack: 'Quay lại bảng chỉnh sửa',
  brandKitSynced: 'Khớp',
  brandKitUnsaved: 'Chưa lưu',
  brandKitReset: 'Gốc',
  brandKitResetTooltip: 'Trả trang web về màu gốc ban đầu',
  brandKitScan: 'Quét toàn web',
  brandKitUpload: 'Tải file lên',
  brandKitUploadTooltip: 'Hỗ trợ .css, .json (Figma Variables) và .md (DESIGN.md)',
  brandKitEmptyTitle: 'Chưa có Phong cách cho dự án này',
  brandKitEmptyBody: 'Bấm Quét toàn web để gom tự động (0 token) hoặc tải file .css / .json / .md.',
  brandKitColors: 'Màu sắc',
  brandKitPagesCount: '({n} trang)',
  brandKitAddColor: 'Thêm màu',
  brandKitRadii: 'Bo góc',
  brandKitFontSizes: 'Cỡ chữ',
  brandKitSaveSync: 'Lưu & Đồng bộ',
  brandKitSaveProject: 'Lưu cho dự án',
  brandKitExport: 'Tải file',
  brandKitExportTooltip: 'Tải Phong cách hiện tại ra file .css',
  brandKitSiteDisabledNotice: 'Chế độ chỉnh sửa đang tắt trên trang này. Mở menu Vô hiệu hóa ở đáy để bật lại.',
  brandKitImportedFeedback: 'Đã nhập {n} màu từ {file}',
  brandKitImportError: 'Không đọc được file này, thử tải file mẫu chuẩn nhé.',
  brandKitColorNew: 'Màu phụ {n}',

  promptPlaceholder: 'Nhập lệnh hoặc mô tả giao diện muốn sửa...',
  promptChooseAi: 'Chọn hãng AI',
  promptChooseAiFirst: 'Chọn hãng AI trước khi gửi',
  promptSendAria: 'Gửi prompt tới AI',
  promptVoiceStart: 'Nói prompt bằng giọng nói (Mic)',
  promptVoiceStop: 'Dừng thu giọng nói',
  promptVoiceMicDenied: 'Hãy cho phép quyền Micro trên Chrome để nói prompt.',
  promptVoiceUnsupported: 'Trình duyệt chưa hỗ trợ thu giọng nói trực tiếp.',
  promptResetAllTooltip: 'Hoàn tác toàn bộ thay đổi trên trang',
  promptCopyTooltip: 'Copy Prompt chuẩn để dán sang IDE / Antigravity',
  promptDisabledBanner: 'Chế độ chỉnh sửa đang vô hiệu hóa trên trang này.',
  promptDisableOnSite: 'Vô hiệu hóa trên trang này',
  promptEnableOnSite: 'Bật lại chỉnh sửa trang này',
  promptDisabledBadge: 'Vô hiệu hóa',
  promptEnvAria: 'Chọn môi trường làm việc',
  promptProjectAria: 'Chọn hoặc tạo dự án',
  promptNoProjects: 'Chưa có dự án nào. Khi bạn chỉnh sửa, LensP sẽ tự tạo theo tên trang web.',

  toastLanguageChanged: 'Đã chuyển ngôn ngữ: {lang}',
  toastBrandReset: 'Đã đặt lại đúng bảng màu gốc của trang web',
  toastUndoSelection: 'Đã quay lại vùng chọn trước (Ctrl+Z)',
  toastUndoBrandCode: 'Đã hoàn tác đồng bộ Phong cách xuống code (Ctrl+Z)',
  toastRedoBrandCode: 'Đã làm lại đồng bộ Phong cách xuống code (Ctrl+Y)',

  confirmSyncTitleLocal: 'Xác nhận lưu xuống mã nguồn?',
  confirmSyncTitleLive: 'Xác nhận cập nhật lên web thật?',
  confirmSyncTitlePr: 'Xác nhận tạo Pull Request?',
  confirmSyncNoteLocal: 'Các chỉnh sửa sẽ được ghi trực tiếp vào file code trên máy.',
  confirmSyncNoteLive: 'Commit thẳng lên GitHub. Trình duyệt của bạn giữ thay đổi ngay qua F5; khách bên ngoài sẽ thấy bản mới sau ~30–60s nếu web đã bật GitHub Auto-Deploy (Cloudflare/Vercel/Netlify).',
  confirmSyncNotePr: 'Tạo nhánh mới và mở Pull Request để xem trước an toàn.',
  confirmBrandKitSummary: 'Đồng bộ {n} màu & biến Phong cách toàn dự án',
  confirmCancel: 'Hủy',
  confirmActionLocal: 'Lưu code ngay',
  confirmActionLive: 'Publish Live',
  confirmActionPr: 'Tạo Pull Request',
  confirmFooterHint: '0 token AI · Hỗ trợ Ctrl+Z hoàn tác bất cứ lúc nào',
};

const EN: TranslationDict = {
  openBrandKit: 'Open Brand Kit',
  brandKitTooltip: 'Brand Kit (Scan site colors & tokens, edit once to sync everywhere)',
  pickUiOn: 'Disable UI Picker',
  pickUiOff: 'Enable UI Picker',
  pickUiTooltipOn: 'Picker active (Click to select · Drag to marquee · Click again to exit)',
  pickUiTooltipOff: 'Pick element (Click to select or Drag to select multiple)',
  siteDisabledTooltip: 'Editing is disabled on this site',
  languageLabel: 'Language',
  minimizeTooltip: 'Minimize LensP (Alt+L)',
  closeTooltip: 'Hide LensP completely',
  reopenTooltip: 'Reopen LensP (Alt+L)',

  onboardingTitleIdlePrefix: 'Click ',
  onboardingTitleIdleAction: 'Pick UI',
  onboardingTitleIdleSuffix: ' above to get started',
  onboardingTitleActivePrefix: 'Picker is ',
  onboardingTitleActiveAction: 'Active',
  onboardingTitleActiveSuffix: ' — click any element on the page',
  onboardingStep1Title: '1. Quick Select:',
  onboardingStep1Body: 'Click to select an element, or drag to marquee-select multiple blocks.',
  onboardingStep2Title: '2. Edge Resize:',
  onboardingStep2BodyBefore: 'Drag blue handles to resize (snaps to Tailwind · hold',
  onboardingStep2BodyAfter: 'for freeform).',
  onboardingStep3Title: '3. 2-Layer Undo:',
  onboardingStep3BodyMid: 'reverts saved code & UI ·',
  onboardingStep3BodyEnd: 'to redo.',
  onboardingStep4Title: '4. Connect AI & Voice:',
  onboardingStep4Body: 'Pick an AI provider below (Web account or API key), drop components into chat, or use Mic.',
  onboardingStep5Title: '5. 0-Token Save & Publish:',
  onboardingStep5Body: 'Click Sync Code on localhost, or 1-click GitHub Publish Live to auto-deploy your live site (batch multiple edits and save once for best speed).',
  onboardingStep6Title: '6. Whole-Site Brand Kit:',
  onboardingStep6Body: 'Click the Palette icon above to scan site colors and sync across the whole project.',
  onboardingTryPlayground: 'Try Live Playground ↗',
  elButton: 'Button',
  elLink: 'Link',
  elHeading: 'Heading',
  elImage: 'Image',
  elIcon: 'Icon',
  elInput: 'Input',
  elNav: 'Navigation',
  elHeader: 'Header',
  elFooter: 'Footer',
  elSection: 'Section',
  elText: 'Text',
  elListItem: 'List item',
  elList: 'List',
  previewDesc: 'Preview in browser only (F5 to reset)',
  disableOnSite: 'Disable on this site',
  enableOnSite: 'Re-enable on this site',
  systemPageLocked: 'System or protected pages lock editing automatically.',
  selectAiProvider: 'Select AI Provider',
  addCustomApi: 'Add Custom API (Key / OpenRouter)',
  backLabel: 'Back',
  saveLabel: 'Save',
  createLabel: 'Create',
  useLabel: 'Use',
  lockedLabel: 'Locked',
  readyLabel: 'Ready',
  weeklyLabel: 'Weekly',
  deleteKeyLabel: 'Delete key',
  quickWebLabel: 'Use Web (No Key)',
  savedLocallyHint: 'Stored locally in your browser.',
  manageApiKeys: 'Manage API Keys (1-time local setup)',
  openKeyPage: 'Get API Key',
  noProjectsHint: 'No projects yet. LensP auto-creates one when you edit.',
  fixedChatLinkOptional: 'Pinned Web chat URL (optional)',
  chatEmptyPrompt: 'Type a prompt below to start chatting with {provider}.',
  chatApply: 'Apply',
  chatHideCode: 'Hide code',
  chatViewCode: 'View code',
  chatCopied: 'Copied',
  chatCopyCode: 'Copy code',
  chatUpdatedFile: 'Updated {file}',
  chatLines: '{count} lines',
  chatPreviewOnPage: 'Preview on page',
  chatSaveToCode: 'Save to code',
  chatDownloadImage: 'Download image',
  chatWaitingUi: 'Waiting for {provider} to update UI...',
  chatWaitingReply: 'Waiting for {provider}...',
  chatStop: 'Stop',
  chatSyncReply: 'Sync reply',
  chatOpenTab: 'Open {provider} tab',
  chatClose: 'Close',
  animNone: 'None',
  animFadeUp: 'Fade Up',
  animBlurIn: 'Blur In',
  animZoomIn: 'Zoom In',
  animFloat: 'Float',
  animPulseGlow: 'Pulse Glow',
  glassBlurLabel: 'Glass blur',
  shadowLight: 'Light',
  shadowMedium: 'Medium',
  shadowDeep: 'Deep',
  glowBlue: 'Blue',
  glowPurple: 'Purple',
  glowGreen: 'Green',
  hoverPreviewHint: 'Hover the element on the page to preview.',
  easeSmooth: 'Smooth',
  easeSpring: 'Spring',
  replayLabel: 'Replay',
  closeLabel: 'Close',
  transparentLabel: 'Transparent',
  siteDisabledTitle: 'Editing is paused on this site',
  siteDisabledHintBefore: 'Open the ',
  siteDisabledHintAction: 'Disabled ▾',
  siteDisabledHintAfter: ' menu at the bottom bar to re-enable editing.',

  backToList: 'Back to overview',
  backToListTooltip: 'Back (clear current selection)',
  selectedMultiple: '{n} components selected',
  layersToggle: 'Toggle Layers tree',
  attachComponent: 'Attach selected component to Prompt',

  saveCode: 'Sync Code ({n})',
  saving: 'Syncing...',
  saveCodeTooltip: 'Write changes straight to source code (0 tokens · Ctrl+Z supported)',
  rescanTokens: 'Rescan Design System tokens on page',
  tabAutoLayout: 'Auto Layout',
  tabEffects: 'Effects',
  tabMotion: 'Motion',
  tabOpenHint: 'Click to open {tab}',
  tabAppliedHint: '{tab} applied to this component (click to adjust)',
  chooseEffect: 'Choose effect',
  chooseMotion: 'Choose motion',
  hoverToPreview: 'Hover to preview',
  effectNone: 'None',
  effectGlass: 'Glass Blur',
  effectShadow: 'Drop Shadow',
  effectGlow: 'Glow',
  effectLift: 'Hover Lift',
  effectShimmer: 'Shimmer',
  effectScale: 'Hover Scale',
  opacityLabel: 'Opacity',
  shadowDepthLabel: 'Shadow Depth',
  glowColorLabel: 'Glow Color',
  motionNone: 'None',
  motionFadeUp: 'Fade Up',
  motionBlurIn: 'Blur In',
  motionZoomIn: 'Zoom In',
  motionFloat: 'Float',
  motionPulseGlow: 'Pulse Glow',
  motionReplay: 'Replay',
  motionSpeed: 'Duration',
  motionEasing: 'Easing',

  queuePending: 'Pending ({n})',
  queuePendingTooltip: 'Staged UI edits not yet synced to code files',
  queueSaveAll: 'Sync All ({n})',
  queueSaveAllTooltip: 'Write all staged edits directly to code (0 tokens · Ctrl+Z supported)',
  queueChangesCount: '{n} changes',
  queueUndo: 'Undo',
  queueUndoItemTooltip: 'Revert this element',
  queueUndoPropTooltip: 'Revert this property',
  queueClickCardTooltip: 'Click card to inspect this component',
  queueClickPropTooltip: 'Click to jump directly to this control',
  queueRationalePlaceholder: 'Add UX rationale note...',
  queueCopyJsonTooltip: 'Copy item JSON',
  queueViewJsonTooltip: 'Toggle JSON Spec',

  propColor: 'Text Color',
  propBg: 'Fill',
  propRadius: 'Radius',
  propShadow: 'Shadow / Glow',
  propFontSize: 'Font Size',
  propOpacity: 'Opacity',
  propGlass: 'Glass Blur',
  propBorder: 'Stroke',
  propTransition: 'Transition',
  propHover: 'Hover Effect',

  brandKitTitle: 'Brand Kit',
  brandKitBack: 'Back to Inspector',
  brandKitSynced: 'Synced',
  brandKitUnsaved: 'Unsaved',
  brandKitReset: 'Reset',
  brandKitResetTooltip: 'Restore original page styles',
  brandKitScan: 'Scan Site',
  brandKitUpload: 'Import File',
  brandKitUploadTooltip: 'Supports .css, .json (Figma Variables), and .md (DESIGN.md)',
  brandKitEmptyTitle: 'No Brand Kit for this project yet',
  brandKitEmptyBody: 'Click Scan Site to extract automatically (0 tokens) or import .css / .json / .md.',
  brandKitColors: 'Colors',
  brandKitPagesCount: '({n} pages)',
  brandKitAddColor: 'Add color',
  brandKitRadii: 'Corner Radius',
  brandKitFontSizes: 'Type Scale',
  brandKitSaveSync: 'Save & Sync',
  brandKitSaveProject: 'Save to Project',
  brandKitExport: 'Export',
  brandKitExportTooltip: 'Export current Brand Kit as .css',
  brandKitSiteDisabledNotice: 'Editing is disabled on this site. Open the Disabled menu below to re-enable.',
  brandKitImportedFeedback: 'Imported {n} colors from {file}',
  brandKitImportError: 'Could not read this file. Try exporting a sample .css first.',
  brandKitColorNew: 'Color {n}',

  promptPlaceholder: 'Describe a UI change or drop components here...',
  promptChooseAi: 'Select AI',
  promptChooseAiFirst: 'Select an AI provider first',
  promptSendAria: 'Send prompt to AI',
  promptVoiceStart: 'Voice prompt (Mic)',
  promptVoiceStop: 'Stop voice input',
  promptVoiceMicDenied: 'Allow Microphone permission in Chrome to use voice prompts.',
  promptVoiceUnsupported: 'Speech recognition is not supported in this browser.',
  promptResetAllTooltip: 'Revert all unsaved edits on page',
  promptCopyTooltip: 'Copy structured Prompt for IDE / Antigravity',
  promptDisabledBanner: 'Editing is disabled on this site.',
  promptDisableOnSite: 'Disable on this site',
  promptEnableOnSite: 'Re-enable on this site',
  promptDisabledBadge: 'Disabled',
  promptEnvAria: 'Select workspace environment',
  promptProjectAria: 'Select or create project',
  promptNoProjects: 'No projects yet. LensP auto-creates one for this site when you start editing.',

  toastLanguageChanged: 'Language switched to {lang}',
  toastBrandReset: 'Restored original site palette',
  toastUndoSelection: 'Restored previous selection (Ctrl+Z)',
  toastUndoBrandCode: 'Reverted Brand Kit code sync (Ctrl+Z)',
  toastRedoBrandCode: 'Reapplied Brand Kit code sync (Ctrl+Y)',

  confirmSyncTitleLocal: 'Confirm sync to local code?',
  confirmSyncTitleLive: 'Confirm publish to live site?',
  confirmSyncTitlePr: 'Confirm open Pull Request?',
  confirmSyncNoteLocal: 'Changes will be written directly to your local source files.',
  confirmSyncNoteLive: 'Commits directly to GitHub. Your browser keeps edits immediately across F5; visitors see them live in ~30–60s once GitHub Auto-Deploy (Cloudflare/Vercel/Netlify) finishes.',
  confirmSyncNotePr: 'Creates a new branch and opens a Pull Request for safe preview.',
  confirmBrandKitSummary: 'Sync {n} Brand Kit colors & design tokens',
  confirmCancel: 'Cancel',
  confirmActionLocal: 'Sync Now',
  confirmActionLive: 'Publish Live',
  confirmActionPr: 'Open PR',
  confirmFooterHint: '0 AI tokens · Press Ctrl+Z anytime to undo',
};

const JA: TranslationDict = {
  openBrandKit: 'ブランドキットを開く',
  brandKitTooltip: 'ブランドキット（サイト全体の色・トークンを抽出して一括同期）',
  pickUiOn: 'UI選択をオフ',
  pickUiOff: 'UI選択をオン',
  pickUiTooltipOn: '選択モード中（クリックで選択・ドラッグで複数選択）',
  pickUiTooltipOff: '要素を選択（クリックで単体・ドラッグで範囲選択）',
  siteDisabledTooltip: 'このサイトでは編集が無効です',
  languageLabel: '言語',
  minimizeTooltip: 'LensPを最小化 (Alt+L)',
  closeTooltip: 'LensPを非表示にする',
  reopenTooltip: 'LensPを再表示 (Alt+L)',

  onboardingTitleIdlePrefix: '上の ',
  onboardingTitleIdleAction: 'UI選択',
  onboardingTitleIdleSuffix: ' を押して開始',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: 'UI選択',
  onboardingTitleActiveSuffix: ' がオン — ページ上の要素をクリック',
  onboardingStep1Title: '1. クイック選択:',
  onboardingStep1Body: 'クリックで要素を選択、ドラッグで複数ブロックを囲んで選択。',
  onboardingStep2Title: '2. ドラッグでリサイズ:',
  onboardingStep2BodyBefore: '青いハンドルをドラッグ（Tailwind単位にスナップ・',
  onboardingStep2BodyAfter: 'で自由サイズ）。',
  onboardingStep3Title: '3. 2段階アンドゥ:',
  onboardingStep3BodyMid: 'で保存済みコードとUIを戻す・',
  onboardingStep3BodyEnd: 'でやり直し。',
  onboardingStep4Title: '4. AI連携＆音声入力:',
  onboardingStep4Body: '下部でAI（Web版またはAPIキー）を選択。要素をドロップ、またはマイクで指示できます。',
  onboardingStep5Title: '5. 0トークン保存＆公開:',
  onboardingStep5Body: 'localhostではコード同期、本番サイトではGitHub 1クリック連携で自動デプロイ（複数箇所をまとめて一度に保存するのがおすすめです）。',
  onboardingStep6Title: '6. ブランドキット:',
  onboardingStep6Body: '上部のパレットアイコンでサイト全体の配色をスキャンし、プロジェクト全体に同期します。',
  onboardingTryPlayground: 'ライブ Playground で今すぐ試す ↗',
  elButton: 'ボタン',
  elLink: 'リンク',
  elHeading: '見出し',
  elImage: '画像',
  elIcon: 'アイコン',
  elInput: '入力欄',
  elNav: 'ナビゲーション',
  elHeader: 'ヘッダー',
  elFooter: 'フッター',
  elSection: 'セクション',
  elText: 'テキスト',
  elListItem: 'リスト項目',
  elList: 'リスト',
  previewDesc: 'ブラウザ内でプレビュー（F5で元に戻す）',
  disableOnSite: 'このサイトで無効化',
  enableOnSite: 'このサイトで有効化',
  systemPageLocked: 'システム/保護ページは編集が自動ロックされます。',
  selectAiProvider: 'AIプロバイダーを選択',
  addCustomApi: 'カスタムAPIを追加 (Key / OpenRouter)',
  backLabel: '戻る',
  saveLabel: '保存',
  createLabel: '作成',
  useLabel: '使用',
  lockedLabel: 'ロック',
  readyLabel: '準備完了',
  weeklyLabel: '週間',
  deleteKeyLabel: 'キーを削除',
  quickWebLabel: 'Web版を使う (キー不要)',
  savedLocallyHint: 'ブラウザ内にローカル保存されます。',
  manageApiKeys: 'APIキー管理（初回設定のみ）',
  openKeyPage: 'キー取得ページを開く',
  noProjectsHint: 'プロジェクトはまだありません。編集時に自動作成されます。',
  fixedChatLinkOptional: '固定WebチャットURL（任意）',
  chatEmptyPrompt: '下のチャット欄に入力して {provider} と会話を始めましょう。',
  chatApply: '適用',
  chatHideCode: 'コードを隠す',
  chatViewCode: 'コードを表示',
  chatCopied: 'コピー済み',
  chatCopyCode: 'コピー',
  chatUpdatedFile: '{file} を更新しました',
  chatLines: '{count} 行',
  chatPreviewOnPage: 'ページで試す',
  chatSaveToCode: 'コードに保存',
  chatDownloadImage: '画像を保存',
  chatWaitingUi: '{provider} のUI更新を待機中...',
  chatWaitingReply: '{provider} の応答を待機中...',
  chatStop: '停止',
  chatSyncReply: '結果を同期',
  chatOpenTab: '{provider} タブを開く',
  chatClose: '閉じる',
  animNone: 'なし',
  animFadeUp: 'フェードアップ',
  animBlurIn: 'ブラーイン',
  animZoomIn: 'ズームイン',
  animFloat: 'フロート',
  animPulseGlow: 'パルスグロー',
  glassBlurLabel: 'ガラスぼかし',
  shadowLight: '弱',
  shadowMedium: '中',
  shadowDeep: '強',
  glowBlue: 'ブルー',
  glowPurple: 'パープル',
  glowGreen: 'グリーン',
  hoverPreviewHint: 'ページ上の要素にホバーして確認できます。',
  easeSmooth: 'スムーズ',
  easeSpring: 'スプリング',
  replayLabel: '再生',
  closeLabel: '閉じる',
  transparentLabel: '透明',
  siteDisabledTitle: 'このサイトでは編集が一時停止中です',
  siteDisabledHintBefore: '下部バーの ',
  siteDisabledHintAction: '無効 ▾',
  siteDisabledHintAfter: ' メニューから編集を再開できます。',

  backToList: '一覧に戻る',
  backToListTooltip: '戻る（選択を解除）',
  selectedMultiple: '{n}個のコンポーネントを選択中',
  layersToggle: 'レイヤー表示切替',
  attachComponent: '選択中の要素をプロンプトに追加',

  saveCode: 'コード同期 ({n})',
  saving: '同期中...',
  saveCodeTooltip: '変更をソースコードへ直接反映（0トークン・Ctrl+Z対応）',
  rescanTokens: 'ページのデザイントークンを再スキャン',
  tabAutoLayout: 'Auto Layout',
  tabEffects: 'エフェクト',
  tabMotion: 'モーション',
  tabOpenHint: 'クリックして{tab}を開く',
  tabAppliedHint: '{tab}が適用中（クリックして調整）',
  chooseEffect: 'エフェクトを選択',
  chooseMotion: 'モーションを選択',
  hoverToPreview: 'ホバーでプレビュー',
  effectNone: 'なし',
  effectGlass: 'すりガラス',
  effectShadow: 'ドロップシャドウ',
  effectGlow: 'グロー',
  effectLift: 'ホバー浮上',
  effectShimmer: 'シマー光沢',
  effectScale: 'ホバー拡大',
  opacityLabel: '不透明度',
  shadowDepthLabel: '影の深さ',
  glowColorLabel: '発光カラー',
  motionNone: 'なし',
  motionFadeUp: 'フェードアップ',
  motionBlurIn: 'ブラーイン',
  motionZoomIn: 'ズームイン',
  motionFloat: 'フロート',
  motionPulseGlow: 'パルス発光',
  motionReplay: '再生',
  motionSpeed: '速度',
  motionEasing: 'イージング',

  queuePending: '保留中 ({n})',
  queuePendingTooltip: 'コード未同期のUI変更リスト',
  queueSaveAll: 'すべて同期 ({n})',
  queueSaveAllTooltip: 'すべての変更をコードファイルへ直接反映（0トークン・Ctrl+Z対応）',
  queueChangesCount: '{n}件の変更',
  queueUndo: '戻す',
  queueUndoItemTooltip: 'この要素の変更を元に戻す',
  queueUndoPropTooltip: 'このプロパティを元に戻す',
  queueClickCardTooltip: 'クリックしてこの要素を編集',
  queueClickPropTooltip: 'クリックして該当設定へ移動',
  queueRationalePlaceholder: 'UXの意図・メモを入力...',
  queueCopyJsonTooltip: 'この項目のJSONをコピー',
  queueViewJsonTooltip: 'JSON仕様を表示',

  propColor: '文字色',
  propBg: '塗り',
  propRadius: '角丸',
  propShadow: 'シャドウ / グロー',
  propFontSize: 'フォントサイズ',
  propOpacity: '不透明度',
  propGlass: 'すりガラス',
  propBorder: '枠線',
  propTransition: 'トランジション',
  propHover: 'ホバー効果',

  brandKitTitle: 'ブランドキット',
  brandKitBack: 'インスペクターに戻る',
  brandKitSynced: '同期済',
  brandKitUnsaved: '未保存',
  brandKitReset: 'リセット',
  brandKitResetTooltip: '元のサイト配色に戻す',
  brandKitScan: 'サイトをスキャン',
  brandKitUpload: 'ファイル読込',
  brandKitUploadTooltip: '.css / .json (Figma Variables) / .md (DESIGN.md) 対応',
  brandKitEmptyTitle: 'このプロジェクトのブランドキットはまだありません',
  brandKitEmptyBody: '「サイトをスキャン」で自動抽出（0トークン）または .css / .json / .md を読み込めます。',
  brandKitColors: 'カラー',
  brandKitPagesCount: '({n}ページ)',
  brandKitAddColor: '色を追加',
  brandKitRadii: '角丸',
  brandKitFontSizes: '文字サイズ',
  brandKitSaveSync: '保存して同期',
  brandKitSaveProject: 'プロジェクトに保存',
  brandKitExport: '書き出し',
  brandKitExportTooltip: '現在のブランドキットを .css でダウンロード',
  brandKitSiteDisabledNotice: 'このサイトでは編集が無効です。下部のメニューから有効にしてください。',
  brandKitImportedFeedback: '{file} から {n} 色を読み込みました',
  brandKitImportError: 'ファイルを読み込めませんでした。サンプル形式を確認してください。',
  brandKitColorNew: 'カラー {n}',

  promptPlaceholder: 'UIの変更指示を入力、または要素をドロップ...',
  promptChooseAi: 'AIを選択',
  promptChooseAiFirst: '先にAIプロバイダーを選択してください',
  promptSendAria: 'AIにプロンプトを送信',
  promptVoiceStart: '音声入力 (マイク)',
  promptVoiceStop: '音声入力を停止',
  promptVoiceMicDenied: '音声入力を使うにはChromeのマイク権限を許可してください。',
  promptVoiceUnsupported: 'このブラウザは音声認識に対応していません。',
  promptResetAllTooltip: 'ページ上のすべての変更を元に戻す',
  promptCopyTooltip: 'IDE / Antigravity用のプロンプトをコピー',
  promptDisabledBanner: 'このサイトでは編集が無効になっています。',
  promptDisableOnSite: 'このサイトで無効化',
  promptEnableOnSite: 'このサイトで再有効化',
  promptDisabledBadge: '無効',
  promptEnvAria: '作業環境を選択',
  promptProjectAria: 'プロジェクトを選択または作成',
  promptNoProjects: 'プロジェクトがありません。編集を始めると自動で作成されます。',

  toastLanguageChanged: '言語を変更しました: {lang}',
  toastBrandReset: '元のサイト配色に復元しました',
  toastUndoSelection: '前の選択に戻しました (Ctrl+Z)',
  toastUndoBrandCode: 'ブランドキットのコード同期を元に戻しました (Ctrl+Z)',
  toastRedoBrandCode: 'ブランドキットのコード同期をやり直しました (Ctrl+Y)',

  confirmSyncTitleLocal: 'ローカルコードへ同期しますか？',
  confirmSyncTitleLive: '本番サイトへ公開しますか？',
  confirmSyncTitlePr: 'Pull Requestを作成しますか？',
  confirmSyncNoteLocal: '変更内容がローカルのソースファイルへ直接書き込まれます。',
  confirmSyncNoteLive: 'GitHubへ直接コミットします。ブラウザではF5後も即座に維持され、GitHub自動デプロイが有効なら約30〜60秒で公開サイトに反映されます。',
  confirmSyncNotePr: '新しいブランチとPull Requestを作成して安全にプレビューします。',
  confirmBrandKitSummary: 'ブランドキットのカラー・トークン（{n}色）を同期',
  confirmCancel: 'キャンセル',
  confirmActionLocal: '今すぐ同期',
  confirmActionLive: '本番公開',
  confirmActionPr: 'PRを作成',
  confirmFooterHint: 'AIトークン消費なし · Ctrl+Zでいつでも元に戻せます',
};

const KO: TranslationDict = {
  openBrandKit: '브랜드 키트 열기',
  brandKitTooltip: '브랜드 키트 (사이트 전체 색상 스캔 및 원클릭 동기화)',
  pickUiOn: 'UI 선택 끄기',
  pickUiOff: 'UI 선택 켜기',
  pickUiTooltipOn: '선택 모드 켜짐 (클릭으로 선택 · 드래그로 다중 선택)',
  pickUiTooltipOff: '요소 선택 (클릭으로 단일 선택 · 드래그로 영역 선택)',
  siteDisabledTooltip: '이 사이트에서는 편집이 비활성화되어 있습니다',
  languageLabel: '언어',
  minimizeTooltip: 'LensP 최소화 (Alt+L)',
  closeTooltip: 'LensP 완전히 숨기기',
  reopenTooltip: 'LensP 다시 열기 (Alt+L)',

  onboardingTitleIdlePrefix: '상단의 ',
  onboardingTitleIdleAction: 'UI 선택',
  onboardingTitleIdleSuffix: ' 버튼을 눌러 시작하세요',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: 'UI 선택',
  onboardingTitleActiveSuffix: ' 활성화 — 페이지의 요소를 클릭하세요',
  onboardingStep1Title: '1. 빠른 선택:',
  onboardingStep1Body: '클릭으로 요소 선택, 드래그로 여러 블록을 한 번에 선택.',
  onboardingStep2Title: '2. 가장자리 리사이즈:',
  onboardingStep2BodyBefore: '파란 핸들을 드래그해 크기 조절 (Tailwind 스냅 ·',
  onboardingStep2BodyAfter: '키로 자유 조절).',
  onboardingStep3Title: '3. 2단계 실행 취소:',
  onboardingStep3BodyMid: '로 저장된 코드와 UI 되돌리기 ·',
  onboardingStep3BodyEnd: '로 다시 실행.',
  onboardingStep4Title: '4. AI 연결 및 음성 입력:',
  onboardingStep4Body: '하단에서 AI(웹 계정 또는 API 키)를 선택하고, 요소를 드롭하거나 마이크로 지시하세요.',
  onboardingStep5Title: '5. 0-토큰 저장 및 배포:',
  onboardingStep5Body: 'localhost에서는 코드 동기화, 라이브 사이트는 GitHub 원클릭으로 바로 배포 (여러 곳을 수정한 뒤 한 번에 저장하면 더 빠릅니다).',
  onboardingStep6Title: '6. 브랜드 키트:',
  onboardingStep6Body: '상단 팔레트 아이콘으로 페이지 색상을 스캔하고 프로젝트 전체에 동기화합니다.',
  onboardingTryPlayground: '라이브 Playground에서 바로 체험하기 ↗',
  elButton: '버튼',
  elLink: '링크',
  elHeading: '제목',
  elImage: '이미지',
  elIcon: '아이콘',
  elInput: '입력란',
  elNav: '내비게이션',
  elHeader: '헤더',
  elFooter: '푸터',
  elSection: '섹션',
  elText: '텍스트',
  elListItem: '목록 항목',
  elList: '목록',
  previewDesc: '브라우저 미리보기 전용 (F5로 초기화)',
  disableOnSite: '이 사이트에서 비활성화',
  enableOnSite: '이 사이트에서 다시 활성화',
  systemPageLocked: '시스템/보안 페이지는 편집이 자동 잠금됩니다.',
  selectAiProvider: 'AI 제공자 선택',
  addCustomApi: 'API 직접 추가 (Key / OpenRouter)',
  backLabel: '뒤로',
  saveLabel: '저장',
  createLabel: '생성',
  useLabel: '사용',
  lockedLabel: '잠김',
  readyLabel: '준비됨',
  weeklyLabel: '주간',
  deleteKeyLabel: '키 삭제',
  quickWebLabel: '웹 바로 사용 (키 없음)',
  savedLocallyHint: '브라우저에 로컬로 저장됩니다.',
  manageApiKeys: 'API 키 관리 (최초 1회 설정)',
  openKeyPage: 'API 키 발급 페이지',
  noProjectsHint: '프로젝트가 없습니다. 편집 시 자동으로 생성됩니다.',
  fixedChatLinkOptional: '고정 웹 채팅 링크 (선택)',
  chatEmptyPrompt: '아래 입력창에 명령을 입력해 {provider}와 대화를 시작하세요.',
  chatApply: '적용',
  chatHideCode: '코드 숨기기',
  chatViewCode: '코드 보기',
  chatCopied: '복사됨',
  chatCopyCode: '코드 복사',
  chatUpdatedFile: '{file} 업데이트됨',
  chatLines: '{count}줄',
  chatPreviewOnPage: '페이지에 미리보기',
  chatSaveToCode: '코드에 저장',
  chatDownloadImage: '이미지 저장',
  chatWaitingUi: '{provider} UI 업데이트 대기 중...',
  chatWaitingReply: '{provider} 응답 대기 중...',
  chatStop: '중지',
  chatSyncReply: '결과 동기화',
  chatOpenTab: '{provider} 탭 열기',
  chatClose: '닫기',
  animNone: '없음',
  animFadeUp: '페이드 업',
  animBlurIn: '블러 인',
  animZoomIn: '줌 인',
  animFloat: '플로트',
  animPulseGlow: '펄스 글로우',
  glassBlurLabel: '유리 블러',
  shadowLight: '약하게',
  shadowMedium: '보통',
  shadowDeep: '강하게',
  glowBlue: '블루',
  glowPurple: '퍼플',
  glowGreen: '그린',
  hoverPreviewHint: '페이지의 요소에 마우스를 올려 미리보세요.',
  easeSmooth: '부드럽게',
  easeSpring: '스프링',
  replayLabel: '다시 재생',
  closeLabel: '닫기',
  transparentLabel: '투명',
  siteDisabledTitle: '이 사이트에서 편집이 일시 중지됨',
  siteDisabledHintBefore: '하단 바의 ',
  siteDisabledHintAction: '비활성화 ▾',
  siteDisabledHintAfter: ' 메뉴에서 편집을 다시 켤 수 있습니다.',

  backToList: '목록으로 돌아가기',
  backToListTooltip: '뒤로 (현재 선택 해제)',
  selectedMultiple: '{n}개 컴포넌트 선택됨',
  layersToggle: '레이어 트리 토글',
  attachComponent: '선택한 컴포넌트를 프롬프트에 첨부',

  saveCode: '코드 동기화 ({n})',
  saving: '동기화 중...',
  saveCodeTooltip: '변경사항을 소스 코드에 직접 반영 (0 토큰 · Ctrl+Z 지원)',
  rescanTokens: '페이지 디자인 토큰 다시 스캔',
  tabAutoLayout: 'Auto Layout',
  tabEffects: '효과',
  tabMotion: '모션',
  tabOpenHint: '클릭하여 {tab} 열기',
  tabAppliedHint: '{tab} 적용됨 (클릭하여 조정)',
  chooseEffect: '효과 선택',
  chooseMotion: '모션 선택',
  hoverToPreview: '마우스를 올려 미리보기',
  effectNone: '없음',
  effectGlass: '글래스 블러',
  effectShadow: '그림자',
  effectGlow: '글로우',
  effectLift: '호버 리프트',
  effectShimmer: '쉬머 광택',
  effectScale: '호버 확대',
  opacityLabel: '불투명도',
  shadowDepthLabel: '그림자 깊이',
  glowColorLabel: '글로우 색상',
  motionNone: '없음',
  motionFadeUp: '페이드 업',
  motionBlurIn: '블러 인',
  motionZoomIn: '줌 인',
  motionFloat: '플로트',
  motionPulseGlow: '펄스 글로우',
  motionReplay: '다시 재생',
  motionSpeed: '속도',
  motionEasing: '이징',

  queuePending: '대기 중 ({n})',
  queuePendingTooltip: '코드에 아직 반영되지 않은 임시 UI 변경 목록',
  queueSaveAll: '모두 동기화 ({n})',
  queueSaveAllTooltip: '모든 대기 변경사항을 코드에 직접 저장 (0 토큰 · Ctrl+Z 지원)',
  queueChangesCount: '{n}개 변경',
  queueUndo: '되돌리기',
  queueUndoItemTooltip: '이 요소 되돌리기',
  queueUndoPropTooltip: '이 속성 되돌리기',
  queueClickCardTooltip: '카드를 클릭해 이 컴포넌트 편집',
  queueClickPropTooltip: '클릭해 해당 설정으로 바로 이동',
  queueRationalePlaceholder: 'UX 변경 이유 메모...',
  queueCopyJsonTooltip: '이 항목 JSON 복사',
  queueViewJsonTooltip: 'JSON 스펙 보기',

  propColor: '텍스트 색상',
  propBg: '채우기',
  propRadius: '모서리 둥글기',
  propShadow: '그림자 / 글로우',
  propFontSize: '글꼴 크기',
  propOpacity: '불투명도',
  propGlass: '글래스 블러',
  propBorder: '테두리',
  propTransition: '전환',
  propHover: '호버 효과',

  brandKitTitle: '브랜드 키트',
  brandKitBack: '인스펙터로 돌아가기',
  brandKitSynced: '동기화됨',
  brandKitUnsaved: '미저장',
  brandKitReset: '초기화',
  brandKitResetTooltip: '원래 사이트 색상으로 복원',
  brandKitScan: '사이트 스캔',
  brandKitUpload: '파일 불러오기',
  brandKitUploadTooltip: '.css, .json (Figma Variables), .md (DESIGN.md) 지원',
  brandKitEmptyTitle: '이 프로젝트의 브랜드 키트가 아직 없습니다',
  brandKitEmptyBody: '사이트 스캔으로 자동 추출(0 토큰)하거나 .css / .json / .md 파일을 불러오세요.',
  brandKitColors: '색상',
  brandKitPagesCount: '({n}페이지)',
  brandKitAddColor: '색상 추가',
  brandKitRadii: '모서리 둥글기',
  brandKitFontSizes: '글꼴 크기',
  brandKitSaveSync: '저장 및 동기화',
  brandKitSaveProject: '프로젝트에 저장',
  brandKitExport: '내보내기',
  brandKitExportTooltip: '현재 브랜드 키트를 .css 파일로 다운로드',
  brandKitSiteDisabledNotice: '이 사이트에서는 편집이 꺼져 있습니다. 하단 메뉴에서 다시 켜세요.',
  brandKitImportedFeedback: '{file}에서 {n}개 색상을 불러왔습니다',
  brandKitImportError: '파일을 읽을 수 없습니다. 샘플 .css 형식을 확인해 주세요.',
  brandKitColorNew: '보조 색상 {n}',

  promptPlaceholder: '수정할 UI 내용을 입력하거나 요소를 드롭하세요...',
  promptChooseAi: 'AI 선택',
  promptChooseAiFirst: '먼저 AI 제공자를 선택하세요',
  promptSendAria: 'AI에 프롬프트 전송',
  promptVoiceStart: '음성 프롬프트 (마이크)',
  promptVoiceStop: '음성 입력 중지',
  promptVoiceMicDenied: '음성 입력을 위해 Chrome 마이크 권한을 허용해 주세요.',
  promptVoiceUnsupported: '이 브라우저는 음성 인식을 지원하지 않습니다.',
  promptResetAllTooltip: '페이지의 모든 변경사항 되돌리기',
  promptCopyTooltip: 'IDE / Antigravity용 프롬프트 복사',
  promptDisabledBanner: '이 사이트에서는 편집이 비활성화되었습니다.',
  promptDisableOnSite: '이 사이트에서 비활성화',
  promptEnableOnSite: '이 사이트에서 다시 활성화',
  promptDisabledBadge: '비활성화',
  promptEnvAria: '작업 환경 선택',
  promptProjectAria: '프로젝트 선택 또는 생성',
  promptNoProjects: '프로젝트가 없습니다. 편집을 시작하면 사이트별로 자동 생성됩니다.',

  toastLanguageChanged: '언어 변경됨: {lang}',
  toastBrandReset: '원래 사이트 팔레트로 복원했습니다',
  toastUndoSelection: '이전 선택으로 돌아갔습니다 (Ctrl+Z)',
  toastUndoBrandCode: '브랜드 키트 코드 동기화를 되돌렸습니다 (Ctrl+Z)',
  toastRedoBrandCode: '브랜드 키트 코드 동기화를 다시 적용했습니다 (Ctrl+Y)',

  confirmSyncTitleLocal: '로컬 코드에 저장할까요?',
  confirmSyncTitleLive: '라이브 사이트에 배포할까요?',
  confirmSyncTitlePr: 'Pull Request를 열까요?',
  confirmSyncNoteLocal: '변경사항이 로컬 소스 파일에 직접 기록됩니다.',
  confirmSyncNoteLive: 'GitHub에 직접 커밋합니다. 브라우저에서는 F5 후에도 즉시 유지되며, GitHub 자동 배포가 켜져 있으면 약 30~60초 후 방문자에게 반영됩니다.',
  confirmSyncNotePr: '새 브랜치를 만들고 안전하게 미리볼 Pull Request를 엽니다.',
  confirmBrandKitSummary: '브랜드 키트 색상 및 토큰 {n}개 동기화',
  confirmCancel: '취소',
  confirmActionLocal: '지금 저장',
  confirmActionLive: '라이브 배포',
  confirmActionPr: 'PR 열기',
  confirmFooterHint: 'AI 토큰 0 · Ctrl+Z로 언제든 되돌릴 수 있습니다',
};

const ZH: TranslationDict = {
  openBrandKit: '打开品牌风格',
  brandKitTooltip: '品牌风格（扫描全站配色与规范，一处修改全局同步）',
  pickUiOn: '关闭元素选择',
  pickUiOff: '开启元素选择',
  pickUiTooltipOn: '选择模式已开启（点击单选 · 框选多元素 · 再次点击退出）',
  pickUiTooltipOff: '选择页面元素（点击选择或拖拽框选多个组件）',
  siteDisabledTooltip: '当前站点已停用编辑',
  languageLabel: '语言',
  minimizeTooltip: '收起 LensP (Alt+L)',
  closeTooltip: '完全隐藏 LensP',
  reopenTooltip: '重新展开 LensP (Alt+L)',

  onboardingTitleIdlePrefix: '点击上方 ',
  onboardingTitleIdleAction: '选择元素',
  onboardingTitleIdleSuffix: ' 按钮即可开始',
  onboardingTitleActivePrefix: '已开启 ',
  onboardingTitleActiveAction: '选择元素',
  onboardingTitleActiveSuffix: ' — 点击页面任意组件',
  onboardingStep1Title: '1. 快速选择：',
  onboardingStep1Body: '单击选中单个元素，或按住拖拽框选多个模块。',
  onboardingStep2Title: '2. 拖拽调整尺寸：',
  onboardingStep2BodyBefore: '拖动蓝色边缘手柄（自动吸附 Tailwind 刻度 · 按住',
  onboardingStep2BodyAfter: '自由调整）。',
  onboardingStep3Title: '3. 双层撤销：',
  onboardingStep3BodyMid: '同时撤回已保存代码与界面 ·',
  onboardingStep3BodyEnd: '重做。',
  onboardingStep4Title: '4. 连接 AI 与语音：',
  onboardingStep4Body: '在底部选择 AI（网页账号或 API Key），支持拖拽组件入框或点击麦克风语音指令。',
  onboardingStep5Title: '5. 0-Token 保存与发布：',
  onboardingStep5Body: '本地开发一键同步代码，线上站点通过 GitHub 一键发布并自动部署（建议多处修改完成后一次批量保存，速度更快）。',
  onboardingStep6Title: '6. 全站品牌风格：',
  onboardingStep6Body: '点击上方调色板图标扫描全站配色，并同步到整个项目。',
  onboardingTryPlayground: '打开在线 Playground 立即体验 ↗',
  elButton: '按钮',
  elLink: '链接',
  elHeading: '标题',
  elImage: '图片',
  elIcon: '图标',
  elInput: '输入框',
  elNav: '导航栏',
  elHeader: '页眉',
  elFooter: '页脚',
  elSection: '区块',
  elText: '文本',
  elListItem: '列表项',
  elList: '列表',
  previewDesc: '仅在浏览器预览（刷新恢复原样）',
  disableOnSite: '在此网站禁用',
  enableOnSite: '在此网站重新启用',
  systemPageLocked: '系统或受保护页面会自动锁定编辑。',
  selectAiProvider: '选择 AI 服务商',
  addCustomApi: '自定义 API（Key / OpenRouter）',
  backLabel: '返回',
  saveLabel: '保存',
  createLabel: '创建',
  useLabel: '使用',
  lockedLabel: '已锁定',
  readyLabel: '就绪',
  weeklyLabel: '每周',
  deleteKeyLabel: '删除 Key',
  quickWebLabel: '网页版直连（免 Key）',
  savedLocallyHint: '仅保存在你的本地浏览器中。',
  manageApiKeys: '管理 API Key（本地一次配置）',
  openKeyPage: '获取 API Key',
  noProjectsHint: '暂无项目。开始编辑时将按网站自动创建。',
  fixedChatLinkOptional: '固定网页对话链接（可选）',
  chatEmptyPrompt: '在下方输入指令，开始与 {provider} 对话。',
  chatApply: '应用',
  chatHideCode: '隐藏代码',
  chatViewCode: '查看代码',
  chatCopied: '已复制',
  chatCopyCode: '复制代码',
  chatUpdatedFile: '已更新 {file}',
  chatLines: '{count} 行',
  chatPreviewOnPage: '页面预览',
  chatSaveToCode: '保存到代码',
  chatDownloadImage: '下载图片',
  chatWaitingUi: '等待 {provider} 更新界面...',
  chatWaitingReply: '等待 {provider} 回复...',
  chatStop: '停止',
  chatSyncReply: '同步结果',
  chatOpenTab: '打开 {provider} 标签页',
  chatClose: '关闭',
  animNone: '无',
  animFadeUp: '上浮淡入',
  animBlurIn: '模糊渐清',
  animZoomIn: '微缩放',
  animFloat: '轻浮',
  animPulseGlow: '呼吸光晕',
  glassBlurLabel: '毛玻璃模糊',
  shadowLight: '轻',
  shadowMedium: '中',
  shadowDeep: '深',
  glowBlue: '蓝色',
  glowPurple: '紫色',
  glowGreen: '绿色',
  hoverPreviewHint: '将鼠标悬停在网页元素上即可预览。',
  easeSmooth: '平滑',
  easeSpring: '弹性',
  replayLabel: '重播',
  closeLabel: '关闭',
  transparentLabel: '透明',
  siteDisabledTitle: '当前站点已暂停编辑',
  siteDisabledHintBefore: '打开底部 ',
  siteDisabledHintAction: '已停用 ▾',
  siteDisabledHintAfter: ' 菜单即可重新启用编辑。',

  backToList: '返回列表',
  backToListTooltip: '返回（取消当前选中）',
  selectedMultiple: '已选中 {n} 个组件',
  layersToggle: '展开或收起图层树',
  attachComponent: '将当前组件添加到提示词',

  saveCode: '同步代码 ({n})',
  saving: '同步中...',
  saveCodeTooltip: '将修改直接写入源码（0 Token · 支持 Ctrl+Z 撤销）',
  rescanTokens: '重新扫描页面 Design System 变量',
  tabAutoLayout: 'Auto Layout',
  tabEffects: '效果',
  tabMotion: '动效',
  tabOpenHint: '点击打开{tab}面板',
  tabAppliedHint: '已应用{tab}（点击调整参数）',
  chooseEffect: '选择效果',
  chooseMotion: '选择动效',
  hoverToPreview: '悬停预览',
  effectNone: '无',
  effectGlass: '毛玻璃',
  effectShadow: '投影',
  effectGlow: '发光',
  effectLift: '悬停上浮',
  effectShimmer: '流光扫过',
  effectScale: '悬停微放',
  opacityLabel: '不透明度',
  shadowDepthLabel: '阴影深度',
  glowColorLabel: '发光颜色',
  motionNone: '无',
  motionFadeUp: '上滑渐显',
  motionBlurIn: '清晰渐入',
  motionZoomIn: '轻缩放进入',
  motionFloat: '轻盈悬浮',
  motionPulseGlow: '呼吸微光',
  motionReplay: '重播',
  motionSpeed: '时长',
  motionEasing: '缓动曲线',

  queuePending: '待应用 ({n})',
  queuePendingTooltip: '尚未同步到源码文件的界面修改列表',
  queueSaveAll: '全部同步 ({n})',
  queueSaveAllTooltip: '将所有待应用修改直接写入源码（0 Token · 支持 Ctrl+Z）',
  queueChangesCount: '{n} 项修改',
  queueUndo: '撤销',
  queueUndoItemTooltip: '撤销此元素的修改',
  queueUndoPropTooltip: '撤销此属性',
  queueClickCardTooltip: '点击卡片定位编辑此组件',
  queueClickPropTooltip: '点击跳转到对应调整项',
  queueRationalePlaceholder: '备注 UX 修改原因...',
  queueCopyJsonTooltip: '复制此项 JSON',
  queueViewJsonTooltip: '查看 JSON 规范',

  propColor: '文字颜色',
  propBg: '背景填充',
  propRadius: '圆角',
  propShadow: '阴影 / 发光',
  propFontSize: '字号',
  propOpacity: '不透明度',
  propGlass: '毛玻璃',
  propBorder: '描边',
  propTransition: '过渡动画',
  propHover: '悬停效果',

  brandKitTitle: '品牌风格',
  brandKitBack: '返回属性面板',
  brandKitSynced: '已同步',
  brandKitUnsaved: '未保存',
  brandKitReset: '还原',
  brandKitResetTooltip: '恢复网页原始配色',
  brandKitScan: '扫描全站',
  brandKitUpload: '导入文件',
  brandKitUploadTooltip: '支持 .css、.json (Figma Variables) 和 .md (DESIGN.md)',
  brandKitEmptyTitle: '此项目尚未配置品牌风格',
  brandKitEmptyBody: '点击「扫描全站」自动提取（0 Token），或导入 .css / .json / .md 文件。',
  brandKitColors: '色彩',
  brandKitPagesCount: '({n} 页)',
  brandKitAddColor: '添加颜色',
  brandKitRadii: '圆角',
  brandKitFontSizes: '字号',
  brandKitSaveSync: '保存并同步',
  brandKitSaveProject: '保存到项目',
  brandKitExport: '导出',
  brandKitExportTooltip: '将当前品牌风格导出为 .css 文件',
  brandKitSiteDisabledNotice: '当前站点已停用编辑，请在底部菜单重新开启。',
  brandKitImportedFeedback: '已从 {file} 导入 {n} 种颜色',
  brandKitImportError: '无法解析此文件，请尝试先导出标准 .css 模板参考。',
  brandKitColorNew: '辅助色 {n}',

  promptPlaceholder: '输入修改指令，或将组件拖入此处...',
  promptChooseAi: '选择 AI',
  promptChooseAiFirst: '请先选择 AI 模型或平台',
  promptSendAria: '发送指令给 AI',
  promptVoiceStart: '语音输入提示词 (麦克风)',
  promptVoiceStop: '停止语音输入',
  promptVoiceMicDenied: '请在 Chrome 中允许麦克风权限以使用语音输入。',
  promptVoiceUnsupported: '当前浏览器不支持语音识别。',
  promptResetAllTooltip: '撤销页面上的所有修改',
  promptCopyTooltip: '复制结构化 Prompt 粘贴到 IDE / Antigravity',
  promptDisabledBanner: '当前站点已停用编辑功能。',
  promptDisableOnSite: '在此站点停用',
  promptEnableOnSite: '在此站点重新启用',
  promptDisabledBadge: '已停用',
  promptEnvAria: '选择工作环境',
  promptProjectAria: '选择或新建项目',
  promptNoProjects: '暂无项目。开始编辑时，LensP 将按当前网站自动创建项目。',

  toastLanguageChanged: '已切换语言：{lang}',
  toastBrandReset: '已还原网页原始配色方案',
  toastUndoSelection: '已返回上一次选中 (Ctrl+Z)',
  toastUndoBrandCode: '已撤销品牌风格代码同步 (Ctrl+Z)',
  toastRedoBrandCode: '已重做品牌风格代码同步 (Ctrl+Y)',

  confirmSyncTitleLocal: '确认同步到本地代码？',
  confirmSyncTitleLive: '确认发布到线上网站？',
  confirmSyncTitlePr: '确认创建 Pull Request？',
  confirmSyncNoteLocal: '修改将直接写入您本地的项目源码文件。',
  confirmSyncNoteLive: '将直接提交到 GitHub。你的浏览器刷新后会立即保留修改；若已开启 GitHub 自动部署（Cloudflare/Vercel/Netlify），约 30–60 秒后所有访客可见。',
  confirmSyncNotePr: '将创建新分支并打开 Pull Request，供您安全预览后再合并。',
  confirmBrandKitSummary: '同步 {n} 种品牌配色与设计规范',
  confirmCancel: '取消',
  confirmActionLocal: '立即同步',
  confirmActionLive: '发布上线',
  confirmActionPr: '创建 PR',
  confirmFooterHint: '0 AI Token · 随时按 Ctrl+Z 撤回',
};

const ES: TranslationDict = {
  openBrandKit: 'Abrir Estilo de Marca',
  brandKitTooltip: 'Estilo (Escanea colores del sitio y sincroniza cambios en 1 clic)',
  pickUiOn: 'Desactivar selector UI',
  pickUiOff: 'Activar selector UI',
  pickUiTooltipOn: 'Selector activo (Clic para elegir · Arrastra para selección múltiple)',
  pickUiTooltipOff: 'Seleccionar elemento (Clic o arrastra para seleccionar varios)',
  siteDisabledTooltip: 'La edición está desactivada en este sitio',
  languageLabel: 'Idioma',
  minimizeTooltip: 'Minimizar LensP (Alt+L)',
  closeTooltip: 'Ocultar LensP por completo',
  reopenTooltip: 'Reabrir LensP (Alt+L)',

  onboardingTitleIdlePrefix: 'Haz clic en ',
  onboardingTitleIdleAction: 'Seleccionar UI',
  onboardingTitleIdleSuffix: ' arriba para empezar',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: 'Selector UI',
  onboardingTitleActiveSuffix: ' activo — haz clic en cualquier elemento',
  onboardingStep1Title: '1. Selección rápida:',
  onboardingStep1Body: 'Haz clic en un elemento o arrastra para seleccionar varios bloques.',
  onboardingStep2Title: '2. Redimensionar:',
  onboardingStep2BodyBefore: 'Arrastra los bordes azules (ajusta a Tailwind · mantén',
  onboardingStep2BodyAfter: 'para modo libre).',
  onboardingStep3Title: '3. Deshacer en 2 niveles:',
  onboardingStep3BodyMid: 'revierte código guardado y UI ·',
  onboardingStep3BodyEnd: 'para rehacer.',
  onboardingStep4Title: '4. Conectar IA y Voz:',
  onboardingStep4Body: 'Elige tu IA abajo (cuenta Web o API Key), arrastra componentes o dicta con el Mic.',
  onboardingStep5Title: '5. Guardar sin Tokens:',
  onboardingStep5Body: 'Sincroniza en localhost o conecta GitHub en 1 clic para publicar directo a tu sitio (agrupa varios cambios y guarda una sola vez para ir más rápido).',
  onboardingStep6Title: '6. Estilo global:',
  onboardingStep6Body: 'Pulsa el icono de paleta arriba para escanear los colores del sitio y sincronizar todo el proyecto.',
  onboardingTryPlayground: 'Probar en el Playground en vivo ↗',
  elButton: 'Botón',
  elLink: 'Enlace',
  elHeading: 'Título',
  elImage: 'Imagen',
  elIcon: 'Icono',
  elInput: 'Campo',
  elNav: 'Navegación',
  elHeader: 'Encabezado',
  elFooter: 'Pie de página',
  elSection: 'Sección',
  elText: 'Texto',
  elListItem: 'Elemento',
  elList: 'Lista',
  previewDesc: 'Vista previa en el navegador (F5 reinicia)',
  disableOnSite: 'Desactivar en este sitio',
  enableOnSite: 'Activar en este sitio',
  systemPageLocked: 'Las páginas del sistema bloquean la edición.',
  selectAiProvider: 'Elegir proveedor de IA',
  addCustomApi: 'Añadir API propia (Key / OpenRouter)',
  backLabel: 'Volver',
  saveLabel: 'Guardar',
  createLabel: 'Crear',
  useLabel: 'Usar',
  lockedLabel: 'Bloqueado',
  readyLabel: 'Listo',
  weeklyLabel: 'Semanal',
  deleteKeyLabel: 'Borrar clave',
  quickWebLabel: 'Usar Web (Sin Key)',
  savedLocallyHint: 'Guardado localmente en tu navegador.',
  manageApiKeys: 'Gestionar API Keys (configuración local)',
  openKeyPage: 'Obtener API Key',
  noProjectsHint: 'Sin proyectos aún. Se creará uno automáticamente al editar.',
  fixedChatLinkOptional: 'URL de chat Web fija (opcional)',
  chatEmptyPrompt: 'Escribe abajo para empezar a chatear con {provider}.',
  chatApply: 'Aplicar',
  chatHideCode: 'Ocultar código',
  chatViewCode: 'Ver código',
  chatCopied: 'Copiado',
  chatCopyCode: 'Copiar código',
  chatUpdatedFile: 'Actualizado {file}',
  chatLines: '{count} líneas',
  chatPreviewOnPage: 'Probar en la página',
  chatSaveToCode: 'Guardar en código',
  chatDownloadImage: 'Descargar imagen',
  chatWaitingUi: 'Esperando a que {provider} actualice la UI...',
  chatWaitingReply: 'Esperando respuesta de {provider}...',
  chatStop: 'Detener',
  chatSyncReply: 'Sincronizar',
  chatOpenTab: 'Abrir pestaña de {provider}',
  chatClose: 'Cerrar',
  animNone: 'Ninguna',
  animFadeUp: 'Subir',
  animBlurIn: 'Desenfoque',
  animZoomIn: 'Zoom',
  animFloat: 'Flotar',
  animPulseGlow: 'Pulso',
  glassBlurLabel: 'Desenfoque cristal',
  shadowLight: 'Suave',
  shadowMedium: 'Media',
  shadowDeep: 'Fuerte',
  glowBlue: 'Azul',
  glowPurple: 'Morado',
  glowGreen: 'Verde',
  hoverPreviewHint: 'Pasa el cursor sobre el elemento para previsualizar.',
  easeSmooth: 'Suave',
  easeSpring: 'Rebote',
  replayLabel: 'Repetir',
  closeLabel: 'Cerrar',
  transparentLabel: 'Transparente',
  siteDisabledTitle: 'La edición está pausada en este sitio',
  siteDisabledHintBefore: 'Abre el menú ',
  siteDisabledHintAction: 'Desactivado ▾',
  siteDisabledHintAfter: ' en la barra inferior para reactivarla.',

  backToList: 'Volver al resumen',
  backToListTooltip: 'Volver (quitar selección actual)',
  selectedMultiple: '{n} componentes seleccionados',
  layersToggle: 'Mostrar u ocultar Capas',
  attachComponent: 'Adjuntar componente al Prompt',

  saveCode: 'Sincronizar ({n})',
  saving: 'Guardando...',
  saveCodeTooltip: 'Escribe los cambios directo al código (0 tokens · Ctrl+Z compatible)',
  rescanTokens: 'Reescanear tokens de diseño de la página',
  tabAutoLayout: 'Auto Layout',
  tabEffects: 'Efectos',
  tabMotion: 'Animación',
  tabOpenHint: 'Haz clic para abrir {tab}',
  tabAppliedHint: '{tab} aplicado a este componente (clic para ajustar)',
  chooseEffect: 'Elegir efecto',
  chooseMotion: 'Elegir animación',
  hoverToPreview: 'Pasa el cursor para probar',
  effectNone: 'Ninguno',
  effectGlass: 'Cristal',
  effectShadow: 'Sombra',
  effectGlow: 'Brillo',
  effectLift: 'Elevar al pasar',
  effectShimmer: 'Destello',
  effectScale: 'Escalar al pasar',
  opacityLabel: 'Opacidad',
  shadowDepthLabel: 'Profundidad de sombra',
  glowColorLabel: 'Color del brillo',
  motionNone: 'Ninguna',
  motionFadeUp: 'Deslizar arriba',
  motionBlurIn: 'Desenfoque',
  motionZoomIn: 'Zoom suave',
  motionFloat: 'Flotar',
  motionPulseGlow: 'Pulso luminoso',
  motionReplay: 'Repetir',
  motionSpeed: 'Duración',
  motionEasing: 'Curva',

  queuePending: 'Pendientes ({n})',
  queuePendingTooltip: 'Cambios visuales aún sin sincronizar al código',
  queueSaveAll: 'Sincronizar todo ({n})',
  queueSaveAllTooltip: 'Guarda todos los cambios directo al código (0 tokens · Ctrl+Z)',
  queueChangesCount: '{n} cambios',
  queueUndo: 'Deshacer',
  queueUndoItemTooltip: 'Revertir este elemento',
  queueUndoPropTooltip: 'Revertir esta propiedad',
  queueClickCardTooltip: 'Clic para editar este componente',
  queueClickPropTooltip: 'Clic para ir directo a este ajuste',
  queueRationalePlaceholder: 'Nota o motivo UX...',
  queueCopyJsonTooltip: 'Copiar JSON',
  queueViewJsonTooltip: 'Ver especificación JSON',

  propColor: 'Color texto',
  propBg: 'Relleno',
  propRadius: 'Radio',
  propShadow: 'Sombra / Brillo',
  propFontSize: 'Tamaño',
  propOpacity: 'Opacidad',
  propGlass: 'Cristal',
  propBorder: 'Borde',
  propTransition: 'Transición',
  propHover: 'Efecto Hover',

  brandKitTitle: 'Estilo',
  brandKitBack: 'Volver al Inspector',
  brandKitSynced: 'Al día',
  brandKitUnsaved: 'Sin guardar',
  brandKitReset: 'Original',
  brandKitResetTooltip: 'Restaurar colores originales del sitio',
  brandKitScan: 'Escanear sitio',
  brandKitUpload: 'Subir archivo',
  brandKitUploadTooltip: 'Compatible con .css, .json (Figma Variables) y .md (DESIGN.md)',
  brandKitEmptyTitle: 'Aún no hay Estilo para este proyecto',
  brandKitEmptyBody: 'Haz clic en Escanear sitio (0 tokens) o importa un archivo .css / .json / .md.',
  brandKitColors: 'Colores',
  brandKitPagesCount: '({n} págs.)',
  brandKitAddColor: 'Añadir color',
  brandKitRadii: 'Bordes',
  brandKitFontSizes: 'Tipografía',
  brandKitSaveSync: 'Guardar y Sincronizar',
  brandKitSaveProject: 'Guardar en proyecto',
  brandKitExport: 'Exportar',
  brandKitExportTooltip: 'Exportar el Estilo actual a un archivo .css',
  brandKitSiteDisabledNotice: 'La edición está desactivada en este sitio. Actívala en el menú inferior.',
  brandKitImportedFeedback: 'Se importaron {n} colores de {file}',
  brandKitImportError: 'No se pudo leer este archivo. Prueba exportar una muestra .css.',
  brandKitColorNew: 'Color {n}',

  promptPlaceholder: 'Describe el cambio de UI o suelta componentes aquí...',
  promptChooseAi: 'Elegir IA',
  promptChooseAiFirst: 'Elige primero un proveedor de IA',
  promptSendAria: 'Enviar prompt a la IA',
  promptVoiceStart: 'Dictar prompt por voz (Mic)',
  promptVoiceStop: 'Detener dictado',
  promptVoiceMicDenied: 'Permite el acceso al micrófono en Chrome para dictar prompts.',
  promptVoiceUnsupported: 'El navegador no admite reconocimiento de voz.',
  promptResetAllTooltip: 'Revertir todos los cambios de la página',
  promptCopyTooltip: 'Copiar Prompt estructurado para IDE / Antigravity',
  promptDisabledBanner: 'La edición está desactivada en este sitio.',
  promptDisableOnSite: 'Desactivar en este sitio',
  promptEnableOnSite: 'Reactivar en este sitio',
  promptDisabledBadge: 'Desactivado',
  promptEnvAria: 'Seleccionar entorno de trabajo',
  promptProjectAria: 'Seleccionar o crear proyecto',
  promptNoProjects: 'Sin proyectos aún. LensP creará uno automáticamente al editar.',

  toastLanguageChanged: 'Idioma cambiado a {lang}',
  toastBrandReset: 'Se restauró la paleta original del sitio',
  toastUndoSelection: 'Selección anterior restaurada (Ctrl+Z)',
  toastUndoBrandCode: 'Sincronización de Estilo revertida en código (Ctrl+Z)',
  toastRedoBrandCode: 'Sincronización de Estilo reaplicada en código (Ctrl+Y)',

  confirmSyncTitleLocal: '¿Confirmar guardado en código local?',
  confirmSyncTitleLive: '¿Confirmar publicación en vivo?',
  confirmSyncTitlePr: '¿Confirmar creación de Pull Request?',
  confirmSyncNoteLocal: 'Los cambios se escribirán directamente en tus archivos locales.',
  confirmSyncNoteLive: 'Se enviará directo a GitHub. Tu navegador mantiene los cambios al recargar (F5); los visitantes los verán en ~30–60s si tu sitio tiene Auto-Deploy de GitHub.',
  confirmSyncNotePr: 'Se creará una rama nueva y un Pull Request para previsualizar con seguridad.',
  confirmBrandKitSummary: 'Sincronizar {n} colores y tokens de Estilo',
  confirmCancel: 'Cancelar',
  confirmActionLocal: 'Sincronizar',
  confirmActionLive: 'Publicar',
  confirmActionPr: 'Abrir PR',
  confirmFooterHint: '0 tokens IA · Pulsa Ctrl+Z cuando quieras para deshacer',
};

export const TRANSLATIONS: Record<LensPLocale, TranslationDict> = {
  vi: VI,
  en: EN,
  ja: JA,
  ko: KO,
  zh: ZH,
  es: ES,
};

export function translate(
  locale: LensPLocale,
  key: keyof TranslationDict,
  vars?: Record<string, string | number>,
): string {
  const dict = TRANSLATIONS[locale] ?? EN;
  let text = dict[key] ?? EN[key] ?? String(key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function getLocaleMeta(locale: LensPLocale): LocaleMeta {
  return SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[1];
}

interface I18nContextValue {
  locale: LensPLocale;
  setLocale: (next: LensPLocale) => void;
  speechLang: string;
  t: (key: keyof TranslationDict, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  speechLang: 'en-US',
  t: (key, vars) => translate('en', key, vars),
});

let activeLocaleRuntime: LensPLocale = 'en';

export function getActiveLocale(): LensPLocale {
  return activeLocaleRuntime;
}

export function tGlobal(
  key: keyof TranslationDict,
  vars?: Record<string, string | number>,
): string {
  return translate(activeLocaleRuntime, key, vars);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LensPLocale>(() => detectDefaultLocale());
  activeLocaleRuntime = locale;

  useEffect(() => {
    let active = true;
    void loadLocale().then((saved) => {
      if (active && saved && VALID_LOCALE_CODES.has(saved as LensPLocale)) {
        activeLocaleRuntime = saved as LensPLocale;
        setLocaleState(saved as LensPLocale);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setLocale = (next: LensPLocale) => {
    activeLocaleRuntime = next;
    setLocaleState(next);
    void saveLocale(next);
  };

  const value = useMemo<I18nContextValue>(() => {
    const meta = getLocaleMeta(locale);
    return {
      locale,
      setLocale,
      speechLang: meta.speechLang,
      t: (key, vars) => translate(locale, key, vars),
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
