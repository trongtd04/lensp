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
  confirmSyncNoteLiveCloud: string;
  confirmSyncNotePr: string;
  confirmBadgeLiveCloud: string;
  confirmBrandKitSummary: string; // "Sync {n} Brand Kit colors & tokens"
  confirmCancel: string;
  confirmActionLocal: string;
  confirmActionLive: string;
  confirmActionPr: string;
  confirmFooterHint: string;

  // Environment Menu & Publish Live (1-Line Script + GitHub)
  envPreviewLabel: string;
  envLocalCodeLabel: string;
  envLocalDescOnline: string;
  envLocalDescOffline: string;
  envOfflineLabel: string;
  envPublishLiveLabel: string;
  envInstantBadge: string;
  envLiveCloudDesc: string;
  envGitHubDesc: string;
  envVerifyDesc: string;
  envEditLabel: string;
  envConnectLabel: string;
  envLiveInstantPill: string;

  liveTabScript: string;
  liveTabGithub: string;
  liveCloudNoticeTitle: string;
  liveCloudNoticeBody: string;
  liveCloudGenerating: string;
  liveCloudGenerateBtn: string;
  liveStep1ChooseHost: string;
  liveHostAi: string;
  liveHostBuilder: string;
  liveHostCms: string;
  liveHostHtml: string;
  liveGuideAi: string;
  liveAiPromptCopyBtn: string;
  liveAiPromptCopiedBtn: string;
  liveAiPromptTemplate: string;
  liveGuideBuilder: string;
  liveGuideCms: string;
  liveGuideHtml: string;
  liveStep2Hint: string;
  liveCloudStep1: string;
  liveCloudVerifiedBadge: string;
  liveCloudCopyBtn: string;
  liveCloudCopiedBtn: string;
  liveCloudStep2Btn: string;
  liveCloudStayPreview: string;
  liveCloudDisconnect: string;
  liveCloudErrGenerate: string;
  liveCloudErrConnect: string;
  liveCloudErrNotFound: string;
  liveCloudToastVerified: string;
  liveCloudToastDisconnected: string;

  ghNoticeTitle: string;
  ghNoticeBody: string;
  ghContinueBtn: string;
  ghContinueHint: string;
  ghShowManualToken: string;
  ghHideManualToken: string;
  ghSignedIn: string;
  ghSwitchAccount: string;
  ghLoadReposBtn: string;
  ghLoadingRepos: string;
  ghPickRepoLabel: string;
  ghReadOnly: string;
  ghVerifying: string;
  ghSelectRepo: string;
  ghNotYourSite: string;
  ghAdvancedShow: string;
  ghAdvancedHide: string;
  ghDeployHookLabel: string;
  ghActiveBadge: string;
  ghSafePrMode: string;
  ghDisconnect: string;
  ghErrReadOnly: string;
  ghErrMismatch: string;
  ghErrHookHttps: string;
  ghToastVerified: string;
  ghToastDisconnected: string;
  ghToastHookSaved: string;
  ghToastHookRemoved: string;

  publishLiveBtn: string;
  publishAllBtn: string;
  publishLiveCloudTooltip: string;
  publishGithubTooltip: string;
  stageLivePublishing: string;
  toastLivePublished: string;
  toastLiveBrandPublished: string;
  toastLiveReverted: string;
  toastLiveNoChanges: string;
  toastLiveFailed: string;
  deployWarnTitle: string;
  deployWarnBody: string;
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
  onboardingStep5Body: 'Bấm Lưu code trên localhost, hoặc bật Publish Live (dán 1 dòng Script chạy tức thì 1 giây trên mọi web, hoặc nối GitHub) rồi lưu gộp nhiều chỉnh sửa cùng lúc cho nhanh.',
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
  confirmSyncNoteLive: 'Commit thẳng lên GitHub. Trang web live sẽ cập nhật thật cho mọi thiết bị sau ~30-60s nếu web đã nối GitHub Auto-Deploy (Cloudflare/Vercel/Netlify).',
  confirmSyncNoteLiveCloud: 'Đẩy trực tiếp lên {site} toàn cầu sau ~1 giây qua LensP Live Cloud. Mọi thiết bị thấy thay đổi ngay lập tức. Bấm Ctrl+Z bất cứ lúc nào để hoàn tác.',
  confirmSyncNotePr: 'Tạo nhánh mới và mở Pull Request để xem trước an toàn.',
  confirmBadgeLiveCloud: 'Live · Tức thì 1s ({site})',
  confirmBrandKitSummary: 'Đồng bộ {n} màu & biến Phong cách toàn dự án',
  confirmCancel: 'Hủy',
  confirmActionLocal: 'Lưu code ngay',
  confirmActionLive: 'Đăng web thật',
  confirmActionPr: 'Tạo Pull Request',
  confirmFooterHint: '0 token AI · Hỗ trợ Ctrl+Z hoàn tác bất cứ lúc nào',

  envPreviewLabel: 'Xem thử',
  envLocalCodeLabel: 'Code trên máy',
  envLocalDescOnline: 'Lưu chỉnh sửa thẳng vào file code trên máy',
  envLocalDescOffline: 'Local Bridge chưa bật (bấm để thử lại)',
  envOfflineLabel: 'Chưa bật',
  envPublishLiveLabel: 'Đăng web thật',
  envInstantBadge: 'Tức thì 1s',
  envLiveCloudDesc: 'Cập nhật thật sau 1 giây trên mọi thiết bị',
  envGitHubDesc: 'Tự commit lên GitHub khi lưu',
  envVerifyDesc: 'Xác minh chủ web (1 dòng Script hoặc GitHub)',
  envEditLabel: 'Sửa',
  envConnectLabel: 'Kết nối',
  envLiveInstantPill: 'Live · Tức thì 1s',

  liveTabScript: '⚡ Mọi web (Khuyên dùng)',
  liveTabGithub: 'Kho GitHub',
  liveCloudNoticeTitle: 'Bật quyền lưu trực tiếp lên web của bạn',
  liveCloudNoticeBody: 'Chỉ cần dán 1 dòng mã vào web đúng 1 lần để xác nhận bạn là chủ web. Từ đó về sau mọi chỉnh sửa sẽ lên web thật ngay sau 1 giây.',
  liveCloudGenerating: 'Đang chuẩn bị mã xác minh cho trang này...',
  liveCloudGenerateBtn: 'Thử tạo lại mã cho {site}',
  liveStep1ChooseHost: 'Bước 1: Bạn tạo trang web này bằng gì?',
  liveHostAi: 'AI (Lovable / Cursor)',
  liveHostBuilder: 'Webflow / Wix / Framer',
  liveHostCms: 'WordPress / Shopify',
  liveHostHtml: 'Code / HTML',
  liveGuideAi: 'Bấm nút bên dưới, dán vào khung chat AI đã tạo trang web này rồi đợi AI đăng lại web xong:',
  liveAiPromptCopyBtn: 'Sao chép câu lệnh nhờ AI gắn hộ',
  liveAiPromptCopiedBtn: 'Đã chép! Hãy dán vào khung chat AI',
  liveAiPromptTemplate: 'Hãy gắn đúng 1 dòng script này vào thẻ <head> của trang web rồi đăng lại (deploy) giúp tôi, giữ nguyên toàn bộ giao diện hiện tại:\n{tag}',
  liveGuideBuilder: 'Mở Site Settings → Custom Code → mục Head Code → Dán dòng mã dưới đây rồi bấm Publish:',
  liveGuideCms: 'WordPress: Cài plugin WPCode → dán vào mục Header. Shopify: Themes → Edit code → theme.liquid (dán trước </head>):',
  liveGuideHtml: 'Mở file index.html của web, dán dòng mã dưới đây ngay trước chữ </head> rồi lưu & đăng lại web:',
  liveStep2Hint: 'Bước 2: Sau khi đã gắn & cập nhật lại web xong, bấm nút dưới:',
  liveCloudStep1: 'Mã xác minh của {site}:',
  liveCloudVerifiedBadge: '✓ Đã xác minh',
  liveCloudCopyBtn: 'Sao chép',
  liveCloudCopiedBtn: 'Đã chép!',
  liveCloudStep2Btn: 'Kiểm tra & Bật Đăng web thật',
  liveCloudStayPreview: 'Ở lại chế độ Xem thử',
  liveCloudDisconnect: 'Ngắt kết nối',
  liveCloudErrGenerate: 'Không thể tạo mã Live Script.',
  liveCloudErrConnect: 'Không kết nối được tới LensP Live Cloud.',
  liveCloudErrNotFound: 'Chưa thấy mã xác nhận trên {site}. Hãy làm xong Bước 1 (đảm bảo web đã cập nhật lại), tải lại trang rồi bấm kiểm tra lại.',
  liveCloudToastVerified: 'Đã xác minh Live Script trên {site}! Đã bật Đăng web thật 1 giây.',
  liveCloudToastDisconnected: 'Đã ngắt kết nối Live Script của {site}',

  ghNoticeTitle: 'Xác minh quyền chủ trang {site}',
  ghNoticeBody: 'Chỉ hỏi 1 lần trên máy này. Đăng nhập và chọn đúng kho code của trang web để bật Đăng web thật.',
  ghContinueBtn: 'Tiếp tục với GitHub',
  ghContinueHint: 'Đăng nhập 1 lần · chọn đúng kho code · tự deploy khi lưu',
  ghShowManualToken: 'Hoặc dán GitHub token thủ công',
  ghHideManualToken: 'Ẩn ô dán token',
  ghSignedIn: '✓ Đã đăng nhập GitHub',
  ghSwitchAccount: 'Đổi tài khoản',
  ghLoadReposBtn: 'Tải',
  ghLoadingRepos: 'Đang tải danh sách kho code...',
  ghPickRepoLabel: 'Bấm chọn kho code của trang web này:',
  ghReadOnly: 'Chỉ đọc',
  ghVerifying: 'Đang kiểm tra...',
  ghSelectRepo: 'Chọn →',
  ghNotYourSite: 'Không phải web của bạn? Xem thử',
  ghAdvancedShow: '▸ Nâng cao',
  ghAdvancedHide: '▾ Nâng cao',
  ghDeployHookLabel: 'Deploy Hook URL (Cloudflare / Vercel / Netlify)',
  ghActiveBadge: '✓ Đang bật',
  ghSafePrMode: 'Chế độ an toàn: tạo Pull Request thay vì đẩy trực tiếp',
  ghDisconnect: 'Ngắt kết nối',
  ghErrReadOnly: 'Bạn không có quyền ghi vào {repo}. Chỉ chủ web mới bật được Đăng web thật.',
  ghErrMismatch: 'Kho {repo} không khớp với trang {site}. Giữ nguyên chế độ Xem thử.',
  ghErrHookHttps: 'Deploy Hook URL phải bắt đầu bằng https://',
  ghToastVerified: 'Đã xác minh & bật Đăng web thật cho {site} → {repo}',
  ghToastDisconnected: 'Đã ngắt kết nối {site}',
  ghToastHookSaved: 'Đã lưu Deploy Hook URL',
  ghToastHookRemoved: 'Đã gỡ Deploy Hook URL',

  publishLiveBtn: 'Đăng web thật ({n})',
  publishAllBtn: 'Đăng tất cả ({n})',
  publishLiveCloudTooltip: 'Đẩy thẳng lên web thật cho mọi thiết bị sau ~1 giây (0 token)',
  publishGithubTooltip: 'Commit trực tiếp lên GitHub để tự động cập nhật web thật (0 token)',
  stageLivePublishing: 'Đang đăng trực tiếp lên {site}...',
  toastLivePublished: 'Đã đăng {n} chỉnh sửa lên web thật (v{v}) trong <1s! Mọi thiết bị thấy ngay. (Ctrl+Z để hoàn tác)',
  toastLiveBrandPublished: 'Đã đăng Phong cách lên web thật (v{v}) trong <1s! (Ctrl+Z để hoàn tác)',
  toastLiveReverted: 'Đã hoàn tác web thật trên toàn cầu trong <1s (Ctrl+Z)',
  toastLiveNoChanges: 'Không có chỉnh sửa nào có thể đăng lên web.',
  toastLiveFailed: 'Đăng lên Live Cloud thất bại.',
  deployWarnTitle: 'Mới lưu trên GitHub',
  deployWarnBody: 'Đã lưu vào GitHub ({repo}), nhưng chưa thấy tự động deploy lên {site}. Hãy chuyển sang tab 1 dòng Script để cập nhật tức thì 1 giây, hoặc thêm Deploy Hook URL trong Nâng cao.',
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
  onboardingStep5Body: 'Click Sync Code on localhost, or enable Publish Live (1-line Script for instant 1s updates on any site, or GitHub) and batch edits together for best speed.',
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
  confirmSyncNoteLive: 'Commits directly to GitHub. Your live site updates for all visitors in ~30-60s once GitHub Auto-Deploy (Cloudflare/Vercel/Netlify) finishes.',
  confirmSyncNoteLiveCloud: 'Publishes directly to {site} worldwide in ~1 second via LensP Live Cloud. All devices see updates right away. Press Ctrl+Z anytime to roll back.',
  confirmSyncNotePr: 'Creates a new branch and opens a Pull Request for safe preview.',
  confirmBadgeLiveCloud: 'Live · Instant 1s ({site})',
  confirmBrandKitSummary: 'Sync {n} Brand Kit colors & design tokens',
  confirmCancel: 'Cancel',
  confirmActionLocal: 'Sync Now',
  confirmActionLive: 'Publish Live',
  confirmActionPr: 'Open PR',
  confirmFooterHint: '0 AI tokens · Press Ctrl+Z anytime to undo',

  envPreviewLabel: 'Preview',
  envLocalCodeLabel: 'Local Code',
  envLocalDescOnline: 'Save edits straight to local files',
  envLocalDescOffline: 'Bridge offline (click to retry)',
  envOfflineLabel: 'Offline',
  envPublishLiveLabel: 'Publish Live',
  envInstantBadge: 'Instant 1s',
  envLiveCloudDesc: '1-second live updates on all devices',
  envGitHubDesc: 'Commits to GitHub on save',
  envVerifyDesc: 'Verify ownership (1-line Script or GitHub)',
  envEditLabel: 'Edit',
  envConnectLabel: 'Connect',
  envLiveInstantPill: 'Live · Instant 1s',

  liveTabScript: '⚡ Any Site (Recommended)',
  liveTabGithub: 'GitHub Repo',
  liveCloudNoticeTitle: 'Turn on live saving for your website',
  liveCloudNoticeBody: 'Add 1 short line to your website once to prove you own it. After that, every edit goes live on all devices in 1 second.',
  liveCloudGenerating: 'Preparing verification code for this site...',
  liveCloudGenerateBtn: 'Retry generating code for {site}',
  liveStep1ChooseHost: 'Step 1: How did you build this website?',
  liveHostAi: 'AI (Lovable / Cursor)',
  liveHostBuilder: 'Webflow / Wix / Framer',
  liveHostCms: 'WordPress / Shopify',
  liveHostHtml: 'Code / HTML',
  liveGuideAi: 'Click below, paste into the AI chat that built your site, and wait for it to redeploy:',
  liveAiPromptCopyBtn: 'Copy prompt for your AI',
  liveAiPromptCopiedBtn: 'Copied! Paste into your AI chat',
  liveAiPromptTemplate: 'Please add this 1-line script inside the <head> of my website and redeploy it (keep all existing design unchanged):\n{tag}',
  liveGuideBuilder: 'Open Site Settings → Custom Code → Head Code → Paste the line below and click Publish:',
  liveGuideCms: 'WordPress: Install WPCode plugin → Header. Shopify: Themes → Edit code → theme.liquid (paste before </head>):',
  liveGuideHtml: 'Open your site\'s index.html, paste the line below right before </head>, then save & redeploy:',
  liveStep2Hint: 'Step 2: Once added & redeployed, click below:',
  liveCloudStep1: 'Verification snippet for {site}:',
  liveCloudVerifiedBadge: '✓ Verified',
  liveCloudCopyBtn: 'Copy',
  liveCloudCopiedBtn: 'Copied!',
  liveCloudStep2Btn: 'Verify & Enable Publish Live',
  liveCloudStayPreview: 'Stay in Preview',
  liveCloudDisconnect: 'Reset / Disconnect',
  liveCloudErrGenerate: 'Could not generate Live Script.',
  liveCloudErrConnect: 'Could not connect to LensP Live Cloud.',
  liveCloudErrNotFound: 'Verification code not found on {site} yet. Finish Step 1 (make sure your site is updated), reload the page, then click Verify again.',
  liveCloudToastVerified: 'Verified Live Script on {site}! Instant 1s Publish Live enabled.',
  liveCloudToastDisconnected: 'Disconnected Live Script for {site}',

  ghNoticeTitle: 'Verify ownership of {site}',
  ghNoticeBody: 'Asked once on this device. Sign in and pick the repo that matches this website to enable Publish Live.',
  ghContinueBtn: 'Continue with GitHub',
  ghContinueHint: 'Sign in once · pick your website repo · auto-deploys on save',
  ghShowManualToken: 'Or paste a GitHub token manually',
  ghHideManualToken: 'Hide manual token',
  ghSignedIn: '✓ Signed in to GitHub',
  ghSwitchAccount: 'Switch account',
  ghLoadReposBtn: 'Load',
  ghLoadingRepos: 'Loading your repositories...',
  ghPickRepoLabel: 'Click your website repo to connect:',
  ghReadOnly: 'Read-only',
  ghVerifying: 'Verifying...',
  ghSelectRepo: 'Select →',
  ghNotYourSite: 'Not your site? Stay in Preview',
  ghAdvancedShow: '▸ Advanced',
  ghAdvancedHide: '▾ Advanced',
  ghDeployHookLabel: 'Deploy Hook URL (Cloudflare / Vercel / Netlify)',
  ghActiveBadge: '✓ Active',
  ghSafePrMode: 'Safe mode: open Pull Request instead of pushing live',
  ghDisconnect: 'Disconnect',
  ghErrReadOnly: 'No write permission on {repo}. Only the site owner can enable Publish Live.',
  ghErrMismatch: '{repo} does not match {site}. Staying in Preview mode.',
  ghErrHookHttps: 'Deploy Hook URL must start with https://',
  ghToastVerified: 'Verified & enabled Publish Live for {site} → {repo}',
  ghToastDisconnected: 'Disconnected {site}',
  ghToastHookSaved: 'Saved Deploy Hook URL',
  ghToastHookRemoved: 'Removed Deploy Hook URL',

  publishLiveBtn: 'Publish Live ({n})',
  publishAllBtn: 'Publish All ({n})',
  publishLiveCloudTooltip: 'Publish live to all devices in ~1 second (0 tokens)',
  publishGithubTooltip: 'Commit directly to GitHub to auto-deploy live site (0 tokens)',
  stageLivePublishing: 'Publishing live to {site}...',
  toastLivePublished: 'Published {n} edits live (v{v}) in <1s! Visible on all devices now. (Ctrl+Z to revert)',
  toastLiveBrandPublished: 'Published Brand Kit live (v{v}) in <1s! (Ctrl+Z to revert)',
  toastLiveReverted: 'Reverted live site worldwide in <1s (Ctrl+Z)',
  toastLiveNoChanges: 'No publishable style, text, or AI edits found.',
  toastLiveFailed: 'Live Cloud publish failed.',
  deployWarnTitle: 'Saved to GitHub only',
  deployWarnBody: 'Saved to GitHub ({repo}), but no Auto-Deploy ran on {site}. Switch to 1-Line Script for instant 1s live updates, or add a Deploy Hook URL in Publish Live → Advanced.',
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
  onboardingStep5Body: 'localhostではコード同期、本番サイトでは1行スクリプト（全サイト1秒反映）またはGitHub連携で公開できます（複数箇所をまとめて一度に保存すると高速です）。',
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
  confirmSyncNoteLive: 'GitHubへ直接コミットします。GitHub自動デプロイが有効なら約30〜60秒で全デバイスに反映されます。',
  confirmSyncNoteLiveCloud: 'LensP Live Cloud経由で {site} へ約1秒で全世界に即時公開します。全デバイスにすぐ反映され、Ctrl+Zでいつでも元に戻せます。',
  confirmSyncNotePr: '新しいブランチとPull Requestを作成して安全にプレビューします。',
  confirmBadgeLiveCloud: 'Live · 即時1秒 ({site})',
  confirmBrandKitSummary: 'ブランドキットのカラー・トークン（{n}色）を同期',
  confirmCancel: 'キャンセル',
  confirmActionLocal: '今すぐ同期',
  confirmActionLive: '本番公開',
  confirmActionPr: 'PRを作成',
  confirmFooterHint: 'AIトークン消費なし · Ctrl+Zでいつでも元に戻せます',

  envPreviewLabel: 'プレビュー',
  envLocalCodeLabel: 'ローカルコード',
  envLocalDescOnline: '編集内容をローカルファイルへ直接保存',
  envLocalDescOffline: 'ブリッジ未接続（クリックで再試行）',
  envOfflineLabel: 'オフライン',
  envPublishLiveLabel: '本番公開',
  envInstantBadge: '即時1秒',
  envLiveCloudDesc: '全デバイスへ1秒でリアルタイム反映',
  envGitHubDesc: '保存時にGitHubへ自動コミット',
  envVerifyDesc: 'サイト所有確認（1行スクリプト または GitHub）',
  envEditLabel: '編集',
  envConnectLabel: '接続',
  envLiveInstantPill: 'Live · 即時1秒',

  liveTabScript: '⚡ 全サイト対応 (推奨)',
  liveTabGithub: 'GitHubリポジトリ',
  liveCloudNoticeTitle: 'このサイトへの直接保存をオンにする',
  liveCloudNoticeBody: 'あなたがサイトの所有者であることを確認するため、1行のコードを一度だけ追加します。その後は1秒で全デバイスに公開できます。',
  liveCloudGenerating: '認証コードを準備中...',
  liveCloudGenerateBtn: '{site} のコードを再生成',
  liveStep1ChooseHost: 'ステップ1: このサイトの作り方は？',
  liveHostAi: 'AI (Lovable / Cursor)',
  liveHostBuilder: 'Webflow / Wix / Framer',
  liveHostCms: 'WordPress / Shopify',
  liveHostHtml: 'コード / HTML',
  liveGuideAi: '下のボタンを押し、サイトを作ったAIチャットに貼り付けて再公開を待ってください:',
  liveAiPromptCopyBtn: 'AIに貼る指示文をコピー',
  liveAiPromptCopiedBtn: 'コピー済！AIチャットに貼り付けてください',
  liveAiPromptTemplate: '現在のデザインはそのままにして、この1行のscriptタグをサイトの<head>内に追加して再デプロイしてください:\n{tag}',
  liveGuideBuilder: 'Site Settings → Custom Code → Head Code を開き、下の1行を貼り付けて Publish を押してください:',
  liveGuideCms: 'WordPress: WPCodeプラグインのHeaderに貼り付け。Shopify: Themes → コードを編集 → theme.liquid の </head> の直前に貼り付け:',
  liveGuideHtml: 'index.html を開き、</head> の直前に下の1行を貼り付けて保存・再公開してください:',
  liveStep2Hint: 'ステップ2: 設置と再公開が終わったら下を押してください:',
  liveCloudStep1: '{site} の認証コード:',
  liveCloudVerifiedBadge: '✓ 認証済み',
  liveCloudCopyBtn: 'コピー',
  liveCloudCopiedBtn: 'コピー済!',
  liveCloudStep2Btn: '確認して本番公開を有効化',
  liveCloudStayPreview: 'プレビューのままにする',
  liveCloudDisconnect: 'リセット / 切断',
  liveCloudErrGenerate: 'ライブスクリプトを生成できませんでした。',
  liveCloudErrConnect: 'LensP Live Cloudに接続できませんでした。',
  liveCloudErrNotFound: '{site} に認証コードがまだ見つかりません。ステップ1を完了してサイトを更新後、ページを再読み込みしてもう一度確認してください。',
  liveCloudToastVerified: '{site} のライブスクリプトを認証しました！1秒本番公開が有効です。',
  liveCloudToastDisconnected: '{site} のライブスクリプトを切断しました',

  ghNoticeTitle: '{site} の所有権を確認',
  ghNoticeBody: 'この端末で初回のみ確認します。サインインしてこのサイトに対応するリポジトリを選ぶと本番公開が有効になります。',
  ghContinueBtn: 'GitHubで続行',
  ghContinueHint: '1回サインイン · リポジトリ選択 · 保存で自動デプロイ',
  ghShowManualToken: 'またはGitHubトークンを手動で貼り付け',
  ghHideManualToken: '手動トークン入力を隠す',
  ghSignedIn: '✓ GitHubにサインイン済み',
  ghSwitchAccount: 'アカウント切替',
  ghLoadReposBtn: '読込',
  ghLoadingRepos: 'リポジトリを読み込み中...',
  ghPickRepoLabel: '接続するサイトのリポジトリを選択:',
  ghReadOnly: '閲覧のみ',
  ghVerifying: '確認中...',
  ghSelectRepo: '選択 →',
  ghNotYourSite: '自分のサイトではない？プレビューへ',
  ghAdvancedShow: '▸ 詳細設定',
  ghAdvancedHide: '▾ 詳細設定',
  ghDeployHookLabel: 'Deploy Hook URL (Cloudflare / Vercel / Netlify)',
  ghActiveBadge: '✓ 有効',
  ghSafePrMode: '安全モード: 直接反映せずPull Requestを作成',
  ghDisconnect: '切断',
  ghErrReadOnly: '{repo} への書き込み権限がありません。サイト所有者のみ本番公開できます。',
  ghErrMismatch: '{repo} は {site} と一致しません。プレビューモードを維持します。',
  ghErrHookHttps: 'Deploy Hook URLは https:// で始まる必要があります',
  ghToastVerified: '{site} → {repo} の認証と本番公開を有効化しました',
  ghToastDisconnected: '{site} の接続を解除しました',
  ghToastHookSaved: 'Deploy Hook URLを保存しました',
  ghToastHookRemoved: 'Deploy Hook URLを削除しました',

  publishLiveBtn: '本番公開 ({n})',
  publishAllBtn: 'すべて公開 ({n})',
  publishLiveCloudTooltip: '全デバイスへ約1秒で即時公開（0トークン）',
  publishGithubTooltip: 'GitHubへ直接コミットして自動デプロイ（0トークン）',
  stageLivePublishing: '{site} へ公開中...',
  toastLivePublished: '{n}件の編集を本番公開しました (v{v}・1秒未満)！全デバイスに反映済。(Ctrl+Zで元に戻せます)',
  toastLiveBrandPublished: 'ブランドキットを本番公開しました (v{v}・1秒未満)！(Ctrl+Zで元に戻せます)',
  toastLiveReverted: '本番サイトを1秒未満で全世界ロールバックしました (Ctrl+Z)',
  toastLiveNoChanges: '公開可能なスタイル・テキスト・AI編集が見つかりません。',
  toastLiveFailed: 'Live Cloudへの公開に失敗しました。',
  deployWarnTitle: 'GitHubのみに保存されました',
  deployWarnBody: 'GitHub ({repo}) に保存しましたが、{site} で自動デプロイが実行されませんでした。即時1秒反映には「1行スクリプト」を使うか、詳細設定でDeploy Hook URLを追加してください。',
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
  onboardingStep5Body: 'localhost에서는 코드 동기화, 라이브 사이트는 1줄 스크립트(모든 웹 1초 반영) 또는 GitHub로 배포할 수 있습니다 (여러 수정 후 한 번에 저장하면 더 빠릅니다).',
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
  confirmSyncNoteLive: 'GitHub에 직접 커밋합니다. GitHub 자동 배포가 연결되어 있으면 약 30~60초 후 모든 기기에 반영됩니다.',
  confirmSyncNoteLiveCloud: 'LensP Live Cloud를 통해 {site}에 약 1초 만에 전 세계 실시간 배포합니다. 모든 기기에 즉시 반영되며 Ctrl+Z로 언제든 되돌릴 수 있습니다.',
  confirmSyncNotePr: '새 브랜치를 만들고 안전하게 미리볼 Pull Request를 엽니다.',
  confirmBadgeLiveCloud: 'Live · 즉시 1초 ({site})',
  confirmBrandKitSummary: '브랜드 키트 색상 및 토큰 {n}개 동기화',
  confirmCancel: '취소',
  confirmActionLocal: '지금 저장',
  confirmActionLive: '라이브 배포',
  confirmActionPr: 'PR 열기',
  confirmFooterHint: 'AI 토큰 0 · Ctrl+Z로 언제든 되돌릴 수 있습니다',

  envPreviewLabel: '미리보기',
  envLocalCodeLabel: '로컬 코드',
  envLocalDescOnline: '수정사항을 로컬 파일에 바로 저장',
  envLocalDescOffline: '브리지 오프라인 (클릭해 재시도)',
  envOfflineLabel: '오프라인',
  envPublishLiveLabel: '라이브 배포',
  envInstantBadge: '즉시 1초',
  envLiveCloudDesc: '모든 기기에 1초 만에 실시간 반영',
  envGitHubDesc: '저장 시 GitHub에 자동 커밋',
  envVerifyDesc: '소유권 확인 (1줄 스크립트 또는 GitHub)',
  envEditLabel: '편집',
  envConnectLabel: '연결',
  envLiveInstantPill: 'Live · 즉시 1초',

  liveTabScript: '⚡ 모든 웹 (추천)',
  liveTabGithub: 'GitHub 저장소',
  liveCloudNoticeTitle: '내 웹사이트 직접 저장 켜기',
  liveCloudNoticeBody: '웹사이트 소유자임을 확인하기 위해 짧은 코드 1줄만 한 번 추가하세요. 그다음부터는 모든 수정이 1초 만에 모든 기기에 반영됩니다.',
  liveCloudGenerating: '이 사이트의 인증 코드를 준비 중...',
  liveCloudGenerateBtn: '{site} 코드 다시 생성',
  liveStep1ChooseHost: '1단계: 이 웹사이트는 어떻게 만들었나요?',
  liveHostAi: 'AI (Lovable / Cursor)',
  liveHostBuilder: 'Webflow / Wix / Framer',
  liveHostCms: 'WordPress / Shopify',
  liveHostHtml: '코드 / HTML',
  liveGuideAi: '아래 버튼을 눌러 웹사이트를 만든 AI 채팅에 붙여넣고 재배포가 끝나길 기다리세요:',
  liveAiPromptCopyBtn: 'AI에게 보낼 명령어 복사',
  liveAiPromptCopiedBtn: '복사됨! AI 채팅에 붙여넣으세요',
  liveAiPromptTemplate: '기존 디자인은 그대로 두고, 아래 1줄 script 태그를 웹사이트의 <head> 안에 추가한 뒤 다시 배포해 주세요:\n{tag}',
  liveGuideBuilder: 'Site Settings → Custom Code → Head Code에 아래 코드를 붙여넣고 Publish를 누르세요:',
  liveGuideCms: 'WordPress: WPCode 플러그인 → Header에 붙여넣기. Shopify: 테마 → 코드 편집 → theme.liquid의 </head> 바로 위에 붙여넣기:',
  liveGuideHtml: 'index.html 파일을 열어 </head> 바로 위에 아래 코드를 붙여넣고 저장 후 다시 배포하세요:',
  liveStep2Hint: '2단계: 설치 및 재배포가 끝나면 아래 버튼을 누르세요:',
  liveCloudStep1: '{site} 인증 코드:',
  liveCloudVerifiedBadge: '✓ 인증됨',
  liveCloudCopyBtn: '복사',
  liveCloudCopiedBtn: '복사됨!',
  liveCloudStep2Btn: '확인 후 라이브 배포 켜기',
  liveCloudStayPreview: '미리보기 유지',
  liveCloudDisconnect: '초기화 / 연결 해제',
  liveCloudErrGenerate: '라이브 스크립트를 생성하지 못했습니다.',
  liveCloudErrConnect: 'LensP Live Cloud에 연결할 수 없습니다.',
  liveCloudErrNotFound: '{site}에서 아직 인증 코드를 찾지 못했습니다. 1단계를 완료해 사이트를 업데이트한 뒤 페이지를 새로고침하고 다시 확인해 주세요.',
  liveCloudToastVerified: '{site} 라이브 스크립트 인증 완료! 1초 라이브 배포가 활성화되었습니다.',
  liveCloudToastDisconnected: '{site} 라이브 스크립트 연결을 해제했습니다',

  ghNoticeTitle: '{site} 소유권 확인',
  ghNoticeBody: '이 기기에서 최초 1회만 확인합니다. 로그인 후 이 웹사이트와 일치하는 저장소를 선택하면 라이브 배포가 활성화됩니다.',
  ghContinueBtn: 'GitHub로 계속하기',
  ghContinueHint: '1회 로그인 · 웹사이트 저장소 선택 · 저장 시 자동 배포',
  ghShowManualToken: '또는 GitHub 토큰 직접 붙여넣기',
  ghHideManualToken: '수동 토큰 숨기기',
  ghSignedIn: '✓ GitHub 로그인됨',
  ghSwitchAccount: '계정 전환',
  ghLoadReposBtn: '불러오기',
  ghLoadingRepos: '저장소 목록 불러오는 중...',
  ghPickRepoLabel: '연결할 웹사이트 저장소를 클릭하세요:',
  ghReadOnly: '읽기 전용',
  ghVerifying: '확인 중...',
  ghSelectRepo: '선택 →',
  ghNotYourSite: '내 사이트가 아닌가요? 미리보기 유지',
  ghAdvancedShow: '▸ 고급 설정',
  ghAdvancedHide: '▾ 고급 설정',
  ghDeployHookLabel: 'Deploy Hook URL (Cloudflare / Vercel / Netlify)',
  ghActiveBadge: '✓ 활성',
  ghSafePrMode: '안전 모드: 바로 반영 대신 Pull Request 열기',
  ghDisconnect: '연결 해제',
  ghErrReadOnly: '{repo} 쓰기 권한이 없습니다. 사이트 소유자만 라이브 배포를 켤 수 있습니다.',
  ghErrMismatch: '{repo} 저장소가 {site}와 일치하지 않습니다. 미리보기 모드를 유지합니다.',
  ghErrHookHttps: 'Deploy Hook URL은 https://로 시작해야 합니다',
  ghToastVerified: '{site} → {repo} 인증 및 라이브 배포가 활성화되었습니다',
  ghToastDisconnected: '{site} 연결이 해제되었습니다',
  ghToastHookSaved: 'Deploy Hook URL을 저장했습니다',
  ghToastHookRemoved: 'Deploy Hook URL을 삭제했습니다',

  publishLiveBtn: '라이브 배포 ({n})',
  publishAllBtn: '모두 배포 ({n})',
  publishLiveCloudTooltip: '모든 기기에 약 1초 만에 즉시 배포 (0 토큰)',
  publishGithubTooltip: 'GitHub에 직접 커밋해 라이브 사이트 자동 배포 (0 토큰)',
  stageLivePublishing: '{site}에 실시간 배포 중...',
  toastLivePublished: '{n}개 수정을 라이브 배포했습니다 (v{v}, <1초)! 모든 기기에 즉시 반영됨. (Ctrl+Z로 되돌리기)',
  toastLiveBrandPublished: '브랜드 키트를 라이브 배포했습니다 (v{v}, <1초)! (Ctrl+Z로 되돌리기)',
  toastLiveReverted: '전 세계 라이브 사이트를 <1초 만에 되돌렸습니다 (Ctrl+Z)',
  toastLiveNoChanges: '배포할 수 있는 스타일, 텍스트 또는 AI 수정사항이 없습니다.',
  toastLiveFailed: 'Live Cloud 배포에 실패했습니다.',
  deployWarnTitle: 'GitHub에만 저장됨',
  deployWarnBody: 'GitHub ({repo})에 저장했지만 {site}의 자동 배포가 실행되지 않았습니다. 즉시 1초 배포를 위해 1줄 스크립트를 사용하거나 고급 설정에서 Deploy Hook URL을 추가하세요.',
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
  onboardingStep5Body: '本地开发一键同步代码，线上站点通过 1 行脚本（任意网站 1 秒上线）或 GitHub 一键发布（建议多处修改后一次批量保存，速度更快）。',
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
  confirmSyncNoteLive: '将直接提交到 GitHub。若站点已开启 GitHub 自动部署（Cloudflare/Vercel/Netlify），约 30-60 秒后所有设备可见。',
  confirmSyncNoteLiveCloud: '通过 LensP Live Cloud 约 1 秒直推 {site} 全球生效，所有设备立即可见。随时按 Ctrl+Z 一键撤回。',
  confirmSyncNotePr: '将创建新分支并打开 Pull Request，供您安全预览后再合并。',
  confirmBadgeLiveCloud: 'Live · 1秒上线 ({site})',
  confirmBrandKitSummary: '同步 {n} 种品牌配色与设计规范',
  confirmCancel: '取消',
  confirmActionLocal: '立即同步',
  confirmActionLive: '发布上线',
  confirmActionPr: '创建 PR',
  confirmFooterHint: '0 AI Token · 随时按 Ctrl+Z 撤回',

  envPreviewLabel: '预览',
  envLocalCodeLabel: '本地代码',
  envLocalDescOnline: '将修改直接保存到本地文件',
  envLocalDescOffline: '本地桥接未运行（点击重试）',
  envOfflineLabel: '未连接',
  envPublishLiveLabel: '发布上线',
  envInstantBadge: '1秒上线',
  envLiveCloudDesc: '所有设备 1 秒实时生效',
  envGitHubDesc: '保存时自动提交到 GitHub',
  envVerifyDesc: '验证站长权限（1 行脚本或 GitHub）',
  envEditLabel: '编辑',
  envConnectLabel: '连接',
  envLiveInstantPill: 'Live · 1秒上线',

  liveTabScript: '⚡ 任意网站 (推荐)',
  liveTabGithub: 'GitHub 仓库',
  liveCloudNoticeTitle: '开启网站直接保存上线',
  liveCloudNoticeBody: '只需在网站中添加 1 行代码一次，即可确认你是站长。之后每次修改 1 秒同步到所有设备。',
  liveCloudGenerating: '正在为此网站准备验证代码...',
  liveCloudGenerateBtn: '重新生成 {site} 的代码',
  liveStep1ChooseHost: '第 1 步：你是用什么工具搭建这个网站的？',
  liveHostAi: 'AI (Lovable / Cursor)',
  liveHostBuilder: 'Webflow / Wix / Framer',
  liveHostCms: 'WordPress / Shopify',
  liveHostHtml: '代码 / HTML',
  liveGuideAi: '点击下方按钮，粘贴到搭建此网站的 AI 对话框中，等 AI 重新发布网站即可：',
  liveAiPromptCopyBtn: '一键复制发给 AI 的指令',
  liveAiPromptCopiedBtn: '已复制！请粘贴到 AI 对话框',
  liveAiPromptTemplate: '请保留现有设计不变，将这 1 行 script 标签添加到网站的 <head> 中并重新部署上线：\n{tag}',
  liveGuideBuilder: '打开 Site Settings → Custom Code → Head Code，粘贴下方代码后点击 Publish：',
  liveGuideCms: 'WordPress：安装 WPCode 插件 → 粘贴到 Header。Shopify：模板 → 编辑代码 → theme.liquid（粘贴在 </head> 之前）：',
  liveGuideHtml: '打开网站的 index.html 文件，将下方代码粘贴到 </head> 之前，保存并重新上传网站：',
  liveStep2Hint: '第 2 步：粘贴并重新发布网站后，点击下方按钮：',
  liveCloudStep1: '{site} 的验证代码：',
  liveCloudVerifiedBadge: '✓ 已验证',
  liveCloudCopyBtn: '复制',
  liveCloudCopiedBtn: '已复制!',
  liveCloudStep2Btn: '检测并开启发布上线',
  liveCloudStayPreview: '保持预览模式',
  liveCloudDisconnect: '重置 / 断开',
  liveCloudErrGenerate: '无法生成实时脚本。',
  liveCloudErrConnect: '无法连接到 LensP Live Cloud。',
  liveCloudErrNotFound: '尚未在 {site} 检测到验证代码。请先完成第 1 步并确保网站已更新，刷新页面后再点击检测。',
  liveCloudToastVerified: '已验证 {site} 的实时脚本！1 秒发布上线已启用。',
  liveCloudToastDisconnected: '已断开 {site} 的实时脚本',

  ghNoticeTitle: '验证 {site} 的站长权限',
  ghNoticeBody: '此设备仅验证一次。登录并选择与当前网站匹配的仓库即可开启发布上线。',
  ghContinueBtn: '使用 GitHub 登录',
  ghContinueHint: '一次登录 · 选择网站仓库 · 保存自动部署',
  ghShowManualToken: '或手动粘贴 GitHub Token',
  ghHideManualToken: '隐藏手动 Token 输入',
  ghSignedIn: '✓ 已登录 GitHub',
  ghSwitchAccount: '切换账号',
  ghLoadReposBtn: '加载',
  ghLoadingRepos: '正在加载您的仓库...',
  ghPickRepoLabel: '点击选择此网站对应的仓库：',
  ghReadOnly: '只读',
  ghVerifying: '验证中...',
  ghSelectRepo: '选择 →',
  ghNotYourSite: '不是你的网站？保持预览',
  ghAdvancedShow: '▸ 高级设置',
  ghAdvancedHide: '▾ 高级设置',
  ghDeployHookLabel: 'Deploy Hook URL (Cloudflare / Vercel / Netlify)',
  ghActiveBadge: '✓ 已启用',
  ghSafePrMode: '安全模式：打开 Pull Request 而不是直接上线',
  ghDisconnect: '断开连接',
  ghErrReadOnly: '您没有 {repo} 的写入权限。仅网站所有者可开启发布上线。',
  ghErrMismatch: '{repo} 与 {site} 不匹配，继续保持预览模式。',
  ghErrHookHttps: 'Deploy Hook URL 必须以 https:// 开头',
  ghToastVerified: '已验证并开启 {site} → {repo} 的发布上线',
  ghToastDisconnected: '已断开 {site}',
  ghToastHookSaved: '已保存 Deploy Hook URL',
  ghToastHookRemoved: '已移除 Deploy Hook URL',

  publishLiveBtn: '发布上线 ({n})',
  publishAllBtn: '全部发布 ({n})',
  publishLiveCloudTooltip: '约 1 秒全球同步至所有设备（0 Token）',
  publishGithubTooltip: '直接提交至 GitHub 自动部署线上站点（0 Token）',
  stageLivePublishing: '正在发布至 {site}...',
  toastLivePublished: '已将 {n} 项修改发布上线 (v{v}，1秒内)！所有设备立即可见。(按 Ctrl+Z 撤回)',
  toastLiveBrandPublished: '品牌风格已发布上线 (v{v}，1秒内)！(按 Ctrl+Z 撤回)',
  toastLiveReverted: '已在 1 秒内全球撤回线上站点修改 (Ctrl+Z)',
  toastLiveNoChanges: '未找到可发布的样式、文本或 AI 修改。',
  toastLiveFailed: 'Live Cloud 发布失败。',
  deployWarnTitle: '仅保存到 GitHub',
  deployWarnBody: '已提交至 GitHub ({repo})，但 {site} 未触发自动部署。请切换到「1行脚本」实现 1 秒实时生效，或在高级设置中添加 Deploy Hook URL。',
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
  onboardingStep5Body: 'Sincroniza en localhost o activa Publicar en vivo (1 línea Script en 1s para cualquier web, o GitHub) y agrupa cambios para ir más rápido.',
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
  confirmSyncNoteLive: 'Se enviará directo a GitHub. Todos los visitantes verán el cambio en ~30-60s si tu sitio tiene Auto-Deploy de GitHub.',
  confirmSyncNoteLiveCloud: 'Se publica directamente en {site} en ~1 segundo vía LensP Live Cloud. Todos los dispositivos verán los cambios al instante. Pulsa Ctrl+Z cuando quieras para revertir.',
  confirmSyncNotePr: 'Se creará una rama nueva y un Pull Request para previsualizar con seguridad.',
  confirmBadgeLiveCloud: 'Live · Al instante 1s ({site})',
  confirmBrandKitSummary: 'Sincronizar {n} colores y tokens de Estilo',
  confirmCancel: 'Cancelar',
  confirmActionLocal: 'Sincronizar',
  confirmActionLive: 'Publicar',
  confirmActionPr: 'Abrir PR',
  confirmFooterHint: '0 tokens IA · Pulsa Ctrl+Z cuando quieras para deshacer',

  envPreviewLabel: 'Vista previa',
  envLocalCodeLabel: 'Código local',
  envLocalDescOnline: 'Guardar cambios directo en archivos locales',
  envLocalDescOffline: 'Puente desconectado (clic para reintentar)',
  envOfflineLabel: 'Sin conexión',
  envPublishLiveLabel: 'Publicar en vivo',
  envInstantBadge: 'Al instante 1s',
  envLiveCloudDesc: 'Actualización en 1 segundo en todos los dispositivos',
  envGitHubDesc: 'Hace commit en GitHub al guardar',
  envVerifyDesc: 'Verificar propiedad (1 línea Script o GitHub)',
  envEditLabel: 'Editar',
  envConnectLabel: 'Conectar',
  envLiveInstantPill: 'Live · Al instante 1s',

  liveTabScript: '⚡ Cualquier web (Recomendado)',
  liveTabGithub: 'Repo GitHub',
  liveCloudNoticeTitle: 'Activa el guardado en vivo en tu web',
  liveCloudNoticeBody: 'Agrega 1 línea corta a tu sitio una sola vez para confirmar que eres el dueño. Después, cada cambio se verá en 1 segundo en todos los dispositivos.',
  liveCloudGenerating: 'Preparando código de verificación...',
  liveCloudGenerateBtn: 'Reintentar código para {site}',
  liveStep1ChooseHost: 'Paso 1: ¿Cómo creaste este sitio web?',
  liveHostAi: 'IA (Lovable / Cursor)',
  liveHostBuilder: 'Webflow / Wix / Framer',
  liveHostCms: 'WordPress / Shopify',
  liveHostHtml: 'Código / HTML',
  liveGuideAi: 'Pulsa el botón de abajo, pégalo en el chat de la IA que creó tu sitio y espera a que lo vuelva a publicar:',
  liveAiPromptCopyBtn: 'Copiar instrucción para tu IA',
  liveAiPromptCopiedBtn: '¡Copiado! Pégalo en tu chat de IA',
  liveAiPromptTemplate: 'Por favor agrega esta línea de script dentro del <head> de mi sitio web y vuelve a publicarlo (mantén todo el diseño actual sin cambios):\n{tag}',
  liveGuideBuilder: 'Abre Site Settings → Custom Code → Head Code → Pega la línea de abajo y pulsa Publish:',
  liveGuideCms: 'WordPress: Instala el plugin WPCode → Header. Shopify: Temas → Editar código → theme.liquid (pega antes de </head>):',
  liveGuideHtml: 'Abre el archivo index.html de tu sitio, pega la línea de abajo justo antes de </head>, guarda y vuelve a subir tu web:',
  liveStep2Hint: 'Paso 2: Cuando ya esté pegado y publicado, pulsa abajo:',
  liveCloudStep1: 'Código de verificación de {site}:',
  liveCloudVerifiedBadge: '✓ Verificado',
  liveCloudCopyBtn: 'Copiar',
  liveCloudCopiedBtn: '¡Copiado!',
  liveCloudStep2Btn: 'Verificar y activar Publicar en vivo',
  liveCloudStayPreview: 'Seguir en Vista previa',
  liveCloudDisconnect: 'Reiniciar / Desconectar',
  liveCloudErrGenerate: 'No se pudo generar el Live Script.',
  liveCloudErrConnect: 'No se pudo conectar con LensP Live Cloud.',
  liveCloudErrNotFound: 'Aún no se encuentra el código en {site}. Completa el Paso 1 (asegúrate de actualizar tu sitio), recarga la página y pulsa Verificar de nuevo.',
  liveCloudToastVerified: '¡Live Script verificado en {site}! Publicación en 1s activada.',
  liveCloudToastDisconnected: 'Live Script desconectado para {site}',

  ghNoticeTitle: 'Verificar propiedad de {site}',
  ghNoticeBody: 'Se solicita una vez en este dispositivo. Inicia sesión y elige el repositorio de esta web para activar Publicar en vivo.',
  ghContinueBtn: 'Continuar con GitHub',
  ghContinueHint: 'Inicia sesión una vez · elige tu repo · autodespliegue al guardar',
  ghShowManualToken: 'O pega un token de GitHub manualmente',
  ghHideManualToken: 'Ocultar token manual',
  ghSignedIn: '✓ Sesión iniciada en GitHub',
  ghSwitchAccount: 'Cambiar cuenta',
  ghLoadReposBtn: 'Cargar',
  ghLoadingRepos: 'Cargando tus repositorios...',
  ghPickRepoLabel: 'Haz clic en el repositorio de tu sitio:',
  ghReadOnly: 'Solo lectura',
  ghVerifying: 'Verificando...',
  ghSelectRepo: 'Elegir →',
  ghNotYourSite: '¿No es tu sitio? Seguir en Vista previa',
  ghAdvancedShow: '▸ Avanzado',
  ghAdvancedHide: '▾ Avanzado',
  ghDeployHookLabel: 'Deploy Hook URL (Cloudflare / Vercel / Netlify)',
  ghActiveBadge: '✓ Activo',
  ghSafePrMode: 'Modo seguro: abrir Pull Request en vez de publicar directo',
  ghDisconnect: 'Desconectar',
  ghErrReadOnly: 'Sin permiso de escritura en {repo}. Solo el propietario puede publicar en vivo.',
  ghErrMismatch: '{repo} no coincide con {site}. Se mantiene Vista previa.',
  ghErrHookHttps: 'La Deploy Hook URL debe empezar por https://',
  ghToastVerified: 'Verificado y activado Publicar en vivo para {site} → {repo}',
  ghToastDisconnected: 'Desconectado {site}',
  ghToastHookSaved: 'Deploy Hook URL guardada',
  ghToastHookRemoved: 'Deploy Hook URL eliminada',

  publishLiveBtn: 'Publicar ({n})',
  publishAllBtn: 'Publicar todo ({n})',
  publishLiveCloudTooltip: 'Publica en vivo en todos los dispositivos en ~1 segundo (0 tokens)',
  publishGithubTooltip: 'Hace commit directo en GitHub para autodesplegar tu sitio (0 tokens)',
  stageLivePublishing: 'Publicando en vivo en {site}...',
  toastLivePublished: '¡{n} cambios publicados en vivo (v{v}) en <1s! Visible ya en todos los dispositivos. (Ctrl+Z para revertir)',
  toastLiveBrandPublished: '¡Estilo de Marca publicado en vivo (v{v}) en <1s! (Ctrl+Z para revertir)',
  toastLiveReverted: 'Sitio en vivo revertido globalmente en <1s (Ctrl+Z)',
  toastLiveNoChanges: 'No se encontraron cambios de estilo, texto o IA para publicar.',
  toastLiveFailed: 'Error al publicar en Live Cloud.',
  deployWarnTitle: 'Guardado solo en GitHub',
  deployWarnBody: 'Guardado en GitHub ({repo}), pero no se ejecutó Auto-Deploy en {site}. Usa 1 línea Script para publicar en 1s al instante, o añade una Deploy Hook URL en Avanzado.',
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
