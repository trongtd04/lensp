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
  onboardingGuideHeader: string;
  onboardingCollapseBtn: string;
  onboardingExpandBtn: string;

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

  // Environment Menu & Publish Live (3-Step Apple Setup + GitHub)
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
  liveWizardStepOf: string; // "Step {step} of {total}"
  liveWizardStep1Title: string;
  liveWizardStep2Title: string;
  liveWizardStep3Title: string;
  liveWizardStep3Body: string;
  liveWizardContinue: string;
  liveWizardBack: string;
  liveWizardChecking: string;
  liveWizardSwitchGithub: string;
  liveWizardSwitchAnySite: string;
  liveWizardConnectedTitle: string;
  liveWizardConnectedBody: string;
  liveWizardViewCode: string;
  liveStep1ChooseHost: string;
  liveHostAi: string;
  liveHostAiSub: string;
  liveHostBuilder: string;
  liveHostBuilderSub: string;
  liveHostCms: string;
  liveHostCmsSub: string;
  liveHostHtml: string;
  liveHostHtmlSub: string;
  liveHostSuggestedBadge: string;
  liveHostDetectedHint: string; // "Detected: {platform}"
  liveHostUnsureBtn: string;
  liveGuideHandoff: string;
  liveHandoffCopyBtn: string;
  liveHandoffCopiedBtn: string;
  liveHandoffTemplate: string;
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

  // Host-first Auto-Detect & Direct Deep-Link Flow
  hostStepPickTitle: string;
  hostStepPickBody: string;
  hostDetectedBadge: string; // "Detected {platform}"
  hostChangeBtn: string;
  hostShowMore: string;
  hostShowLess: string;
  hostViewCodeToggle: string;
  hostHideCodeToggle: string;
  hostStep1GrantTitle: string; // "Connect {platform}"
  hostCopyAndOpenBtn: string; // "Copy code and open {platform}"
  hostCopiedAndOpenedBtn: string; // "Copied. Paste in {platform} and save."
  hostCopyPromptAndOpenBtn: string; // "Copy prompt and open {platform}"
  hostCopyCodeOnlyBtn: string;
  hostAutoVerifyHint: string;
  hostVerifyNowBtn: string;
  hostAltUseGithub: string;
  hostAltUseCode: string;
  hostAltCopyAi: string;
  hostAltCopiedAi: string;
  hostErrNotFound: string; // "Not detected on {site} yet. Make sure you saved and published on {platform}, then try again."
  hostSubGithub: string;
  hostSubCloudflare: string;
  hostSubVercel: string;
  hostSubWordpress: string;
  hostSubShopify: string;
  hostSubFramer: string;
  hostSubWebflow: string;
  hostSubWix: string;
  hostSubLovable: string;
  hostSubCustom: string;
  hostGuideWordpress: string;
  hostGuideShopify: string;
  hostGuideFramer: string;
  hostGuideWebflow: string;
  hostGuideWix: string;
  hostGuideCloudflare: string;
  hostGuideVercel: string;
  hostGuideLovable: string;
  hostGuideCustom: string;

  // Floating Cross-Tab Setup Co-Pilot & Patched HTML Download
  hostDownloadHtmlBtn: string;
  hostDownloadedHtmlBtn: string;
  hostRedownloadBtn: string;
  hostMoreOptionsToggle: string;
  hostStep1DownloadTitle: string;
  hostStep1DownloadBody: string;
  hostStep2UploadTitle: string; // "Upload to {platform}"
  hostStep2CloudflareBody: string;
  hostStep2CustomBody: string;
  hostOpenCloudflareBtn: string;
  copilotTitle: string; // "Connecting {site}"
  copilotCopyCode: string;
  copilotCopyPrompt: string;
  copilotAutoFill: string;
  copilotAutoFilled: string;
  copilotDone: string;
  copilotMinimize: string;
  copilotExpand: string;
  copilotDragHint: string;
  copilotReturnHint: string;
  copilotStepsCloudflare: string; // 3 steps separated by ||
  copilotStepsWordpress: string;
  copilotStepsShopify: string;
  copilotStepsFramer: string;
  copilotStepsWebflow: string;
  copilotStepsWix: string;
  copilotStepsLovable: string;
  copilotStepsVercel: string;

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
  openBrandKit: 'Mở Phong cách',
  brandKitTooltip: 'Phong cách. Quét màu toàn trang và đồng bộ một chạm.',
  pickUiOn: 'Tắt chế độ chọn',
  pickUiOff: 'Chọn phần tử',
  pickUiTooltipOn: 'Đang chọn phần tử. Nhấn để chọn hoặc kéo để chọn nhiều.',
  pickUiTooltipOff: 'Chọn bất kỳ phần tử nào trên trang để chỉnh sửa.',
  siteDisabledTooltip: 'Chỉnh sửa đang tạm tắt trên trang này.',
  languageLabel: 'Ngôn ngữ',
  minimizeTooltip: 'Thu gọn LensP (Alt+L)',
  closeTooltip: 'Đóng LensP',
  reopenTooltip: 'Mở lại LensP (Alt+L)',

  onboardingTitleIdlePrefix: 'Nhấn ',
  onboardingTitleIdleAction: 'Chọn phần tử',
  onboardingTitleIdleSuffix: ' ở trên để bắt đầu.',
  onboardingTitleActivePrefix: 'Đang bật ',
  onboardingTitleActiveAction: 'Chọn phần tử',
  onboardingTitleActiveSuffix: '. Nhấn vào bất kỳ đâu trên trang.',
  onboardingStep1Title: '1. Chọn nhanh.',
  onboardingStep1Body: 'Nhấn vào một phần tử, hoặc kéo để chọn nhiều khối cùng lúc.',
  onboardingStep2Title: '2. Đổi kích thước.',
  onboardingStep2BodyBefore: 'Kéo cạnh xanh để căn chỉnh mượt mà. Giữ',
  onboardingStep2BodyAfter: 'để kéo tự do.',
  onboardingStep3Title: '3. Hoàn tác tức thì.',
  onboardingStep3BodyMid: 'lùi lại cả bản đã lưu và giao diện.',
  onboardingStep3BodyEnd: 'để làm lại.',
  onboardingStep4Title: '4. Trợ lý AI và Giọng nói.',
  onboardingStep4Body: 'Chọn AI ở thanh dưới, kéo phần tử vào ô nhập hoặc nói qua micro.',
  onboardingStep5Title: '5. Lưu và Xuất bản.',
  onboardingStep5Body: 'Xuất bản trực tiếp lên trang web của bạn, hoặc lưu vào mã nguồn trên máy. Gom nhiều chỉnh sửa để xuất bản cùng lúc.',
  onboardingStep6Title: '6. Phong cách toàn trang.',
  onboardingStep6Body: 'Nhấn biểu tượng bảng màu ở trên để đồng bộ màu sắc toàn dự án.',
  onboardingTryPlayground: 'Mở trang mẫu để thử ngay ↗',
  onboardingGuideHeader: 'Hướng dẫn nhanh',
  onboardingCollapseBtn: 'Thu gọn',
  onboardingExpandBtn: 'Xem hướng dẫn',

  elButton: 'Nút',
  elLink: 'Liên kết',
  elHeading: 'Tiêu đề',
  elImage: 'Hình ảnh',
  elIcon: 'Biểu tượng',
  elInput: 'Ô nhập',
  elNav: 'Điều hướng',
  elHeader: 'Đầu trang',
  elFooter: 'Chân trang',
  elSection: 'Khối nội dung',
  elText: 'Văn bản',
  elListItem: 'Mục',
  elList: 'Danh sách',

  previewDesc: 'Thử thay đổi riêng trên máy bạn. Tải lại để về gốc.',
  disableOnSite: 'Tạm tắt trên trang này',
  enableOnSite: 'Bật lại trên trang này',
  systemPageLocked: 'Trang hệ thống được bảo vệ nên không hỗ trợ chỉnh sửa.',
  selectAiProvider: 'Chọn trợ lý AI',
  addCustomApi: 'Thêm kết nối riêng',
  backLabel: 'Quay lại',
  saveLabel: 'Lưu',
  createLabel: 'Tạo',
  useLabel: 'Dùng',
  lockedLabel: 'Đã khóa',
  readyLabel: 'Sẵn sàng',
  weeklyLabel: 'Tuần',
  deleteKeyLabel: 'Xóa khóa',
  quickWebLabel: 'Dùng tài khoản Web',
  savedLocallyHint: 'Chỉ lưu riêng tư trên trình duyệt của bạn.',
  manageApiKeys: 'Quản lý khóa kết nối',
  openKeyPage: 'Lấy khóa',
  noProjectsHint: 'Chưa có dự án. LensP tự tạo khi bạn bắt đầu chỉnh sửa.',
  fixedChatLinkOptional: 'Liên kết trò chuyện cố định (tùy chọn)',

  chatEmptyPrompt: 'Mô tả thay đổi bạn muốn bên dưới để bắt đầu với {provider}.',
  chatApply: 'Áp dụng',
  chatHideCode: 'Ẩn mã',
  chatViewCode: 'Xem mã',
  chatCopied: 'Đã sao chép',
  chatCopyCode: 'Sao chép mã',
  chatUpdatedFile: 'Đã cập nhật {file}',
  chatLines: '{count} dòng',
  chatPreviewOnPage: 'Xem thử trên trang',
  chatSaveToCode: 'Lưu vào mã nguồn',
  chatDownloadImage: 'Tải hình ảnh',
  chatWaitingUi: '{provider} đang hoàn thiện giao diện...',
  chatWaitingReply: '{provider} đang trả lời...',
  chatStop: 'Dừng',
  chatSyncReply: 'Lấy kết quả',
  chatOpenTab: 'Mở {provider}',
  chatClose: 'Đóng',

  animNone: 'Không',
  animFadeUp: 'Hiện lên',
  animBlurIn: 'Rõ dần',
  animZoomIn: 'Phóng nhẹ',
  animFloat: 'Lơ lửng',
  animPulseGlow: 'Tỏa sáng',
  glassBlurLabel: 'Độ mờ kính',
  shadowLight: 'Nhẹ',
  shadowMedium: 'Vừa',
  shadowDeep: 'Sâu',
  glowBlue: 'Xanh dương',
  glowPurple: 'Tím',
  glowGreen: 'Xanh lá',
  hoverPreviewHint: 'Di chuột lên phần tử trên trang để xem trước.',
  easeSmooth: 'Mượt',
  easeSpring: 'Đàn hồi',
  replayLabel: 'Phát lại',
  closeLabel: 'Đóng',
  transparentLabel: 'Trong suốt',
  siteDisabledTitle: 'Chỉnh sửa đang tạm tắt trên trang này',
  siteDisabledHintBefore: 'Mở mục ',
  siteDisabledHintAction: 'Đang tắt ▾',
  siteDisabledHintAfter: ' ở thanh dưới để bật lại.',

  backToList: 'Quay lại',
  backToListTooltip: 'Bỏ chọn phần tử hiện tại',
  selectedMultiple: 'Đã chọn {n} phần tử',
  layersToggle: 'Hiện hoặc ẩn lớp',
  attachComponent: 'Thêm vào ô lệnh',

  saveCode: 'Lưu code ({n})',
  saving: 'Đang lưu...',
  saveCodeTooltip: 'Lưu trực tiếp vào mã nguồn. Hỗ trợ Ctrl+Z.',
  rescanTokens: 'Quét lại bảng màu trên trang',
  tabAutoLayout: 'Bố cục',
  tabEffects: 'Hiệu ứng',
  tabMotion: 'Chuyển động',
  tabOpenHint: 'Mở tùy chỉnh {tab}',
  tabAppliedHint: 'Đang dùng {tab}. Nhấn để điều chỉnh.',
  chooseEffect: 'Hiệu ứng',
  chooseMotion: 'Chuyển động',
  hoverToPreview: 'Di chuột để xem trước',
  effectNone: 'Không',
  effectGlass: 'Kính mờ',
  effectShadow: 'Đổ bóng',
  effectGlow: 'Tỏa sáng',
  effectLift: 'Nâng nhẹ',
  effectShimmer: 'Ánh lướt',
  effectScale: 'Phóng nhẹ',
  opacityLabel: 'Độ mờ',
  shadowDepthLabel: 'Độ sâu bóng',
  glowColorLabel: 'Màu sáng',
  motionNone: 'Không',
  motionFadeUp: 'Hiện lên',
  motionBlurIn: 'Rõ dần',
  motionZoomIn: 'Phóng nhẹ',
  motionFloat: 'Lơ lửng',
  motionPulseGlow: 'Tỏa sáng',
  motionReplay: 'Phát lại',
  motionSpeed: 'Thời lượng',
  motionEasing: 'Chuyển động',

  queuePending: 'Đang chờ ({n})',
  queuePendingTooltip: 'Các thay đổi chưa lưu',
  queueSaveAll: 'Lưu tất cả ({n})',
  queueSaveAllTooltip: 'Lưu toàn bộ thay đổi cùng lúc. Hỗ trợ Ctrl+Z.',
  queueChangesCount: '{n} thay đổi',
  queueUndo: 'Hoàn tác',
  queueUndoItemTooltip: 'Hoàn tác phần tử này',
  queueUndoPropTooltip: 'Hoàn tác thuộc tính này',
  queueClickCardTooltip: 'Nhấn để mở phần tử này',
  queueClickPropTooltip: 'Nhấn để chỉnh thông số này',
  queueRationalePlaceholder: 'Thêm ghi chú...',
  queueCopyJsonTooltip: 'Sao chép JSON',
  queueViewJsonTooltip: 'Xem JSON',

  propColor: 'Màu chữ',
  propBg: 'Màu nền',
  propRadius: 'Bo góc',
  propShadow: 'Bóng & Sáng',
  propFontSize: 'Cỡ chữ',
  propOpacity: 'Độ mờ',
  propGlass: 'Kính mờ',
  propBorder: 'Viền',
  propTransition: 'Chuyển tiếp',
  propHover: 'Khi di chuột',

  brandKitTitle: 'Phong cách',
  brandKitBack: 'Quay lại',
  brandKitSynced: 'Đồng bộ',
  brandKitUnsaved: 'Chưa lưu',
  brandKitReset: 'Đặt lại',
  brandKitResetTooltip: 'Khôi phục màu sắc ban đầu của trang',
  brandKitScan: 'Quét trang',
  brandKitUpload: 'Nhập tệp',
  brandKitUploadTooltip: 'Hỗ trợ .css, .json và .md',
  brandKitEmptyTitle: 'Chưa có bộ phong cách',
  brandKitEmptyBody: 'Quét trang để lấy màu tự động, hoặc nhập từ tệp có sẵn.',
  brandKitColors: 'Màu sắc',
  brandKitPagesCount: '({n} trang)',
  brandKitAddColor: 'Thêm màu',
  brandKitRadii: 'Bo góc',
  brandKitFontSizes: 'Cỡ chữ',
  brandKitSaveSync: 'Lưu và đồng bộ',
  brandKitSaveProject: 'Lưu cho dự án',
  brandKitExport: 'Xuất tệp',
  brandKitExportTooltip: 'Tải về dưới dạng .css',
  brandKitSiteDisabledNotice: 'Chỉnh sửa đang tạm tắt trên trang này.',
  brandKitImportedFeedback: 'Đã nhập {n} màu từ {file}.',
  brandKitImportError: 'Không thể đọc tệp này.',
  brandKitColorNew: 'Màu {n}',

  promptPlaceholder: 'Mô tả thay đổi bạn muốn, hoặc kéo phần tử vào đây...',
  promptChooseAi: 'Chọn AI',
  promptChooseAiFirst: 'Chọn trợ lý AI trước khi gửi',
  promptSendAria: 'Gửi yêu cầu',
  promptVoiceStart: 'Nhập bằng giọng nói',
  promptVoiceStop: 'Dừng thu âm',
  promptVoiceMicDenied: 'Hãy cấp quyền Micro trong Chrome để dùng giọng nói.',
  promptVoiceUnsupported: 'Trình duyệt này chưa hỗ trợ nhận diện giọng nói.',
  promptResetAllTooltip: 'Đặt lại mọi thay đổi chưa lưu',
  promptCopyTooltip: 'Sao chép yêu cầu',
  promptDisabledBanner: 'Chỉnh sửa đang tạm tắt trên trang này.',
  promptDisableOnSite: 'Tạm tắt trên trang này',
  promptEnableOnSite: 'Bật lại trên trang này',
  promptDisabledBadge: 'Đang tắt',
  promptEnvAria: 'Chọn chế độ lưu',
  promptProjectAria: 'Chọn dự án',
  promptNoProjects: 'Chưa có dự án nào.',

  toastLanguageChanged: 'Đã đổi ngôn ngữ sang {lang}.',
  toastBrandReset: 'Đã khôi phục màu sắc gốc.',
  toastUndoSelection: 'Đã quay lại vùng chọn trước.',
  toastUndoBrandCode: 'Đã hoàn tác đồng bộ phong cách (Ctrl+Z).',
  toastRedoBrandCode: 'Đã áp dụng lại phong cách (Ctrl+Y).',

  confirmSyncTitleLocal: 'Lưu vào mã nguồn trên máy?',
  confirmSyncTitleLive: 'Xuất bản thay đổi?',
  confirmSyncTitlePr: 'Tạo Pull Request?',
  confirmSyncNoteLocal: 'Các chỉnh sửa sẽ được ghi trực tiếp vào tệp dự án trên máy.',
  confirmSyncNoteLive: 'Thay đổi sẽ được gửi lên GitHub và tự động cập nhật sau khoảng 30 giây.',
  confirmSyncNoteLiveCloud: 'Thay đổi trên {site} sẽ được cập nhật trực tiếp lên mọi thiết bị. Bạn có thể hoàn tác bất cứ lúc nào bằng Ctrl+Z.',
  confirmSyncNotePr: 'Tạo nhánh mới và Pull Request để kiểm tra trước khi xuất bản.',
  confirmBadgeLiveCloud: 'Trực tiếp · {site}',
  confirmBrandKitSummary: 'Đồng bộ {n} màu sắc toàn dự án',
  confirmCancel: 'Hủy',
  confirmActionLocal: 'Lưu ngay',
  confirmActionLive: 'Xuất bản',
  confirmActionPr: 'Tạo PR',
  confirmFooterHint: 'Hoàn tác bất cứ lúc nào bằng Ctrl+Z.',

  envPreviewLabel: 'Xem thử',
  envLocalCodeLabel: 'Máy này',
  envLocalDescOnline: 'Lưu thẳng vào tệp dự án trên máy.',
  envLocalDescOffline: 'Chưa kết nối máy. Nhấn để thử lại.',
  envOfflineLabel: 'Chưa bật',
  envPublishLiveLabel: 'Xuất bản',
  envInstantBadge: 'Đã kết nối',
  envLiveCloudDesc: 'Cập nhật trực tiếp lên trang web của bạn.',
  envGitHubDesc: 'Lưu thẳng vào kho GitHub.',
  envVerifyDesc: 'Thiết lập một lần để xuất bản trực tiếp.',
  envEditLabel: 'Cài đặt',
  envConnectLabel: 'Thiết lập',
  envLiveInstantPill: 'Trực tiếp',

  liveTabScript: 'Mọi trang web',
  liveTabGithub: 'GitHub',
  liveCloudNoticeTitle: 'Thiết lập một lần cho {site}',
  liveCloudNoticeBody: 'Hoàn thành các bước ngắn để xác nhận bạn là chủ trang web. Sau đó, mọi thay đổi sẽ được xuất bản trực tiếp.',
  liveCloudGenerating: 'Đang chuẩn bị mã kết nối...',
  liveCloudGenerateBtn: 'Thử chuẩn bị lại cho {site}',
  liveWizardStepOf: 'Bước {step} / {total}',
  liveWizardStep1Title: 'Trang web này được tạo ở đâu?',
  liveWizardStep2Title: 'Thêm mã vào trang web',
  liveWizardStep3Title: 'Xác nhận kết nối',
  liveWizardStep3Body: 'LensP sẽ kiểm tra {site} một lần. Khi hoàn tất, bạn có thể xuất bản trực tiếp lên mọi thiết bị.',
  liveWizardContinue: 'Tôi đã cập nhật trang web · Tiếp tục',
  liveWizardBack: 'Quay lại',
  liveWizardChecking: 'Đang kiểm tra {site}...',
  liveWizardSwitchGithub: 'Hoặc kết nối bằng kho GitHub',
  liveWizardSwitchAnySite: 'Quay lại thiết lập 3 bước cho mọi trang web',
  liveWizardConnectedTitle: 'Đã kết nối với {site}',
  liveWizardConnectedBody: 'Mọi chỉnh sửa khi nhấn Xuất bản sẽ được cập nhật trực tiếp trên mọi thiết bị.',
  liveWizardViewCode: 'Xem lại mã kết nối',
  liveStep1ChooseHost: 'Chọn nơi bạn đang tạo hoặc quản lý trang web này:',
  liveHostAi: 'Công cụ AI',
  liveHostAiSub: 'Antigravity, Lovable, Cursor, v0',
  liveHostBuilder: 'Trình tạo web',
  liveHostBuilderSub: 'Webflow, Framer, Wix',
  liveHostCms: 'Cửa hàng hoặc Blog',
  liveHostCmsSub: 'WordPress, Shopify',
  liveHostHtml: 'Mã nguồn riêng',
  liveHostHtmlSub: 'HTML, React, tệp tĩnh',
  liveHostSuggestedBadge: 'Gợi ý',
  liveHostDetectedHint: 'Nhận diện: {platform}',
  liveHostUnsureBtn: 'Không rõ? Gửi cho người làm web',
  liveGuideHandoff: 'Không cần biết web được tạo ở đâu. Sao chép tin nhắn dưới đây rồi gửi qua Zalo, Slack hoặc Email cho người quản lý trang web của bạn.',
  liveHandoffCopyBtn: 'Sao chép tin nhắn gửi người làm web',
  liveHandoffCopiedBtn: 'Đã sao chép. Gửi cho người quản lý web của bạn.',
  liveHandoffTemplate: 'Nhờ bạn thêm giúp 1 dòng mã này vào thẻ <head> của trang {site} rồi cập nhật lại để mình có thể tự chỉnh sửa giao diện trực tiếp nhé:\n{tag}',
  liveGuideAi: 'Mở ứng dụng bạn dùng để tạo trang web này (như Antigravity, Lovable hoặc Cursor, không phải ô chat bên dưới của LensP). Dán câu lệnh này rồi chờ trang web cập nhật xong.',
  liveAiPromptCopyBtn: 'Sao chép câu lệnh gửi ứng dụng tạo web',
  liveAiPromptCopiedBtn: 'Đã sao chép. Dán vào ứng dụng tạo web của bạn.',
  liveAiPromptTemplate: 'Hãy thêm 1 dòng mã này vào thẻ <head> của trang web rồi xuất bản lại giúp tôi, giữ nguyên toàn bộ giao diện hiện tại:\n{tag}',
  liveGuideBuilder: 'Trong bảng quản trị, mở Site Settings → Custom Code → Head Code, dán dòng mã dưới đây rồi nhấn Publish.',
  liveGuideCms: 'WordPress: mở WPCode → mục Header. Shopify: mở Themes → Edit code → theme.liquid, dán ngay trên </head> rồi lưu lại.',
  liveGuideHtml: 'Mở tệp index.html của trang web, dán dòng mã dưới đây ngay trước </head> rồi tải bản mới lên.',
  liveStep2Hint: 'Khi trang web đã cập nhật xong, chuyển sang Bước 3 để hoàn tất.',
  liveCloudStep1: 'Mã kết nối của {site}:',
  liveCloudVerifiedBadge: 'Đã kết nối',
  liveCloudCopyBtn: 'Sao chép',
  liveCloudCopiedBtn: 'Đã chép',
  liveCloudStep2Btn: 'Kiểm tra và hoàn tất',
  liveCloudStayPreview: 'Để sau',
  liveCloudDisconnect: 'Ngắt kết nối',
  liveCloudErrGenerate: 'Không thể tạo mã kết nối lúc này.',
  liveCloudErrConnect: 'Không kết nối được máy chủ. Vui lòng thử lại.',
  liveCloudErrNotFound: 'Chưa thấy mã trên {site}. Hãy chắc chắn ứng dụng tạo web ở Bước 2 đã cập nhật xong (không dán vào ô chat của LensP), rồi kiểm tra lại.',
  liveCloudToastVerified: 'Đã kết nối {site}. Bạn đã sẵn sàng xuất bản trực tiếp.',
  liveCloudToastDisconnected: 'Đã ngắt kết nối {site}.',

  hostStepPickTitle: 'Trang web đang lưu trữ ở đâu?',
  hostStepPickBody: 'Chọn nền tảng đang chạy trang web này để cấp quyền lưu vĩnh viễn.',
  hostDetectedBadge: 'Đã nhận diện {platform}',
  hostChangeBtn: 'Đổi',
  hostShowMore: 'Xem thêm nền tảng',
  hostShowLess: 'Thu gọn',
  hostViewCodeToggle: 'Xem mã',
  hostHideCodeToggle: 'Ẩn mã',
  hostStep1GrantTitle: 'Cấp quyền trên {platform}',
  hostCopyAndOpenBtn: 'Sao chép mã và mở {platform}',
  hostCopiedAndOpenedBtn: 'Đã chép. Dán vào {platform} rồi lưu lại.',
  hostCopyPromptAndOpenBtn: 'Sao chép yêu cầu và mở {platform}',
  hostCopyCodeOnlyBtn: 'Sao chép mã kết nối',
  hostAutoVerifyHint: 'Sau khi lưu và xuất bản, quay lại tab này để LensP tự động xác nhận.',
  hostVerifyNowBtn: 'Kiểm tra ngay',
  hostAltUseGithub: 'Nối qua GitHub',
  hostAltUseCode: 'Không dùng GitHub? Kết nối bằng mã',
  hostAltCopyAi: 'Nhờ AI gắn hộ',
  hostAltCopiedAi: 'Đã chép yêu cầu gửi AI',
  hostErrNotFound: 'Chưa thấy kết nối trên {site}. Hãy chắc chắn bạn đã lưu và xuất bản trên {platform}, rồi thử lại.',
  hostSubGithub: 'Lưu mã nguồn · 1 chạm',
  hostSubCloudflare: 'Pages & Workers',
  hostSubVercel: 'Vercel & Netlify',
  hostSubWordpress: 'Blog & doanh nghiệp',
  hostSubShopify: 'Cửa hàng trực tuyến',
  hostSubFramer: 'Trình tạo web',
  hostSubWebflow: 'Trình tạo web',
  hostSubWix: 'Trình tạo web',
  hostSubLovable: 'Lưu trữ trên Lovable',
  hostSubCustom: 'cPanel, FTP, tệp HTML',
  hostGuideWordpress: 'Nhấn nút bên dưới để mở WPCode trong quản trị WordPress, dán vào mục Header rồi nhấn Lưu.',
  hostGuideShopify: 'Nhấn nút bên dưới để mở Giao diện Shopify → Sửa mã → theme.liquid, dán ngay trên </head> rồi nhấn Lưu.',
  hostGuideFramer: 'Nhấn nút bên dưới để mở Framer → Site Settings → Custom Code (Head), dán vào rồi nhấn Publish.',
  hostGuideWebflow: 'Nhấn nút bên dưới để mở Webflow → Site Settings → Custom Code → Head Code, dán vào rồi nhấn Publish.',
  hostGuideWix: 'Nhấn nút bên dưới để mở Wix → Settings → Custom Code → Head, dán vào rồi nhấn Apply.',
  hostGuideCloudflare: 'Tải tệp index.html đã gắn sẵn mã (vào Downloads), dán đè vào thư mục chứa web trên máy để giữ nguyên ảnh và trang con, rồi kéo cả thư mục lên Cloudflare Pages.',
  hostGuideVercel: 'Đăng nhập GitHub để lưu trực tiếp vào mã nguồn, hoặc kết nối bằng mã kết nối.',
  hostGuideLovable: 'Nhấn nút bên dưới để sao chép yêu cầu và mở Lovable, dán vào dự án rồi chờ xuất bản xong.',
  hostGuideCustom: 'Tải tệp index.html đã gắn sẵn mã (vào Downloads), dán đè (chọn Thay thế) vào thư mục chứa web trên máy rồi tải cả thư mục lên máy chủ.',

  hostDownloadHtmlBtn: 'Tải tệp index.html đã gắn sẵn mã',
  hostDownloadedHtmlBtn: 'Đã lưu index.html vào Downloads',
  hostRedownloadBtn: 'Tải lại',
  hostMoreOptionsToggle: 'Cách khác',
  hostStep1DownloadTitle: 'Tải tệp kết nối',
  hostStep1DownloadBody: 'Tải tệp index.html đã gắn sẵn mã kết nối về máy (tự lưu trong mục Downloads).',
  hostStep2UploadTitle: 'Tải lên {platform}',
  hostStep2CloudflareBody: 'Copy index.html từ Downloads dán đè (chọn Thay thế) vào thư mục chứa web trên máy để giữ nguyên ảnh và trang con, rồi mở Cloudflare để kéo cả thư mục lên.',
  hostStep2CustomBody: 'Copy index.html từ Downloads dán đè (chọn Thay thế) vào thư mục chứa web trên máy, rồi tải cả thư mục đó lên máy chủ của bạn.',
  hostOpenCloudflareBtn: 'Mở Cloudflare Pages để tải lên',
  copilotTitle: 'Đang kết nối {site}',
  copilotCopyCode: 'Sao chép mã',
  copilotCopyPrompt: 'Sao chép yêu cầu',
  copilotAutoFill: 'Tự điền vào ô dán',
  copilotAutoFilled: 'Đã điền vào ô',
  copilotDone: 'Xong',
  copilotMinimize: 'Thu gọn',
  copilotExpand: 'Mở hướng dẫn',
  copilotDragHint: 'Kéo để di chuyển',
  copilotReturnHint: 'Lưu xong, chuyển lại tab {site} để tự động xác nhận.',
  copilotStepsCloudflare: 'Nhấn vào dự án {project} ở danh sách bên trái → chọn Create deployment.||Mở mục Downloads, copy tệp index.html vừa tải rồi dán đè (chọn Thay thế) vào thư mục chứa web trên máy để giữ nguyên toàn bộ ảnh và trang con.||Kéo cả thư mục web đó thả vào ô tải lên trên màn hình này rồi nhấn Save and Deploy.',
  copilotStepsWordpress: 'Nhấn Install Now rồi Activate ở plugin WPCode.||Ở menu bên trái, mở Code Snippets → Header & Footer.||Dán vào ô Header (hoặc nhấn Tự điền) rồi nhấn Save Changes.',
  copilotStepsShopify: 'Ở giao diện đang dùng, nhấn dấu ⋯ → Edit code.||Ở danh sách tệp bên trái, chọn theme.liquid.||Tìm dòng </head>, dán mã ngay phía trên rồi nhấn Save.',
  copilotStepsFramer: 'Mở dự án của bạn rồi nhấn biểu tượng Cài đặt (⚙) ở góc trên.||Kéo xuống mục Custom Code → ô Start of <head> tag.||Dán mã (Ctrl+V), nhấn Save rồi nhấn Publish.',
  copilotStepsWebflow: 'Nhấn dấu ⋯ ở dự án của bạn → chọn Settings.||Mở thẻ Custom Code → kéo tới ô Head code.||Dán mã (Ctrl+V), nhấn Save rồi nhấn Publish.',
  copilotStepsWix: 'Chọn trang web của bạn → Settings → Custom Code.||Ở mục Head, nhấn + Add Custom Code.||Dán mã (Ctrl+V), chọn All pages rồi nhấn Apply.',
  copilotStepsLovable: 'Mở đúng dự án trang web của bạn.||Dán yêu cầu đã sao chép (Ctrl+V) vào khung chat rồi gửi.||Chờ Lovable cập nhật xong rồi quay lại tab trang web.',
  copilotStepsVercel: 'Mở dự án của bạn trên bảng điều khiển.||Nếu dự án nối GitHub, hãy dùng nút Kết nối GitHub ngay trên LensP.||Hoặc chèn tệp index.html đã gắn mã rồi xuất bản bản mới.',

  ghNoticeTitle: 'Kết nối kho GitHub cho {site}',
  ghNoticeBody: 'Chỉ thực hiện một lần. Đăng nhập và chọn đúng kho mã nguồn của trang web này.',
  ghContinueBtn: 'Tiếp tục với GitHub',
  ghContinueHint: 'Đăng nhập một lần · Chọn kho mã nguồn · Tự động cập nhật',
  ghShowManualToken: 'Nhập mã truy cập thủ công',
  ghHideManualToken: 'Ẩn nhập thủ công',
  ghSignedIn: 'Đã đăng nhập GitHub',
  ghSwitchAccount: 'Đổi tài khoản',
  ghLoadReposBtn: 'Tải',
  ghLoadingRepos: 'Đang tải danh sách kho...',
  ghPickRepoLabel: 'Chọn kho mã nguồn của trang web này:',
  ghReadOnly: 'Chỉ đọc',
  ghVerifying: 'Đang kiểm tra...',
  ghSelectRepo: 'Chọn',
  ghNotYourSite: 'Ở lại chế độ Xem thử',
  ghAdvancedShow: 'Tùy chọn nâng cao',
  ghAdvancedHide: 'Ẩn nâng cao',
  ghDeployHookLabel: 'Liên kết Deploy Hook (tùy chọn)',
  ghActiveBadge: 'Đang bật',
  ghSafePrMode: 'Tạo Pull Request thay vì cập nhật trực tiếp',
  ghDisconnect: 'Ngắt kết nối',
  ghErrReadOnly: 'Tài khoản không có quyền ghi vào {repo}.',
  ghErrMismatch: 'Kho {repo} không khớp với {site}. LensP giữ nguyên chế độ Xem thử.',
  ghErrHookHttps: 'Liên kết Deploy Hook cần bắt đầu bằng https://',
  ghToastVerified: 'Đã kết nối {site} với {repo}.',
  ghToastDisconnected: 'Đã ngắt kết nối {site}.',
  ghToastHookSaved: 'Đã lưu liên kết Deploy Hook.',
  ghToastHookRemoved: 'Đã gỡ liên kết Deploy Hook.',

  publishLiveBtn: 'Xuất bản ({n})',
  publishAllBtn: 'Xuất bản tất cả ({n})',
  publishLiveCloudTooltip: 'Xuất bản trực tiếp lên mọi thiết bị.',
  publishGithubTooltip: 'Gửi thay đổi trực tiếp lên GitHub.',
  stageLivePublishing: 'Đang xuất bản lên {site}...',
  toastLivePublished: 'Đã xuất bản {n} thay đổi (bản {v}). Nhấn Ctrl+Z để hoàn tác.',
  toastLiveBrandPublished: 'Đã xuất bản phong cách (bản {v}). Nhấn Ctrl+Z để hoàn tác.',
  toastLiveReverted: 'Đã hoàn tác trên toàn bộ thiết bị.',
  toastLiveNoChanges: 'Chưa có thay đổi nào để xuất bản.',
  toastLiveFailed: 'Chưa thể xuất bản lúc này. Vui lòng thử lại.',
  deployWarnTitle: 'Đã lưu trên GitHub',
  deployWarnBody: 'Mã đã lưu vào {repo}, nhưng {site} chưa bật tự động cập nhật. Chuyển sang kết nối trực tiếp để xuất bản ngay.',
};

const EN: TranslationDict = {
  openBrandKit: 'Brand Style',
  brandKitTooltip: 'Brand Style. Scan site colors and update everything together.',
  pickUiOn: 'Stop Selecting',
  pickUiOff: 'Select Element',
  pickUiTooltipOn: 'Selection active. Click any element or drag to select multiple.',
  pickUiTooltipOff: 'Select any element on the page to edit.',
  siteDisabledTooltip: 'Editing is paused on this site.',
  languageLabel: 'Language',
  minimizeTooltip: 'Minimize LensP (Alt+L)',
  closeTooltip: 'Close LensP',
  reopenTooltip: 'Open LensP (Alt+L)',

  onboardingTitleIdlePrefix: 'Click ',
  onboardingTitleIdleAction: 'Select Element',
  onboardingTitleIdleSuffix: ' above to begin.',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: 'Selection is on',
  onboardingTitleActiveSuffix: '. Click any element on the page.',
  onboardingStep1Title: '1. Select.',
  onboardingStep1Body: 'Click any element, or drag to select multiple blocks at once.',
  onboardingStep2Title: '2. Resize.',
  onboardingStep2BodyBefore: 'Drag the blue edges to adjust size. Hold',
  onboardingStep2BodyAfter: 'for exact pixels.',
  onboardingStep3Title: '3. Instant Undo.',
  onboardingStep3BodyMid: 'reverts saved changes and visual edits.',
  onboardingStep3BodyEnd: 'redoes.',
  onboardingStep4Title: '4. AI and Voice.',
  onboardingStep4Body: 'Choose an AI below, drop elements into the composer, or speak with the mic.',
  onboardingStep5Title: '5. Save and Publish.',
  onboardingStep5Body: 'Publish directly to your live website, or save to local source code. Batch multiple edits to publish all at once.',
  onboardingStep6Title: '6. Brand Style.',
  onboardingStep6Body: 'Click the palette icon above to sync colors across your entire project.',
  onboardingTryPlayground: 'Try Interactive Playground ↗',
  onboardingGuideHeader: 'Quick guide',
  onboardingCollapseBtn: 'Hide',
  onboardingExpandBtn: 'Show',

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
  elListItem: 'Item',
  elList: 'List',

  previewDesc: 'Try edits privately in your browser. Reload to reset.',
  disableOnSite: 'Pause on this site',
  enableOnSite: 'Resume on this site',
  systemPageLocked: 'Protected system pages cannot be edited.',
  selectAiProvider: 'Choose AI Assistant',
  addCustomApi: 'Add Custom Connection',
  backLabel: 'Back',
  saveLabel: 'Save',
  createLabel: 'Create',
  useLabel: 'Use',
  lockedLabel: 'Locked',
  readyLabel: 'Ready',
  weeklyLabel: 'Weekly',
  deleteKeyLabel: 'Remove key',
  quickWebLabel: 'Use Web Account',
  savedLocallyHint: 'Stored privately on this device.',
  manageApiKeys: 'Manage API Keys',
  openKeyPage: 'Get Key',
  noProjectsHint: 'No projects yet. LensP creates one when you start editing.',
  fixedChatLinkOptional: 'Pinned chat link (optional)',

  chatEmptyPrompt: 'Describe what you want to change below to start with {provider}.',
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
  chatWaitingUi: '{provider} is updating the design...',
  chatWaitingReply: '{provider} is thinking...',
  chatStop: 'Stop',
  chatSyncReply: 'Get reply',
  chatOpenTab: 'Open {provider}',
  chatClose: 'Close',

  animNone: 'None',
  animFadeUp: 'Fade Up',
  animBlurIn: 'Blur In',
  animZoomIn: 'Zoom In',
  animFloat: 'Float',
  animPulseGlow: 'Pulse Glow',
  glassBlurLabel: 'Glass blur',
  shadowLight: 'Subtle',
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
  siteDisabledHintBefore: 'Open ',
  siteDisabledHintAction: 'Paused ▾',
  siteDisabledHintAfter: ' below to resume editing.',

  backToList: 'Back',
  backToListTooltip: 'Clear selection',
  selectedMultiple: '{n} elements selected',
  layersToggle: 'Show or hide layers',
  attachComponent: 'Add to prompt',

  saveCode: 'Sync Code ({n})',
  saving: 'Saving...',
  saveCodeTooltip: 'Save directly to your source files. Press Ctrl+Z to undo.',
  rescanTokens: 'Refresh page palette',
  tabAutoLayout: 'Layout',
  tabEffects: 'Effects',
  tabMotion: 'Motion',
  tabOpenHint: 'Open {tab}',
  tabAppliedHint: '{tab} active. Click to adjust.',
  chooseEffect: 'Effects',
  chooseMotion: 'Motion',
  hoverToPreview: 'Hover to preview',
  effectNone: 'None',
  effectGlass: 'Glass',
  effectShadow: 'Shadow',
  effectGlow: 'Glow',
  effectLift: 'Lift',
  effectShimmer: 'Shimmer',
  effectScale: 'Scale',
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
  motionEasing: 'Curve',

  queuePending: 'Pending ({n})',
  queuePendingTooltip: 'Unsaved visual edits',
  queueSaveAll: 'Sync All ({n})',
  queueSaveAllTooltip: 'Save all changes at once. Press Ctrl+Z to undo.',
  queueChangesCount: '{n} changes',
  queueUndo: 'Undo',
  queueUndoItemTooltip: 'Revert this element',
  queueUndoPropTooltip: 'Revert this property',
  queueClickCardTooltip: 'Click to edit this element',
  queueClickPropTooltip: 'Click to adjust this setting',
  queueRationalePlaceholder: 'Add a note...',
  queueCopyJsonTooltip: 'Copy JSON',
  queueViewJsonTooltip: 'View JSON',

  propColor: 'Text Color',
  propBg: 'Fill',
  propRadius: 'Corners',
  propShadow: 'Shadow & Glow',
  propFontSize: 'Size',
  propOpacity: 'Opacity',
  propGlass: 'Glass',
  propBorder: 'Border',
  propTransition: 'Transition',
  propHover: 'Hover',

  brandKitTitle: 'Brand Style',
  brandKitBack: 'Back',
  brandKitSynced: 'Synced',
  brandKitUnsaved: 'Unsaved',
  brandKitReset: 'Reset',
  brandKitResetTooltip: 'Restore original site colors',
  brandKitScan: 'Scan Site',
  brandKitUpload: 'Import',
  brandKitUploadTooltip: 'Supports .css, .json, and .md files',
  brandKitEmptyTitle: 'No Brand Style yet',
  brandKitEmptyBody: 'Scan this site to extract colors automatically, or import a file.',
  brandKitColors: 'Colors',
  brandKitPagesCount: '({n} pages)',
  brandKitAddColor: 'Add color',
  brandKitRadii: 'Corners',
  brandKitFontSizes: 'Type Scale',
  brandKitSaveSync: 'Save & Sync',
  brandKitSaveProject: 'Save to Project',
  brandKitExport: 'Export',
  brandKitExportTooltip: 'Download as .css',
  brandKitSiteDisabledNotice: 'Editing is paused on this site.',
  brandKitImportedFeedback: 'Imported {n} colors from {file}.',
  brandKitImportError: 'Unable to read this file.',
  brandKitColorNew: 'Color {n}',

  promptPlaceholder: 'Describe a change, or drop elements here...',
  promptChooseAi: 'Choose AI',
  promptChooseAiFirst: 'Choose an AI assistant first',
  promptSendAria: 'Send request',
  promptVoiceStart: 'Speak prompt',
  promptVoiceStop: 'Stop listening',
  promptVoiceMicDenied: 'Allow Microphone access in Chrome to use voice.',
  promptVoiceUnsupported: 'Voice input is not supported in this browser.',
  promptResetAllTooltip: 'Reset unsaved edits',
  promptCopyTooltip: 'Copy prompt',
  promptDisabledBanner: 'Editing is paused on this site.',
  promptDisableOnSite: 'Pause on this site',
  promptEnableOnSite: 'Resume on this site',
  promptDisabledBadge: 'Paused',
  promptEnvAria: 'Choose save mode',
  promptProjectAria: 'Choose project',
  promptNoProjects: 'No projects yet.',

  toastLanguageChanged: 'Language set to {lang}.',
  toastBrandReset: 'Original site colors restored.',
  toastUndoSelection: 'Previous selection restored.',
  toastUndoBrandCode: 'Brand Style sync reverted (Ctrl+Z).',
  toastRedoBrandCode: 'Brand Style sync reapplied (Ctrl+Y).',

  confirmSyncTitleLocal: 'Save to local files?',
  confirmSyncTitleLive: 'Publish to your live site?',
  confirmSyncTitlePr: 'Create a Pull Request?',
  confirmSyncNoteLocal: 'Your edits will be saved directly to your project files.',
  confirmSyncNoteLive: 'Changes commit to GitHub and update your live site in about 30 seconds.',
  confirmSyncNoteLiveCloud: 'Updates on {site} publish live across every device. Press Ctrl+Z anytime to undo.',
  confirmSyncNotePr: 'Creates a new branch and Pull Request for review.',
  confirmBadgeLiveCloud: 'Live · {site}',
  confirmBrandKitSummary: 'Sync {n} Brand Style colors across this site',
  confirmCancel: 'Cancel',
  confirmActionLocal: 'Save Now',
  confirmActionLive: 'Publish Now',
  confirmActionPr: 'Create PR',
  confirmFooterHint: 'Press Ctrl+Z anytime to undo.',

  envPreviewLabel: 'Preview',
  envLocalCodeLabel: 'Local',
  envLocalDescOnline: 'Save edits directly to local project files.',
  envLocalDescOffline: 'Local connection off. Click to retry.',
  envOfflineLabel: 'Offline',
  envPublishLiveLabel: 'Publish Live',
  envInstantBadge: 'Connected',
  envLiveCloudDesc: 'Update your live site directly.',
  envGitHubDesc: 'Save changes to your GitHub repository.',
  envVerifyDesc: 'One-time setup to publish to your site.',
  envEditLabel: 'Settings',
  envConnectLabel: 'Set Up',
  envLiveInstantPill: 'Live',

  liveTabScript: 'Any Website',
  liveTabGithub: 'GitHub',
  liveCloudNoticeTitle: 'One-time setup for {site}',
  liveCloudNoticeBody: 'Complete a quick setup to confirm you own this site. After that, every edit publishes live across all devices.',
  liveCloudGenerating: 'Preparing your site key...',
  liveCloudGenerateBtn: 'Try again for {site}',
  liveWizardStepOf: 'Step {step} of {total}',
  liveWizardStep1Title: 'Where was this site built?',
  liveWizardStep2Title: 'Add the key to your site',
  liveWizardStep3Title: 'Verify connection',
  liveWizardStep3Body: 'LensP will check {site} once. After that, every publish goes live across every device.',
  liveWizardContinue: 'I updated my site · Continue',
  liveWizardBack: 'Back',
  liveWizardChecking: 'Checking {site}...',
  liveWizardSwitchGithub: 'Or connect a GitHub repository',
  liveWizardSwitchAnySite: 'Use 3-step setup for any website',
  liveWizardConnectedTitle: 'Connected to {site}',
  liveWizardConnectedBody: 'Your site is ready. Every Publish Live updates all devices directly.',
  liveWizardViewCode: 'View connection code',
  liveStep1ChooseHost: 'Choose where you build or publish this website:',
  liveHostAi: 'AI Builder',
  liveHostAiSub: 'Lovable, Cursor, Antigravity, v0',
  liveHostBuilder: 'Site Builder',
  liveHostBuilderSub: 'Webflow, Framer, Wix',
  liveHostCms: 'Store or Blog',
  liveHostCmsSub: 'WordPress, Shopify',
  liveHostHtml: 'Custom Code',
  liveHostHtmlSub: 'HTML, React, static files',
  liveHostSuggestedBadge: 'Suggested',
  liveHostDetectedHint: 'Detected: {platform}',
  liveHostUnsureBtn: 'Not sure? Send to your developer',
  liveGuideHandoff: 'No need to know how this site was built. Copy the message below and send it to whoever manages your website.',
  liveHandoffCopyBtn: 'Copy message for your developer',
  liveHandoffCopiedBtn: 'Copied. Send to whoever manages your site.',
  liveHandoffTemplate: 'Could you please add this 1-line script inside the <head> of {site} and republish it so I can edit the site visually?\n{tag}',
  liveGuideAi: 'Open the app where you build and publish this site (such as Lovable, Cursor, or Antigravity, not LensP chat). Paste this prompt and wait for your site to redeploy.',
  liveAiPromptCopyBtn: 'Copy prompt for your site AI',
  liveAiPromptCopiedBtn: 'Copied. Paste into your site builder.',
  liveAiPromptTemplate: 'Please add this 1-line script inside the <head> of my website and redeploy it, keeping all existing design unchanged:\n{tag}',
  liveGuideBuilder: 'In your site dashboard, open Site Settings → Custom Code → Head Code, paste the line below, and click Publish.',
  liveGuideCms: 'WordPress: WPCode → Header. Shopify: Themes → Edit code → theme.liquid, paste right above </head> and save.',
  liveGuideHtml: 'Open your index.html file, paste the line below right above </head>, then upload your updated site.',
  liveStep2Hint: 'Once your updated site is live, continue to Step 3.',
  liveCloudStep1: 'Connection code for {site}:',
  liveCloudVerifiedBadge: 'Connected',
  liveCloudCopyBtn: 'Copy',
  liveCloudCopiedBtn: 'Copied',
  liveCloudStep2Btn: 'Verify and Finish',
  liveCloudStayPreview: 'Not now',
  liveCloudDisconnect: 'Disconnect',
  liveCloudErrGenerate: 'Could not prepare the connection code right now.',
  liveCloudErrConnect: 'Could not reach LensP Live Cloud. Please try again.',
  liveCloudErrNotFound: 'Connection code not found on {site} yet. Make sure your site finished publishing in Step 2 (in your site builder, not LensP chat), then try again.',
  liveCloudToastVerified: 'Connected to {site}. Live publishing is ready.',
  liveCloudToastDisconnected: 'Disconnected from {site}.',

  hostStepPickTitle: 'Where is this website hosted?',
  hostStepPickBody: 'Choose the platform hosting your site to enable permanent publishing.',
  hostDetectedBadge: 'Detected {platform}',
  hostChangeBtn: 'Change',
  hostShowMore: 'More platforms',
  hostShowLess: 'Show fewer',
  hostViewCodeToggle: 'View code',
  hostHideCodeToggle: 'Hide code',
  hostStep1GrantTitle: 'Connect {platform}',
  hostCopyAndOpenBtn: 'Copy code and open {platform}',
  hostCopiedAndOpenedBtn: 'Copied. Paste in {platform} and save.',
  hostCopyPromptAndOpenBtn: 'Copy prompt and open {platform}',
  hostCopyCodeOnlyBtn: 'Copy connection code',
  hostAutoVerifyHint: 'After saving, return to this tab. LensP verifies automatically.',
  hostVerifyNowBtn: 'Verify now',
  hostAltUseGithub: 'Use GitHub',
  hostAltUseCode: 'No GitHub? Connect with a code',
  hostAltCopyAi: 'Copy prompt for AI',
  hostAltCopiedAi: 'Copied prompt for AI',
  hostErrNotFound: 'Not detected on {site} yet. Make sure you saved and published on {platform}, then try again.',
  hostSubGithub: 'Source code · 1 click',
  hostSubCloudflare: 'Pages & Workers',
  hostSubVercel: 'Vercel & Netlify',
  hostSubWordpress: 'Blog & business',
  hostSubShopify: 'Online store',
  hostSubFramer: 'Site builder',
  hostSubWebflow: 'Site builder',
  hostSubWix: 'Site builder',
  hostSubLovable: 'Hosted on Lovable',
  hostSubCustom: 'cPanel, FTP, HTML',
  hostGuideWordpress: 'Click below to open WPCode in WordPress admin, paste into Header, and save.',
  hostGuideShopify: 'Click below to open Shopify Themes → Edit code → theme.liquid, paste above </head>, and save.',
  hostGuideFramer: 'Click below to open Framer → Site Settings → Custom Code (Head), paste, and click Publish.',
  hostGuideWebflow: 'Click below to open Webflow → Site Settings → Custom Code → Head Code, paste, and click Publish.',
  hostGuideWix: 'Click below to open Wix → Settings → Custom Code → Head, paste, and click Apply.',
  hostGuideCloudflare: 'Download the ready index.html (to Downloads), paste and replace the old index.html inside your website folder so images and subpages stay intact, then upload that folder in Cloudflare Pages.',
  hostGuideVercel: 'Sign in with GitHub to save directly to source code, or connect with a code.',
  hostGuideLovable: 'Click below to copy the prompt and open Lovable, paste it into your project, and wait for publish.',
  hostGuideCustom: 'Download the ready index.html (to Downloads), paste and replace the old index.html inside your website folder, then upload the folder to your host.',

  hostDownloadHtmlBtn: 'Download ready index.html',
  hostDownloadedHtmlBtn: 'Saved index.html to Downloads',
  hostRedownloadBtn: 'Download again',
  hostMoreOptionsToggle: 'Other options',
  hostStep1DownloadTitle: 'Download ready file',
  hostStep1DownloadBody: 'Download the ready index.html file with the connection code already added (saved to Downloads).',
  hostStep2UploadTitle: 'Upload to {platform}',
  hostStep2CloudflareBody: 'Copy index.html from Downloads and paste it into your website folder (choose Replace) so images and subpages stay intact, then open Cloudflare to drag the whole folder.',
  hostStep2CustomBody: 'Copy index.html from Downloads and paste it into your website folder (choose Replace), then upload the entire folder to your host.',
  hostOpenCloudflareBtn: 'Open Cloudflare Pages to upload',
  copilotTitle: 'Connecting {site}',
  copilotCopyCode: 'Copy code',
  copilotCopyPrompt: 'Copy prompt',
  copilotAutoFill: 'Auto-fill box',
  copilotAutoFilled: 'Filled',
  copilotDone: 'Done',
  copilotMinimize: 'Minimize',
  copilotExpand: 'Show guide',
  copilotDragHint: 'Drag to move',
  copilotReturnHint: 'Once saved, switch back to {site} to verify automatically.',
  copilotStepsCloudflare: 'Click your {project} project in the list → click Create deployment.||Open Downloads, copy the new index.html, and paste it into your website folder (choose Replace) so all images and subpages stay intact.||Drag that entire website folder into the upload box here and click Save and Deploy.',
  copilotStepsWordpress: 'Click Install Now, then Activate on WPCode.||In the left sidebar, open Code Snippets → Header & Footer.||Paste in the Header box (or click Auto-fill), then click Save Changes.',
  copilotStepsShopify: 'Next to your active theme, click ⋯ → Edit code.||In the left file list, open theme.liquid.||Find </head>, paste right above it, and click Save.',
  copilotStepsFramer: 'Open your project and click Settings (⚙) at the top right.||Scroll to Custom Code → Start of <head> tag.||Paste (Ctrl+V), click Save, then click Publish.',
  copilotStepsWebflow: 'Click ⋯ on your project → open Settings.||Select the Custom Code tab → Head code box.||Paste (Ctrl+V), click Save, then click Publish.',
  copilotStepsWix: 'Open your site → Settings → Custom Code.||Under Head, click + Add Custom Code.||Paste (Ctrl+V), choose All pages, and click Apply.',
  copilotStepsLovable: 'Open your website project.||Paste the copied prompt (Ctrl+V) in chat and send.||Wait for publish to finish, then return to your site tab.',
  copilotStepsVercel: 'Open your website project in the dashboard.||If linked to GitHub, use Continue with GitHub inside LensP for 1-click setup.||Or deploy your updated index.html file.',

  ghNoticeTitle: 'Connect GitHub for {site}',
  ghNoticeBody: 'Asked once. Sign in and choose the repository that builds this website.',
  ghContinueBtn: 'Continue with GitHub',
  ghContinueHint: 'Sign in once · Choose repository · Automatic updates',
  ghShowManualToken: 'Enter token manually',
  ghHideManualToken: 'Hide manual token',
  ghSignedIn: 'Signed in to GitHub',
  ghSwitchAccount: 'Switch account',
  ghLoadReposBtn: 'Load',
  ghLoadingRepos: 'Loading repositories...',
  ghPickRepoLabel: 'Choose the repository for this website:',
  ghReadOnly: 'Read-only',
  ghVerifying: 'Checking...',
  ghSelectRepo: 'Select',
  ghNotYourSite: 'Stay in Preview',
  ghAdvancedShow: 'Advanced',
  ghAdvancedHide: 'Hide advanced',
  ghDeployHookLabel: 'Deploy Hook URL (optional)',
  ghActiveBadge: 'Active',
  ghSafePrMode: 'Open a Pull Request instead of publishing directly',
  ghDisconnect: 'Disconnect',
  ghErrReadOnly: 'No write permission on {repo}.',
  ghErrMismatch: '{repo} does not match {site}. Staying in Preview.',
  ghErrHookHttps: 'Deploy Hook URL must begin with https://',
  ghToastVerified: 'Connected {site} to {repo}.',
  ghToastDisconnected: 'Disconnected {site}.',
  ghToastHookSaved: 'Deploy Hook saved.',
  ghToastHookRemoved: 'Deploy Hook removed.',

  publishLiveBtn: 'Publish ({n})',
  publishAllBtn: 'Publish All ({n})',
  publishLiveCloudTooltip: 'Publish updates directly to your live site across all devices.',
  publishGithubTooltip: 'Commit changes directly to GitHub.',
  stageLivePublishing: 'Publishing to {site}...',
  toastLivePublished: 'Published {n} changes live (v{v}). Press Ctrl+Z to undo.',
  toastLiveBrandPublished: 'Brand Style published live (v{v}). Press Ctrl+Z to undo.',
  toastLiveReverted: 'Live site reverted across all devices.',
  toastLiveNoChanges: 'No changes to publish.',
  toastLiveFailed: 'Unable to publish right now. Please try again.',
  deployWarnTitle: 'Saved to GitHub',
  deployWarnBody: 'Changes saved to {repo}, but {site} did not auto-deploy. Switch to direct site connection to publish updates.',
};

const JA: TranslationDict = {
  openBrandKit: 'ブランドスタイル',
  brandKitTooltip: 'ブランドスタイル。サイト全体の色を抽出し、一括で同期します。',
  pickUiOn: '選択を終了',
  pickUiOff: '要素を選択',
  pickUiTooltipOn: '選択中。クリックで選択、ドラッグで複数選択。',
  pickUiTooltipOff: 'ページ上の要素を選んで編集します。',
  siteDisabledTooltip: 'このサイトでは編集が一時停止中です。',
  languageLabel: '言語',
  minimizeTooltip: 'LensPを最小化 (Alt+L)',
  closeTooltip: 'LensPを閉じる',
  reopenTooltip: 'LensPを開く (Alt+L)',

  onboardingTitleIdlePrefix: '上の ',
  onboardingTitleIdleAction: '要素を選択',
  onboardingTitleIdleSuffix: ' を押して始めましょう。',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: '選択モード中',
  onboardingTitleActiveSuffix: '。ページ上の要素をクリックしてください。',
  onboardingStep1Title: '1. 選ぶ。',
  onboardingStep1Body: '要素をクリック、またはドラッグして複数をまとめて選択します。',
  onboardingStep2Title: '2. サイズ調整。',
  onboardingStep2BodyBefore: '青い枠をドラッグして調整します。',
  onboardingStep2BodyAfter: 'を押すと自由に調整できます。',
  onboardingStep3Title: '3. すぐ元に戻す。',
  onboardingStep3BodyMid: 'で保存済みの変更も見た目も戻せます。',
  onboardingStep3BodyEnd: 'でやり直します。',
  onboardingStep4Title: '4. AIと音声。',
  onboardingStep4Body: '下部でAIを選び、要素をドロップするかマイクで指示できます。',
  onboardingStep5Title: '5. 保存と公開。',
  onboardingStep5Body: '本番サイトへ直接公開、またはローカルコードへ保存できます。まとめて一度に公開できます。',
  onboardingStep6Title: '6. ブランドスタイル。',
  onboardingStep6Body: '上のパレットからサイト全体の配色を一括同期します。',
  onboardingTryPlayground: 'サンプルページで試す ↗',
  onboardingGuideHeader: 'クイックガイド',
  onboardingCollapseBtn: '折りたたむ',
  onboardingExpandBtn: '開く',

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
  elListItem: '項目',
  elList: 'リスト',

  previewDesc: 'ブラウザ内だけで試せます。再読み込みで元に戻ります。',
  disableOnSite: 'このサイトで一時停止',
  enableOnSite: 'このサイトで再開',
  systemPageLocked: '保護されたシステムページは編集できません。',
  selectAiProvider: 'AIアシスタントを選択',
  addCustomApi: 'カスタム接続を追加',
  backLabel: '戻る',
  saveLabel: '保存',
  createLabel: '作成',
  useLabel: '使用',
  lockedLabel: 'ロック中',
  readyLabel: '準備完了',
  weeklyLabel: '週間',
  deleteKeyLabel: 'キーを削除',
  quickWebLabel: 'Webアカウントを使う',
  savedLocallyHint: 'このブラウザにのみ安全に保存されます。',
  manageApiKeys: 'APIキーを管理',
  openKeyPage: 'キーを取得',
  noProjectsHint: 'プロジェクトはまだありません。編集を始めると自動作成されます。',
  fixedChatLinkOptional: '固定チャットURL（任意）',

  chatEmptyPrompt: '下に変更内容を入力して {provider} と始めましょう。',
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
  chatWaitingUi: '{provider} がデザインを調整中...',
  chatWaitingReply: '{provider} が考えています...',
  chatStop: '停止',
  chatSyncReply: '結果を取得',
  chatOpenTab: '{provider} を開く',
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
  hoverPreviewHint: 'ページ上の要素にカーソルを合わせて確認します。',
  easeSmooth: 'スムーズ',
  easeSpring: 'スプリング',
  replayLabel: '再生',
  closeLabel: '閉じる',
  transparentLabel: '透明',
  siteDisabledTitle: 'このサイトでは編集が一時停止中です',
  siteDisabledHintBefore: '下部の ',
  siteDisabledHintAction: '一時停止 ▾',
  siteDisabledHintAfter: ' から再開できます。',

  backToList: '戻る',
  backToListTooltip: '選択を解除',
  selectedMultiple: '{n}個の要素を選択中',
  layersToggle: 'レイヤー表示',
  attachComponent: 'プロンプトに追加',

  saveCode: 'コード同期 ({n})',
  saving: '保存中...',
  saveCodeTooltip: 'ソースコードへ直接保存します。Ctrl+Zで戻せます。',
  rescanTokens: '配色を再スキャン',
  tabAutoLayout: 'レイアウト',
  tabEffects: 'エフェクト',
  tabMotion: 'モーション',
  tabOpenHint: '{tab}を開く',
  tabAppliedHint: '{tab}が適用中。クリックで調整。',
  chooseEffect: 'エフェクト',
  chooseMotion: 'モーション',
  hoverToPreview: 'ホバーでプレビュー',
  effectNone: 'なし',
  effectGlass: 'ガラス',
  effectShadow: 'シャドウ',
  effectGlow: '発光',
  effectLift: '浮上',
  effectShimmer: '光沢',
  effectScale: '拡大',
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
  queuePendingTooltip: '未保存の変更',
  queueSaveAll: 'すべて同期 ({n})',
  queueSaveAllTooltip: 'すべての変更を一度に保存します。Ctrl+Z対応。',
  queueChangesCount: '{n}件の変更',
  queueUndo: '戻す',
  queueUndoItemTooltip: 'この要素を戻す',
  queueUndoPropTooltip: 'この項目を戻す',
  queueClickCardTooltip: 'クリックして編集',
  queueClickPropTooltip: 'クリックして調整',
  queueRationalePlaceholder: 'メモを追加...',
  queueCopyJsonTooltip: 'JSONをコピー',
  queueViewJsonTooltip: 'JSONを表示',

  propColor: '文字色',
  propBg: '塗り',
  propRadius: '角丸',
  propShadow: '影と発光',
  propFontSize: 'サイズ',
  propOpacity: '不透明度',
  propGlass: 'ガラス',
  propBorder: '枠線',
  propTransition: 'トランジション',
  propHover: 'ホバー',

  brandKitTitle: 'ブランドスタイル',
  brandKitBack: '戻る',
  brandKitSynced: '同期済み',
  brandKitUnsaved: '未保存',
  brandKitReset: 'リセット',
  brandKitResetTooltip: '元の配色に戻す',
  brandKitScan: 'スキャン',
  brandKitUpload: '読み込む',
  brandKitUploadTooltip: '.css、.json、.md に対応',
  brandKitEmptyTitle: 'ブランドスタイルはまだありません',
  brandKitEmptyBody: 'サイトをスキャンして色を抽出するか、ファイルを読み込んでください。',
  brandKitColors: 'カラー',
  brandKitPagesCount: '({n}ページ)',
  brandKitAddColor: '色を追加',
  brandKitRadii: '角丸',
  brandKitFontSizes: '文字サイズ',
  brandKitSaveSync: '保存して同期',
  brandKitSaveProject: 'プロジェクトに保存',
  brandKitExport: '書き出す',
  brandKitExportTooltip: '.css形式で保存',
  brandKitSiteDisabledNotice: 'このサイトでは編集が一時停止中です。',
  brandKitImportedFeedback: '{file} から {n} 色を読み込みました。',
  brandKitImportError: 'このファイルを読み込めませんでした。',
  brandKitColorNew: 'カラー {n}',

  promptPlaceholder: '変更したい内容を入力、または要素をドロップ...',
  promptChooseAi: 'AIを選択',
  promptChooseAiFirst: '先にAIアシスタントを選んでください',
  promptSendAria: '送信',
  promptVoiceStart: '音声入力',
  promptVoiceStop: '音声を停止',
  promptVoiceMicDenied: '音声入力にはChromeのマイク許可が必要です。',
  promptVoiceUnsupported: 'このブラウザは音声入力に対応していません。',
  promptResetAllTooltip: '未保存の変更をリセット',
  promptCopyTooltip: 'プロンプトをコピー',
  promptDisabledBanner: 'このサイトでは編集が一時停止中です。',
  promptDisableOnSite: 'このサイトで一時停止',
  promptEnableOnSite: 'このサイトで再開',
  promptDisabledBadge: '一時停止',
  promptEnvAria: '保存モードを選択',
  promptProjectAria: 'プロジェクトを選択',
  promptNoProjects: 'プロジェクトはありません。',

  toastLanguageChanged: '言語を {lang} に変更しました。',
  toastBrandReset: '元の配色に戻しました。',
  toastUndoSelection: '前の選択に戻しました。',
  toastUndoBrandCode: 'スタイル同期を元に戻しました (Ctrl+Z)。',
  toastRedoBrandCode: 'スタイル同期をやり直しました (Ctrl+Y)。',

  confirmSyncTitleLocal: 'ローカルファイルに保存しますか？',
  confirmSyncTitleLive: '本番サイトに公開しますか？',
  confirmSyncTitlePr: 'Pull Requestを作成しますか？',
  confirmSyncNoteLocal: '変更がプロジェクトのファイルに直接保存されます。',
  confirmSyncNoteLive: 'GitHubへ保存し、約30秒で本番サイトへ反映されます。',
  confirmSyncNoteLiveCloud: '{site} の変更は全デバイスへ直接反映されます。Ctrl+Zでいつでも元に戻せます。',
  confirmSyncNotePr: '確認用の新しいブランチとPull Requestを作成します。',
  confirmBadgeLiveCloud: '公開中 · {site}',
  confirmBrandKitSummary: 'ブランドカラー {n} 色をサイト全体に同期',
  confirmCancel: 'キャンセル',
  confirmActionLocal: '今すぐ保存',
  confirmActionLive: '今すぐ公開',
  confirmActionPr: 'PRを作成',
  confirmFooterHint: 'Ctrl+Zでいつでも元に戻せます。',

  envPreviewLabel: 'プレビュー',
  envLocalCodeLabel: 'ローカル',
  envLocalDescOnline: 'ローカルのファイルへ直接保存します。',
  envLocalDescOffline: 'ローカル未接続。クリックして再試行。',
  envOfflineLabel: 'オフライン',
  envPublishLiveLabel: '本番公開',
  envInstantBadge: '接続済み',
  envLiveCloudDesc: '本番サイトへ直接反映します。',
  envGitHubDesc: 'GitHubリポジトリへ保存します。',
  envVerifyDesc: '初回設定のみで本番公開できます。',
  envEditLabel: '設定',
  envConnectLabel: '設定する',
  envLiveInstantPill: '公開中',

  liveTabScript: 'すべてのサイト',
  liveTabGithub: 'GitHub',
  liveCloudNoticeTitle: '{site} の初回設定',
  liveCloudNoticeBody: '簡単な手順で所有権を確認します。完了後は全デバイスへ直接公開できます。',
  liveCloudGenerating: '接続コードを準備中...',
  liveCloudGenerateBtn: '{site} を再準備',
  liveWizardStepOf: 'ステップ {step} / {total}',
  liveWizardStep1Title: 'このサイトはどこで作りましたか？',
  liveWizardStep2Title: 'サイトに接続コードを追加',
  liveWizardStep3Title: '接続を確認',
  liveWizardStep3Body: '{site} を一度だけ確認します。完了後は全デバイスへ直接反映できます。',
  liveWizardContinue: 'サイトを更新しました · 次へ',
  liveWizardBack: '戻る',
  liveWizardChecking: '{site} を確認中...',
  liveWizardSwitchGithub: 'GitHubリポジトリで接続する',
  liveWizardSwitchAnySite: '全サイト対応の3ステップ設定を使う',
  liveWizardConnectedTitle: '{site} に接続済み',
  liveWizardConnectedBody: '準備完了です。公開を押すと全デバイスへ直接反映されます。',
  liveWizardViewCode: '接続コードを見る',
  liveStep1ChooseHost: 'このサイトを作成・公開しているツールを選んでください:',
  liveHostAi: 'AIビルダー',
  liveHostAiSub: 'Lovable, Cursor, Antigravity, v0',
  liveHostBuilder: 'Webビルダー',
  liveHostBuilderSub: 'Webflow, Framer, Wix',
  liveHostCms: 'ストア / ブログ',
  liveHostCmsSub: 'WordPress, Shopify',
  liveHostHtml: '独自コード',
  liveHostHtmlSub: 'HTML, React, 静的サイト',
  liveHostSuggestedBadge: 'おすすめ',
  liveHostDetectedHint: '検出: {platform}',
  liveHostUnsureBtn: 'わからない場合は担当者へ送信',
  liveGuideHandoff: 'サイトの仕組みがわからなくても大丈夫です。下のメッセージをコピーして、サイト管理者や制作担当者へ送ってください。',
  liveHandoffCopyBtn: '担当者へのメッセージをコピー',
  liveHandoffCopiedBtn: 'コピー済み。サイト担当者へ送ってください。',
  liveHandoffTemplate: '{site} のデザインを直接編集できるよう、この1行のコードを <head> 内に追加して再公開していただけますでしょうか。\n{tag}',
  liveGuideAi: 'このサイトを作成・公開したアプリ（Lovable、Cursor、Antigravityなど。LensPのチャットではありません）を開き、下の指示を貼って再公開を待ちます。',
  liveAiPromptCopyBtn: 'サイト作成AI用の指示をコピー',
  liveAiPromptCopiedBtn: 'コピー済み。サイト作成アプリに貼り付けてください。',
  liveAiPromptTemplate: '現在のデザインはそのままにして、この1行のscriptタグをサイトの<head>内に追加して再デプロイしてください:\n{tag}',
  liveGuideBuilder: '管理画面で Site Settings → Custom Code → Head Code を開き、下の1行を貼り付けて Publish を押します。',
  liveGuideCms: 'WordPress: WPCode → Header。Shopify: テーマ → コード編集 → theme.liquid の </head> 直前に貼って保存します。',
  liveGuideHtml: 'index.html を開き、</head> の直前に下の1行を貼ってサーバーへアップロードします。',
  liveStep2Hint: 'サイトの再公開が終わったら、ステップ3へ進みます。',
  liveCloudStep1: '{site} の接続コード:',
  liveCloudVerifiedBadge: '接続済み',
  liveCloudCopyBtn: 'コピー',
  liveCloudCopiedBtn: 'コピー済',
  liveCloudStep2Btn: '確認して完了',
  liveCloudStayPreview: 'あとで',
  liveCloudDisconnect: '接続解除',
  liveCloudErrGenerate: '接続コードを準備できませんでした。',
  liveCloudErrConnect: '接続できませんでした。もう一度お試しください。',
  liveCloudErrNotFound: '{site} でコードがまだ見つかりません。ステップ2のサイト作成ツールで再公開が完了したことを確認し、もう一度お試しください。',
  liveCloudToastVerified: '{site} に接続しました。直接公開が利用できます。',
  liveCloudToastDisconnected: '{site} の接続を解除しました。',

  hostStepPickTitle: 'このサイトのホスティング先は？',
  hostStepPickBody: 'サイトを運用しているプラットフォームを選んで公開権限を設定します。',
  hostDetectedBadge: '{platform} を検出',
  hostChangeBtn: '変更',
  hostShowMore: '他のプラットフォーム',
  hostShowLess: '閉じる',
  hostViewCodeToggle: 'コードを見る',
  hostHideCodeToggle: 'コードを隠す',
  hostStep1GrantTitle: '{platform} に接続',
  hostCopyAndOpenBtn: 'コピーして {platform} を開く',
  hostCopiedAndOpenedBtn: 'コピー済み。{platform} に貼り付けて保存してください。',
  hostCopyPromptAndOpenBtn: '指示をコピーして {platform} を開く',
  hostCopyCodeOnlyBtn: '接続コードをコピー',
  hostAutoVerifyHint: '保存後にこのタブへ戻ると、LensPが自動で接続を確認します。',
  hostVerifyNowBtn: '今すぐ確認',
  hostAltUseGithub: 'GitHubで接続',
  hostAltUseCode: 'GitHubを使わずコードで接続',
  hostAltCopyAi: 'AI用の指示をコピー',
  hostAltCopiedAi: 'AI用の指示をコピー済み',
  hostErrNotFound: '{site} でまだ検出されません。{platform} で保存・公開が完了したことを確認し、もう一度お試しください。',
  hostSubGithub: 'ソースへ直接保存',
  hostSubCloudflare: 'Pages・Workers',
  hostSubVercel: 'Vercel・Netlify',
  hostSubWordpress: 'ブログ・企業サイト',
  hostSubShopify: 'オンラインストア',
  hostSubFramer: 'サイトビルダー',
  hostSubWebflow: 'サイトビルダー',
  hostSubWix: 'サイトビルダー',
  hostSubLovable: 'Lovableホスティング',
  hostSubCustom: 'cPanel・FTP・HTML',
  hostGuideWordpress: '下のボタンからWordPressのWPCodeを開き、Headerに貼り付けて保存します。',
  hostGuideShopify: '下のボタンからShopifyのテーマ → コード編集 → theme.liquidを開き、</head>の直前に貼って保存します。',
  hostGuideFramer: '下のボタンからFramerを開き、Site Settings → Custom Code (Head) に貼ってPublishします。',
  hostGuideWebflow: '下のボタンからWebflowを開き、Site Settings → Custom Code → Head Codeに貼ってPublishします。',
  hostGuideWix: '下のボタンからWixを開き、Settings → Custom Code → Headに貼ってApplyを押します。',
  hostGuideCloudflare: 'コード追加済みの index.html を保存し、サイトフォルダ内の古い index.html に上書き（画像や下層ページを保持）してからフォルダごと Cloudflare Pages へアップロードします。',
  hostGuideVercel: 'GitHubでサインインして直接保存するか、接続コードで連携します。',
  hostGuideLovable: '下のボタンで指示をコピーしてLovableを開き、プロジェクトへ貼って再公開を待ちます。',
  hostGuideCustom: 'コード追加済みの index.html を保存し、サイトフォルダ内の古い index.html に上書きしてからフォルダごとアップロードします。',

  hostDownloadHtmlBtn: 'コード追加済み index.html を保存',
  hostDownloadedHtmlBtn: 'Downloads に index.html を保存しました',
  hostRedownloadBtn: '再保存',
  hostMoreOptionsToggle: 'その他の方法',
  hostStep1DownloadTitle: '接続ファイルを保存',
  hostStep1DownloadBody: '接続コードを追加済みの index.html をパソコンの Downloads フォルダへ保存します。',
  hostStep2UploadTitle: '{platform} へアップロード',
  hostStep2CloudflareBody: 'Downloads の index.html をコピーし、サイトフォルダ内に上書きして画像や他ページを保持したあと、Cloudflare を開いてフォルダごとアップロードします。',
  hostStep2CustomBody: 'Downloads の index.html をサイトフォルダ内の古いファイルに上書きし、フォルダごとサーバーへアップロードします。',
  hostOpenCloudflareBtn: 'Cloudflare Pages を開く',
  copilotTitle: '{site} を接続中',
  copilotCopyCode: 'コードをコピー',
  copilotCopyPrompt: '指示をコピー',
  copilotAutoFill: '入力欄へ自動入力',
  copilotAutoFilled: '入力済み',
  copilotDone: '完了',
  copilotMinimize: '最小化',
  copilotExpand: 'ガイドを開く',
  copilotDragHint: 'ドラッグして移動',
  copilotReturnHint: '保存後、{site} タブへ戻ると自動で認証されます。',
  copilotStepsCloudflare: '一覧から {project} をクリック → Create deployment を押します。||Downloads の新しい index.html をコピーし、サイトフォルダ内へ上書き貼り付けして画像や他ページを保持します。||そのサイトフォルダごとここへドラッグし、Save and Deploy を押します。',
  copilotStepsWordpress: 'WPCode の Install Now → Activate を押します。||左メニューの Code Snippets → Header & Footer を開きます。||Header欄に貼り付け（または自動入力）して Save Changes を押します。',
  copilotStepsShopify: '現在のテーマの ⋯ → Edit code を押します。||左の一覧から theme.liquid を開きます。||</head> の直前に貼り付けて Save を押します。',
  copilotStepsFramer: 'プロジェクトを開き、右上の設定 (⚙) を押します。||Custom Code → Start of <head> tag を開きます。||貼り付けて Save、最後に Publish を押します。',
  copilotStepsWebflow: 'プロジェクトの ⋯ → Settings を開きます。||Custom Code タブの Head code 欄を開きます。||貼り付けて Save、最後に Publish を押します。',
  copilotStepsWix: 'サイトを開き Settings → Custom Code を選択します。||Head の + Add Custom Code を押します。||貼り付けて All pages を選び Apply を押します。',
  copilotStepsLovable: '対象のプロジェクトを開きます。||コピーした指示をチャットに貼り付けて送信します。||再公開が終わったらサイトタブへ戻ります。',
  copilotStepsVercel: 'ダッシュボードで対象プロジェクトを開きます。||GitHub連携済みの場合はLensPのGitHub接続が最速です。||または更新した index.html をデプロイします。',

  ghNoticeTitle: '{site} のGitHub接続',
  ghNoticeBody: '初回のみ確認します。サインインしてこのサイトのリポジトリを選択してください。',
  ghContinueBtn: 'GitHubで続ける',
  ghContinueHint: '1回サインイン · リポジトリ選択 · 自動更新',
  ghShowManualToken: 'トークンを手動入力',
  ghHideManualToken: '手動入力を隠す',
  ghSignedIn: 'GitHubにサインイン済み',
  ghSwitchAccount: 'アカウント切替',
  ghLoadReposBtn: '読込',
  ghLoadingRepos: 'リポジトリを読み込み中...',
  ghPickRepoLabel: 'このサイトのリポジトリを選択:',
  ghReadOnly: '閲覧のみ',
  ghVerifying: '確認中...',
  ghSelectRepo: '選択',
  ghNotYourSite: 'プレビューのままにする',
  ghAdvancedShow: '詳細設定',
  ghAdvancedHide: '詳細を隠す',
  ghDeployHookLabel: 'Deploy Hook URL（任意）',
  ghActiveBadge: '有効',
  ghSafePrMode: '直接公開せずPull Requestを作成',
  ghDisconnect: '接続解除',
  ghErrReadOnly: '{repo} への書き込み権限がありません。',
  ghErrMismatch: '{repo} は {site} と一致しません。プレビューを維持します。',
  ghErrHookHttps: 'Deploy Hook URLは https:// で始まる必要があります。',
  ghToastVerified: '{site} を {repo} に接続しました。',
  ghToastDisconnected: '{site} の接続を解除しました。',
  ghToastHookSaved: 'Deploy Hookを保存しました。',
  ghToastHookRemoved: 'Deploy Hookを削除しました。',

  publishLiveBtn: '公開 ({n})',
  publishAllBtn: 'すべて公開 ({n})',
  publishLiveCloudTooltip: '全デバイスへ直接公開します。',
  publishGithubTooltip: 'GitHubへ直接保存します。',
  stageLivePublishing: '{site} へ公開中...',
  toastLivePublished: '{n}件の変更を公開しました (v{v})。Ctrl+Zで戻せます。',
  toastLiveBrandPublished: 'スタイルを公開しました (v{v})。Ctrl+Zで戻せます。',
  toastLiveReverted: 'すべてのデバイスで前の状態に戻しました。',
  toastLiveNoChanges: '公開する変更がありません。',
  toastLiveFailed: '現在公開できません。もう一度お試しください。',
  deployWarnTitle: 'GitHubに保存済み',
  deployWarnBody: '{repo} に保存しましたが、{site} の自動公開が動作していません。直接接続へ切り替えるとそのまま公開できます。',
};

const KO: TranslationDict = {
  openBrandKit: '브랜드 스타일',
  brandKitTooltip: '브랜드 스타일. 사이트 색상을 스캔해 한 번에 동기화합니다.',
  pickUiOn: '선택 종료',
  pickUiOff: '요소 선택',
  pickUiTooltipOn: '선택 켜짐. 클릭으로 선택하거나 드래그해 여러 개를 선택하세요.',
  pickUiTooltipOff: '페이지의 요소를 선택해 편집합니다.',
  siteDisabledTooltip: '이 사이트에서는 편집이 일시 중지되었습니다.',
  languageLabel: '언어',
  minimizeTooltip: 'LensP 최소화 (Alt+L)',
  closeTooltip: 'LensP 닫기',
  reopenTooltip: 'LensP 열기 (Alt+L)',

  onboardingTitleIdlePrefix: '상단의 ',
  onboardingTitleIdleAction: '요소 선택',
  onboardingTitleIdleSuffix: '을 눌러 시작하세요.',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: '선택 켜짐',
  onboardingTitleActiveSuffix: '. 페이지의 아무 요소나 클릭하세요.',
  onboardingStep1Title: '1. 선택.',
  onboardingStep1Body: '요소를 클릭하거나 드래그해 여러 영역을 한 번에 선택합니다.',
  onboardingStep2Title: '2. 크기 조절.',
  onboardingStep2BodyBefore: '파란 테두리를 드래그해 크기를 맞춥니다.',
  onboardingStep2BodyAfter: '키를 누르면 자유롭게 조절됩니다.',
  onboardingStep3Title: '3. 즉시 되돌리기.',
  onboardingStep3BodyMid: '로 저장된 내용과 화면을 함께 되돌립니다.',
  onboardingStep3BodyEnd: '로 다시 실행합니다.',
  onboardingStep4Title: '4. AI와 음성.',
  onboardingStep4Body: '아래에서 AI를 선택하고 요소를 끌어다 놓거나 마이크로 말하세요.',
  onboardingStep5Title: '5. 저장 및 배포.',
  onboardingStep5Body: '라이브 사이트에 직접 게시하거나 로컬 코드에 저장합니다. 여러 수정을 모아 한 번에 저장하세요.',
  onboardingStep6Title: '6. 브랜드 스타일.',
  onboardingStep6Body: '상단 팔레트 아이콘으로 프로젝트 전체 색상을 맞춥니다.',
  onboardingTryPlayground: '샘플 페이지에서 체험하기 ↗',
  onboardingGuideHeader: '빠른 안내',
  onboardingCollapseBtn: '접기',
  onboardingExpandBtn: '펼치기',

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
  elListItem: '항목',
  elList: '목록',

  previewDesc: '브라우저에서만 미리봅니다. 새로고침하면 원래대로 돌아갑니다.',
  disableOnSite: '이 사이트에서 일시 중지',
  enableOnSite: '이 사이트에서 다시 켜기',
  systemPageLocked: '보호된 시스템 페이지는 편집할 수 없습니다.',
  selectAiProvider: 'AI 어시스턴트 선택',
  addCustomApi: '사용자 지정 연결 추가',
  backLabel: '뒤로',
  saveLabel: '저장',
  createLabel: '만들기',
  useLabel: '사용',
  lockedLabel: '잠김',
  readyLabel: '준비됨',
  weeklyLabel: '주간',
  deleteKeyLabel: '키 삭제',
  quickWebLabel: '웹 계정 사용',
  savedLocallyHint: '이 브라우저에만 안전하게 보관됩니다.',
  manageApiKeys: 'API 키 관리',
  openKeyPage: '키 발급',
  noProjectsHint: '아직 프로젝트가 없습니다. 편집을 시작하면 자동으로 생성됩니다.',
  fixedChatLinkOptional: '고정 채팅 링크 (선택)',

  chatEmptyPrompt: '아래에 원하는 변경 사항을 입력해 {provider}와 시작하세요.',
  chatApply: '적용',
  chatHideCode: '코드 숨기기',
  chatViewCode: '코드 보기',
  chatCopied: '복사됨',
  chatCopyCode: '복사',
  chatUpdatedFile: '{file} 업데이트됨',
  chatLines: '{count}줄',
  chatPreviewOnPage: '페이지에서 보기',
  chatSaveToCode: '코드에 저장',
  chatDownloadImage: '이미지 저장',
  chatWaitingUi: '{provider}가 디자인을 다듬는 중...',
  chatWaitingReply: '{provider}가 생각 중...',
  chatStop: '중지',
  chatSyncReply: '결과 가져오기',
  chatOpenTab: '{provider} 열기',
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
  hoverPreviewHint: '페이지의 요소에 마우스를 올려 확인하세요.',
  easeSmooth: '부드럽게',
  easeSpring: '스프링',
  replayLabel: '다시 재생',
  closeLabel: '닫기',
  transparentLabel: '투명',
  siteDisabledTitle: '이 사이트에서는 편집이 일시 중지됨',
  siteDisabledHintBefore: '아래의 ',
  siteDisabledHintAction: '일시 중지 ▾',
  siteDisabledHintAfter: ' 메뉴에서 다시 켤 수 있습니다.',

  backToList: '뒤로',
  backToListTooltip: '선택 해제',
  selectedMultiple: '{n}개 요소 선택됨',
  layersToggle: '레이어 보기',
  attachComponent: '프롬프트에 추가',

  saveCode: '코드 동기화 ({n})',
  saving: '저장 중...',
  saveCodeTooltip: '소스 파일에 바로 저장합니다. Ctrl+Z로 되돌릴 수 있습니다.',
  rescanTokens: '페이지 색상 다시 스캔',
  tabAutoLayout: '레이아웃',
  tabEffects: '효과',
  tabMotion: '모션',
  tabOpenHint: '{tab} 열기',
  tabAppliedHint: '{tab} 적용 중. 클릭해 조절하세요.',
  chooseEffect: '효과',
  chooseMotion: '모션',
  hoverToPreview: '마우스를 올려 미리보기',
  effectNone: '없음',
  effectGlass: '글래스',
  effectShadow: '그림자',
  effectGlow: '글로우',
  effectLift: '리프트',
  effectShimmer: '쉬머',
  effectScale: '확대',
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
  motionEasing: '곡선',

  queuePending: '대기 중 ({n})',
  queuePendingTooltip: '저장되지 않은 변경',
  queueSaveAll: '모두 동기화 ({n})',
  queueSaveAllTooltip: '모든 변경을 한 번에 저장합니다. Ctrl+Z 지원.',
  queueChangesCount: '{n}개 변경',
  queueUndo: '되돌리기',
  queueUndoItemTooltip: '이 요소 되돌리기',
  queueUndoPropTooltip: '이 속성 되돌리기',
  queueClickCardTooltip: '클릭해 편집',
  queueClickPropTooltip: '클릭해 조절',
  queueRationalePlaceholder: '메모 추가...',
  queueCopyJsonTooltip: 'JSON 복사',
  queueViewJsonTooltip: 'JSON 보기',

  propColor: '텍스트 색상',
  propBg: '채우기',
  propRadius: '모서리',
  propShadow: '그림자 및 글로우',
  propFontSize: '크기',
  propOpacity: '불투명도',
  propGlass: '글래스',
  propBorder: '테두리',
  propTransition: '전환',
  propHover: '호버',

  brandKitTitle: '브랜드 스타일',
  brandKitBack: '뒤로',
  brandKitSynced: '동기화됨',
  brandKitUnsaved: '미저장',
  brandKitReset: '초기화',
  brandKitResetTooltip: '원래 사이트 색상으로 복원',
  brandKitScan: '사이트 스캔',
  brandKitUpload: '가져오기',
  brandKitUploadTooltip: '.css, .json, .md 지원',
  brandKitEmptyTitle: '브랜드 스타일이 아직 없습니다',
  brandKitEmptyBody: '사이트를 스캔해 색상을 추출하거나 파일을 불러오세요.',
  brandKitColors: '색상',
  brandKitPagesCount: '({n}페이지)',
  brandKitAddColor: '색상 추가',
  brandKitRadii: '모서리',
  brandKitFontSizes: '글꼴 크기',
  brandKitSaveSync: '저장 및 동기화',
  brandKitSaveProject: '프로젝트에 저장',
  brandKitExport: '내보내기',
  brandKitExportTooltip: '.css로 다운로드',
  brandKitSiteDisabledNotice: '이 사이트에서는 편집이 일시 중지되었습니다.',
  brandKitImportedFeedback: '{file}에서 {n}개 색상을 가져왔습니다.',
  brandKitImportError: '파일을 읽을 수 없습니다.',
  brandKitColorNew: '색상 {n}',

  promptPlaceholder: '변경할 내용을 입력하거나 요소를 놓으세요...',
  promptChooseAi: 'AI 선택',
  promptChooseAiFirst: '먼저 AI 어시스턴트를 선택하세요',
  promptSendAria: '보내기',
  promptVoiceStart: '음성으로 입력',
  promptVoiceStop: '음성 중지',
  promptVoiceMicDenied: '음성 입력을 위해 Chrome 마이크 권한을 허용하세요.',
  promptVoiceUnsupported: '이 브라우저는 음성 입력을 지원하지 않습니다.',
  promptResetAllTooltip: '저장하지 않은 수정 초기화',
  promptCopyTooltip: '프롬프트 복사',
  promptDisabledBanner: '이 사이트에서는 편집이 일시 중지되었습니다.',
  promptDisableOnSite: '이 사이트에서 일시 중지',
  promptEnableOnSite: '이 사이트에서 다시 켜기',
  promptDisabledBadge: '일시 중지',
  promptEnvAria: '저장 모드 선택',
  promptProjectAria: '프로젝트 선택',
  promptNoProjects: '프로젝트가 없습니다.',

  toastLanguageChanged: '언어가 {lang}(으)로 변경되었습니다.',
  toastBrandReset: '원래 사이트 색상으로 복원했습니다.',
  toastUndoSelection: '이전 선택으로 돌아갔습니다.',
  toastUndoBrandCode: '스타일 동기화를 되돌렸습니다 (Ctrl+Z).',
  toastRedoBrandCode: '스타일 동기화를 다시 적용했습니다 (Ctrl+Y).',

  confirmSyncTitleLocal: '로컬 파일에 저장할까요?',
  confirmSyncTitleLive: '라이브 사이트에 배포할까요?',
  confirmSyncTitlePr: 'Pull Request를 만들까요?',
  confirmSyncNoteLocal: '변경 사항이 프로젝트 파일에 직접 저장됩니다.',
  confirmSyncNoteLive: 'GitHub에 저장되며 약 30초 후 라이브 사이트에 반영됩니다.',
  confirmSyncNoteLiveCloud: '{site} 변경 사항이 모든 기기에 직접 반영됩니다. Ctrl+Z로 언제든 되돌릴 수 있습니다.',
  confirmSyncNotePr: '검토용 새 브랜치와 Pull Request를 만듭니다.',
  confirmBadgeLiveCloud: '라이브 · {site}',
  confirmBrandKitSummary: '브랜드 색상 {n}개 전체 동기화',
  confirmCancel: '취소',
  confirmActionLocal: '지금 저장',
  confirmActionLive: '지금 배포',
  confirmActionPr: 'PR 만들기',
  confirmFooterHint: 'Ctrl+Z로 언제든 되돌릴 수 있습니다.',

  envPreviewLabel: '미리보기',
  envLocalCodeLabel: '로컬',
  envLocalDescOnline: '로컬 프로젝트 파일에 직접 저장합니다.',
  envLocalDescOffline: '로컬 연결 꺼짐. 클릭해 다시 시도.',
  envOfflineLabel: '오프라인',
  envPublishLiveLabel: '라이브 배포',
  envInstantBadge: '연결됨',
  envLiveCloudDesc: '라이브 사이트에 직접 업데이트합니다.',
  envGitHubDesc: 'GitHub 저장소에 저장합니다.',
  envVerifyDesc: '최초 1회 설정으로 내 사이트에 배포합니다.',
  envEditLabel: '설정',
  envConnectLabel: '설정하기',
  envLiveInstantPill: '라이브',

  liveTabScript: '모든 사이트',
  liveTabGithub: 'GitHub',
  liveCloudNoticeTitle: '{site} 최초 1회 설정',
  liveCloudNoticeBody: '간단한 절차로 사이트 소유권을 확인합니다. 완료 후 모든 수정이 모든 기기에 직접 반영됩니다.',
  liveCloudGenerating: '연결 코드를 준비하는 중...',
  liveCloudGenerateBtn: '{site} 다시 준비',
  liveWizardStepOf: '{step} / {total}단계',
  liveWizardStep1Title: '이 사이트는 어디서 만들었나요?',
  liveWizardStep2Title: '사이트에 연결 코드 추가',
  liveWizardStep3Title: '연결 확인',
  liveWizardStep3Body: '{site}를 한 번만 확인합니다. 완료되면 버튼 한 번으로 모든 기기에 직접 게시할 수 있습니다.',
  liveWizardContinue: '사이트를 업데이트했습니다 · 계속',
  liveWizardBack: '뒤로',
  liveWizardChecking: '{site} 확인 중...',
  liveWizardSwitchGithub: 'GitHub 저장소로 연결하기',
  liveWizardSwitchAnySite: '모든 사이트용 3단계 설정 사용',
  liveWizardConnectedTitle: '{site}에 연결됨',
  liveWizardConnectedBody: '준비되었습니다. 게시를 누르면 모든 기기에 직접 반영됩니다.',
  liveWizardViewCode: '연결 코드 보기',
  liveStep1ChooseHost: '이 웹사이트를 만들거나 배포하는 도구를 선택하세요:',
  liveHostAi: 'AI 빌더',
  liveHostAiSub: 'Lovable, Cursor, Antigravity, v0',
  liveHostBuilder: '웹 빌더',
  liveHostBuilderSub: 'Webflow, Framer, Wix',
  liveHostCms: '스토어 / 블로그',
  liveHostCmsSub: 'WordPress, Shopify',
  liveHostHtml: '직접 코딩',
  liveHostHtmlSub: 'HTML, React, 정적 파일',
  liveHostSuggestedBadge: '추천',
  liveHostDetectedHint: '감지됨: {platform}',
  liveHostUnsureBtn: '잘 모르겠다면 개발자에게 보내기',
  liveGuideHandoff: '사이트가 어떻게 만들어졌는지 몰라도 괜찮습니다. 아래 메시지를 복사해 웹사이트 담당자에게 보내세요.',
  liveHandoffCopyBtn: '담당자에게 보낼 메시지 복사',
  liveHandoffCopiedBtn: '복사됨. 웹사이트 담당자에게 보내세요.',
  liveHandoffTemplate: '{site}의 디자인을 직접 편집할 수 있도록 아래 1줄 코드를 <head> 안에 추가하고 다시 배포해 주실 수 있을까요?\n{tag}',
  liveGuideAi: '이 사이트를 만들고 배포한 앱(Lovable, Cursor, Antigravity 등. LensP 채팅이 아님)을 열어 아래 명령어를 붙여넣고 재배포가 끝나길 기다리세요.',
  liveAiPromptCopyBtn: '사이트 제작 AI용 명령어 복사',
  liveAiPromptCopiedBtn: '복사됨. 사이트 제작 앱에 붙여넣으세요.',
  liveAiPromptTemplate: '기존 디자인은 그대로 두고, 아래 1줄 script 태그를 웹사이트의 <head> 안에 추가한 뒤 다시 배포해 주세요:\n{tag}',
  liveGuideBuilder: '사이트 대시보드에서 Site Settings → Custom Code → Head Code를 열고 아래 코드를 붙여넣은 뒤 Publish를 누르세요.',
  liveGuideCms: 'WordPress: WPCode → Header. Shopify: 테마 → 코드 편집 → theme.liquid의 </head> 바로 위에 붙여넣고 저장하세요.',
  liveGuideHtml: 'index.html을 열어 </head> 바로 위에 아래 코드를 붙여넣고 사이트를 다시 업로드하세요.',
  liveStep2Hint: '사이트 업데이트가 끝나면 3단계로 이동하세요.',
  liveCloudStep1: '{site} 연결 코드:',
  liveCloudVerifiedBadge: '연결됨',
  liveCloudCopyBtn: '복사',
  liveCloudCopiedBtn: '복사됨',
  liveCloudStep2Btn: '확인하고 완료',
  liveCloudStayPreview: '나중에',
  liveCloudDisconnect: '연결 해제',
  liveCloudErrGenerate: '연결 코드를 준비하지 못했습니다.',
  liveCloudErrConnect: '서버에 연결할 수 없습니다. 다시 시도해 주세요.',
  liveCloudErrNotFound: '{site}에서 아직 코드를 찾지 못했습니다. 2단계의 사이트 제작 도구에서 재배포가 끝났는지 확인한 뒤 다시 시도하세요.',
  liveCloudToastVerified: '{site}에 연결되었습니다. 라이브 게시를 사용할 수 있습니다.',
  liveCloudToastDisconnected: '{site} 연결을 해제했습니다.',

  hostStepPickTitle: '이 웹사이트는 어디에 호스팅되어 있나요?',
  hostStepPickBody: '사이트를 운영하는 플랫폼을 선택해 영구 저장 권한을 연결합니다.',
  hostDetectedBadge: '{platform} 감지됨',
  hostChangeBtn: '변경',
  hostShowMore: '다른 플랫폼 보기',
  hostShowLess: '접기',
  hostViewCodeToggle: '코드 보기',
  hostHideCodeToggle: '코드 숨기기',
  hostStep1GrantTitle: '{platform} 연결',
  hostCopyAndOpenBtn: '복사하고 {platform} 열기',
  hostCopiedAndOpenedBtn: '복사됨. {platform}에 붙여넣고 저장하세요.',
  hostCopyPromptAndOpenBtn: '명령 복사하고 {platform} 열기',
  hostCopyCodeOnlyBtn: '연결 코드 복사',
  hostAutoVerifyHint: '저장 후 이 탭으로 돌아오면 LensP가 자동으로 연결을 확인합니다.',
  hostVerifyNowBtn: '지금 확인',
  hostAltUseGithub: 'GitHub로 연결',
  hostAltUseCode: 'GitHub 없이 코드로 연결',
  hostAltCopyAi: 'AI에게 보낼 명령 복사',
  hostAltCopiedAi: 'AI 명령 복사됨',
  hostErrNotFound: '{site}에서 아직 연결이 확인되지 않았습니다. {platform}에서 저장 및 배포를 완료한 뒤 다시 시도해 주세요.',
  hostSubGithub: '소스 코드 직접 저장',
  hostSubCloudflare: 'Pages 및 Workers',
  hostSubVercel: 'Vercel 및 Netlify',
  hostSubWordpress: '블로그 및 기업 사이트',
  hostSubShopify: '온라인 스토어',
  hostSubFramer: '웹 빌더',
  hostSubWebflow: '웹 빌더',
  hostSubWix: '웹 빌더',
  hostSubLovable: 'Lovable 호스팅',
  hostSubCustom: 'cPanel, FTP, HTML',
  hostGuideWordpress: '아래 버튼으로 WordPress의 WPCode를 열고 Header에 붙여넣은 뒤 저장하세요.',
  hostGuideShopify: '아래 버튼으로 Shopify 테마 → 코드 편집 → theme.liquid를 열고 </head> 바로 위에 붙여넣어 저장하세요.',
  hostGuideFramer: '아래 버튼으로 Framer를 열고 Site Settings → Custom Code (Head)에 붙여넣은 뒤 Publish를 누르세요.',
  hostGuideWebflow: '아래 버튼으로 Webflow를 열고 Site Settings → Custom Code → Head Code에 붙여넣은 뒤 Publish를 누르세요.',
  hostGuideWix: '아래 버튼으로 Wix를 열고 Settings → Custom Code → Head에 붙여넣은 뒤 Apply를 누르세요.',
  hostGuideCloudflare: '코드가 포함된 index.html을 다운로드(Downloads 폴더)해 기존 웹사이트 폴더에 덮어쓴 뒤(이미지·하위 페이지 유지), 폴더 전체를 Cloudflare Pages에 업로드하세요.',
  hostGuideVercel: 'GitHub로 로그인해 소스에 바로 저장하거나 연결 코드로 연동하세요.',
  hostGuideLovable: '아래 버튼으로 명령어를 복사하고 Lovable을 열어 프로젝트에 붙여넣은 뒤 배포 완료를 기다리세요.',
  hostGuideCustom: '코드가 포함된 index.html을 다운로드해 웹사이트 폴더의 기존 파일에 덮어쓴 뒤, 폴더 전체를 서버에 업로드하세요.',

  hostDownloadHtmlBtn: '코드 포함된 index.html 다운로드',
  hostDownloadedHtmlBtn: 'Downloads에 index.html 저장됨',
  hostRedownloadBtn: '다시 다운로드',
  hostMoreOptionsToggle: '다른 방법',
  hostStep1DownloadTitle: '연결 파일 다운로드',
  hostStep1DownloadBody: '연결 코드가 포함된 index.html 파일을 Downloads 폴더에 다운로드합니다.',
  hostStep2UploadTitle: '{platform}에 업로드',
  hostStep2CloudflareBody: 'Downloads의 index.html을 복사해 웹사이트 폴더에 덮어쓴 뒤(이미지·하위 페이지 유지), Cloudflare를 열어 폴더 전체를 끌어다 올리세요.',
  hostStep2CustomBody: 'Downloads의 index.html을 웹사이트 폴더에 덮어쓴 뒤, 폴더 전체를 서버에 업로드하세요.',
  hostOpenCloudflareBtn: 'Cloudflare Pages 열기',
  copilotTitle: '{site} 연결 중',
  copilotCopyCode: '코드 복사',
  copilotCopyPrompt: '명령어 복사',
  copilotAutoFill: '입력란에 자동 입력',
  copilotAutoFilled: '입력됨',
  copilotDone: '완료',
  copilotMinimize: '접기',
  copilotExpand: '안내 펼치기',
  copilotDragHint: '드래그하여 이동',
  copilotReturnHint: '저장 후 {site} 탭으로 돌아오면 자동으로 확인됩니다.',
  copilotStepsCloudflare: '목록에서 {project} 클릭 → Create deployment를 누르세요.||Downloads의 새 index.html을 복사해 웹사이트 폴더에 덮어쓰기(바꾸기 선택)하여 이미지와 다른 페이지를 그대로 유지하세요.||웹사이트 폴더 전체를 업로드 영역에 끌어다 놓고 Save and Deploy를 누르세요.',
  copilotStepsWordpress: 'WPCode 플러그인에서 Install Now → Activate를 누르세요.||왼쪽 메뉴의 Code Snippets → Header & Footer를 여세요.||Header 입력란에 붙여넣고(또는 자동 입력) Save Changes를 누르세요.',
  copilotStepsShopify: '현재 테마 옆의 ⋯ → Edit code를 누르세요.||왼쪽 파일 목록에서 theme.liquid를 여세요.||</head> 바로 위에 붙여넣고 Save를 누르세요.',
  copilotStepsFramer: '프로젝트를 열고 오른쪽 위 설정(⚙)을 누르세요.||Custom Code → Start of <head> tag로 이동하세요.||붙여넣고 Save 후 Publish를 누르세요.',
  copilotStepsWebflow: '프로젝트의 ⋯ → Settings를 여세요.||Custom Code 탭의 Head code 칸을 찾으세요.||붙여넣고 Save 후 Publish를 누르세요.',
  copilotStepsWix: '사이트에서 Settings → Custom Code를 여세요.||Head 항목에서 + Add Custom Code를 누르세요.||붙여넣고 All pages를 선택한 뒤 Apply를 누르세요.',
  copilotStepsLovable: '웹사이트 프로젝트를 여세요.||복사한 명령어를 채팅에 붙여넣고 전송하세요.||배포가 끝나면 사이트 탭으로 돌아오세요.',
  copilotStepsVercel: '대시보드에서 프로젝트를 여세요.||GitHub와 연결되어 있다면 LensP의 GitHub 연결이 가장 빠릅니다.||또는 업데이트된 index.html을 배포하세요.',

  ghNoticeTitle: '{site} GitHub 연결',
  ghNoticeBody: '한 번만 확인합니다. 로그인 후 이 웹사이트의 저장소를 선택하세요.',
  ghContinueBtn: 'GitHub로 계속',
  ghContinueHint: '1회 로그인 · 저장소 선택 · 자동 업데이트',
  ghShowManualToken: '토큰 직접 입력',
  ghHideManualToken: '직접 입력 숨기기',
  ghSignedIn: 'GitHub 로그인됨',
  ghSwitchAccount: '계정 전환',
  ghLoadReposBtn: '불러오기',
  ghLoadingRepos: '저장소 불러오는 중...',
  ghPickRepoLabel: '이 웹사이트의 저장소를 선택하세요:',
  ghReadOnly: '읽기 전용',
  ghVerifying: '확인 중...',
  ghSelectRepo: '선택',
  ghNotYourSite: '미리보기 유지',
  ghAdvancedShow: '고급 설정',
  ghAdvancedHide: '고급 숨기기',
  ghDeployHookLabel: 'Deploy Hook URL (선택)',
  ghActiveBadge: '활성',
  ghSafePrMode: '바로 배포 대신 Pull Request 열기',
  ghDisconnect: '연결 해제',
  ghErrReadOnly: '{repo} 쓰기 권한이 없습니다.',
  ghErrMismatch: '{repo} 저장소가 {site}와 일치하지 않습니다. 미리보기를 유지합니다.',
  ghErrHookHttps: 'Deploy Hook URL은 https://로 시작해야 합니다.',
  ghToastVerified: '{site}를 {repo}에 연결했습니다.',
  ghToastDisconnected: '{site} 연결을 해제했습니다.',
  ghToastHookSaved: 'Deploy Hook을 저장했습니다.',
  ghToastHookRemoved: 'Deploy Hook을 삭제했습니다.',

  publishLiveBtn: '배포 ({n})',
  publishAllBtn: '모두 배포 ({n})',
  publishLiveCloudTooltip: '모든 기기의 라이브 사이트에 직접 반영합니다.',
  publishGithubTooltip: 'GitHub에 바로 저장합니다.',
  stageLivePublishing: '{site}에 배포 중...',
  toastLivePublished: '{n}개 변경을 라이브 배포했습니다 (v{v}). Ctrl+Z로 되돌릴 수 있습니다.',
  toastLiveBrandPublished: '브랜드 스타일을 배포했습니다 (v{v}). Ctrl+Z로 되돌릴 수 있습니다.',
  toastLiveReverted: '모든 기기에서 이전 상태로 되돌렸습니다.',
  toastLiveNoChanges: '배포할 변경 사항이 없습니다.',
  toastLiveFailed: '지금은 배포할 수 없습니다. 다시 시도해 주세요.',
  deployWarnTitle: 'GitHub에 저장됨',
  deployWarnBody: '{repo}에 저장했지만 {site} 자동 배포가 실행되지 않았습니다. 직접 사이트 연결로 전환하여 게시하세요.',
};

const ZH: TranslationDict = {
  openBrandKit: '品牌风格',
  brandKitTooltip: '品牌风格。扫描全站色彩并一键同步。',
  pickUiOn: '结束选择',
  pickUiOff: '选择元素',
  pickUiTooltipOn: '选择已开启。点击选择单个元素，或拖动框选多个。',
  pickUiTooltipOff: '选择页面上的任意元素进行调整。',
  siteDisabledTooltip: '此网站已暂停编辑。',
  languageLabel: '语言',
  minimizeTooltip: '最小化 LensP (Alt+L)',
  closeTooltip: '关闭 LensP',
  reopenTooltip: '打开 LensP (Alt+L)',

  onboardingTitleIdlePrefix: '点击上方 ',
  onboardingTitleIdleAction: '选择元素',
  onboardingTitleIdleSuffix: ' 开始编辑。',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: '选择已开启',
  onboardingTitleActiveSuffix: '。点击页面任意元素。',
  onboardingStep1Title: '1. 选择。',
  onboardingStep1Body: '单击元素，或拖动框选多个区域。',
  onboardingStep2Title: '2. 调整尺寸。',
  onboardingStep2BodyBefore: '拖动蓝色边缘调整大小。按住',
  onboardingStep2BodyAfter: '可自由调节。',
  onboardingStep3Title: '3. 即时撤销。',
  onboardingStep3BodyMid: '可同时撤回已保存内容与界面。',
  onboardingStep3BodyEnd: '重做。',
  onboardingStep4Title: '4. AI 与语音。',
  onboardingStep4Body: '在下方选择 AI，拖入元素或直接语音描述。',
  onboardingStep5Title: '5. 保存与发布。',
  onboardingStep5Body: '直接发布到你的线上网站，或保存到本地代码。可一次批量发布多项修改。',
  onboardingStep6Title: '6. 品牌风格。',
  onboardingStep6Body: '点击上方调色板图标，同步整个项目的配色。',
  onboardingTryPlayground: '打开示例页面体验 ↗',
  onboardingGuideHeader: '快速指南',
  onboardingCollapseBtn: '收起',
  onboardingExpandBtn: '展开',

  elButton: '按钮',
  elLink: '链接',
  elHeading: '标题',
  elImage: '图片',
  elIcon: '图标',
  elInput: '输入框',
  elNav: '导航',
  elHeader: '页眉',
  elFooter: '页脚',
  elSection: '区块',
  elText: '文本',
  elListItem: '项目',
  elList: '列表',

  previewDesc: '仅在当前浏览器预览。刷新后恢复原样。',
  disableOnSite: '在此网站暂停',
  enableOnSite: '在此网站继续',
  systemPageLocked: '受保护的系统页面无法编辑。',
  selectAiProvider: '选择 AI 助手',
  addCustomApi: '添加自定义连接',
  backLabel: '返回',
  saveLabel: '保存',
  createLabel: '创建',
  useLabel: '使用',
  lockedLabel: '已锁定',
  readyLabel: '就绪',
  weeklyLabel: '每周',
  deleteKeyLabel: '移除密钥',
  quickWebLabel: '使用网页账号',
  savedLocallyHint: '仅保存在当前浏览器中。',
  manageApiKeys: '管理密钥',
  openKeyPage: '获取密钥',
  noProjectsHint: '暂无项目。开始编辑时会自动创建。',
  fixedChatLinkOptional: '固定对话链接（可选）',

  chatEmptyPrompt: '在下方描述你想调整的内容，开始与 {provider} 协作。',
  chatApply: '应用',
  chatHideCode: '隐藏代码',
  chatViewCode: '查看代码',
  chatCopied: '已复制',
  chatCopyCode: '复制',
  chatUpdatedFile: '已更新 {file}',
  chatLines: '{count} 行',
  chatPreviewOnPage: '页面预览',
  chatSaveToCode: '保存到代码',
  chatDownloadImage: '下载图片',
  chatWaitingUi: '{provider} 正在优化界面...',
  chatWaitingReply: '{provider} 正在思考...',
  chatStop: '停止',
  chatSyncReply: '获取回复',
  chatOpenTab: '打开 {provider}',
  chatClose: '关闭',

  animNone: '无',
  animFadeUp: '上浮淡入',
  animBlurIn: '清晰渐入',
  animZoomIn: '轻缩放',
  animFloat: '轻浮',
  animPulseGlow: '呼吸微光',
  glassBlurLabel: '毛玻璃模糊',
  shadowLight: '轻柔',
  shadowMedium: '适中',
  shadowDeep: '深邃',
  glowBlue: '蓝色',
  glowPurple: '紫色',
  glowGreen: '绿色',
  hoverPreviewHint: '将光标悬停在页面元素上即可预览。',
  easeSmooth: '平滑',
  easeSpring: '弹性',
  replayLabel: '重播',
  closeLabel: '关闭',
  transparentLabel: '透明',
  siteDisabledTitle: '此网站已暂停编辑',
  siteDisabledHintBefore: '打开下方的 ',
  siteDisabledHintAction: '已暂停 ▾',
  siteDisabledHintAfter: ' 菜单即可继续。',

  backToList: '返回',
  backToListTooltip: '取消选择',
  selectedMultiple: '已选择 {n} 个元素',
  layersToggle: '显示或隐藏图层',
  attachComponent: '添加到指令',

  saveCode: '同步代码 ({n})',
  saving: '保存中...',
  saveCodeTooltip: '直接保存到源码文件。支持 Ctrl+Z 撤销。',
  rescanTokens: '重新扫描页面配色',
  tabAutoLayout: '布局',
  tabEffects: '效果',
  tabMotion: '动效',
  tabOpenHint: '打开{tab}',
  tabAppliedHint: '已应用{tab}。点击调整。',
  chooseEffect: '效果',
  chooseMotion: '动效',
  hoverToPreview: '悬停预览',
  effectNone: '无',
  effectGlass: '毛玻璃',
  effectShadow: '投影',
  effectGlow: '发光',
  effectLift: '轻抬',
  effectShimmer: '流光',
  effectScale: '缩放',
  opacityLabel: '不透明度',
  shadowDepthLabel: '阴影深度',
  glowColorLabel: '发光颜色',
  motionNone: '无',
  motionFadeUp: '上浮淡入',
  motionBlurIn: '清晰渐入',
  motionZoomIn: '轻缩放',
  motionFloat: '轻浮',
  motionPulseGlow: '呼吸微光',
  motionReplay: '重播',
  motionSpeed: '时长',
  motionEasing: '曲线',

  queuePending: '待保存 ({n})',
  queuePendingTooltip: '未保存的修改',
  queueSaveAll: '全部同步 ({n})',
  queueSaveAllTooltip: '一次保存全部修改。支持 Ctrl+Z。',
  queueChangesCount: '{n} 项修改',
  queueUndo: '撤销',
  queueUndoItemTooltip: '撤销此元素',
  queueUndoPropTooltip: '撤销此属性',
  queueClickCardTooltip: '点击编辑',
  queueClickPropTooltip: '点击调整',
  queueRationalePlaceholder: '添加备注...',
  queueCopyJsonTooltip: '复制 JSON',
  queueViewJsonTooltip: '查看 JSON',

  propColor: '文字颜色',
  propBg: '背景',
  propRadius: '圆角',
  propShadow: '阴影与发光',
  propFontSize: '字号',
  propOpacity: '不透明度',
  propGlass: '毛玻璃',
  propBorder: '边框',
  propTransition: '过渡',
  propHover: '悬停',

  brandKitTitle: '品牌风格',
  brandKitBack: '返回',
  brandKitSynced: '已同步',
  brandKitUnsaved: '未保存',
  brandKitReset: '还原',
  brandKitResetTooltip: '恢复原始配色',
  brandKitScan: '扫描网站',
  brandKitUpload: '导入',
  brandKitUploadTooltip: '支持 .css、.json 和 .md',
  brandKitEmptyTitle: '暂无品牌风格',
  brandKitEmptyBody: '扫描网站自动提取配色，或导入现有文件。',
  brandKitColors: '色彩',
  brandKitPagesCount: '({n} 页)',
  brandKitAddColor: '添加颜色',
  brandKitRadii: '圆角',
  brandKitFontSizes: '字号',
  brandKitSaveSync: '保存并同步',
  brandKitSaveProject: '保存到项目',
  brandKitExport: '导出',
  brandKitExportTooltip: '下载为 .css',
  brandKitSiteDisabledNotice: '此网站已暂停编辑。',
  brandKitImportedFeedback: '已从 {file} 导入 {n} 种颜色。',
  brandKitImportError: '无法读取此文件。',
  brandKitColorNew: '颜色 {n}',

  promptPlaceholder: '描述你想修改的内容，或将元素拖入此处...',
  promptChooseAi: '选择 AI',
  promptChooseAiFirst: '请先选择 AI 助手',
  promptSendAria: '发送',
  promptVoiceStart: '语音输入',
  promptVoiceStop: '停止录音',
  promptVoiceMicDenied: '请在 Chrome 中允许麦克风权限以使用语音。',
  promptVoiceUnsupported: '当前浏览器不支持语音输入。',
  promptResetAllTooltip: '还原未保存的修改',
  promptCopyTooltip: '复制指令',
  promptDisabledBanner: '此网站已暂停编辑。',
  promptDisableOnSite: '在此网站暂停',
  promptEnableOnSite: '在此网站继续',
  promptDisabledBadge: '已暂停',
  promptEnvAria: '选择保存模式',
  promptProjectAria: '选择项目',
  promptNoProjects: '暂无项目。',

  toastLanguageChanged: '语言已切换为 {lang}。',
  toastBrandReset: '已恢复原始配色。',
  toastUndoSelection: '已返回上一次选择。',
  toastUndoBrandCode: '已撤销风格同步 (Ctrl+Z)。',
  toastRedoBrandCode: '已重新应用风格同步 (Ctrl+Y)。',

  confirmSyncTitleLocal: '保存到本地文件？',
  confirmSyncTitleLive: '发布到线上网站？',
  confirmSyncTitlePr: '创建 Pull Request？',
  confirmSyncNoteLocal: '修改将直接写入本地项目文件。',
  confirmSyncNoteLive: '提交到 GitHub 后，约 30 秒自动更新线上网站。',
  confirmSyncNoteLiveCloud: '{site} 的修改将直接同步至所有设备。随时按 Ctrl+Z 撤回。',
  confirmSyncNotePr: '将创建新分支和 Pull Request 供预览确认。',
  confirmBadgeLiveCloud: '线上 · {site}',
  confirmBrandKitSummary: '将 {n} 种品牌色彩同步至全站',
  confirmCancel: '取消',
  confirmActionLocal: '立即保存',
  confirmActionLive: '立即发布',
  confirmActionPr: '创建 PR',
  confirmFooterHint: '随时按 Ctrl+Z 撤回。',

  envPreviewLabel: '预览',
  envLocalCodeLabel: '本地',
  envLocalDescOnline: '直接保存到本地项目文件。',
  envLocalDescOffline: '本地连接未开启。点击重试。',
  envOfflineLabel: '未连接',
  envPublishLiveLabel: '发布上线',
  envInstantBadge: '已连接',
  envLiveCloudDesc: '直接同步更新到线上网站。',
  envGitHubDesc: '保存到你的 GitHub 仓库。',
  envVerifyDesc: '一次性设置，即可发布到你的网站。',
  envEditLabel: '设置',
  envConnectLabel: '去设置',
  envLiveInstantPill: '实时',

  liveTabScript: '任意网站',
  liveTabGithub: 'GitHub',
  liveCloudNoticeTitle: '为 {site} 完成一次性设置',
  liveCloudNoticeBody: '完成简短验证以确认站长权限。之后每次修改都会直接同步到所有设备。',
  liveCloudGenerating: '正在准备连接代码...',
  liveCloudGenerateBtn: '为 {site} 重试',
  liveWizardStepOf: '第 {step} / {total} 步',
  liveWizardStep1Title: '这个网站是在哪里搭建的？',
  liveWizardStep2Title: '将连接代码添加到网站',
  liveWizardStep3Title: '确认连接',
  liveWizardStep3Body: 'LensP 将检查 {site} 一次。完成后，每次发布都会直接同步到所有设备。',
  liveWizardContinue: '我已更新网站 · 继续',
  liveWizardBack: '返回',
  liveWizardChecking: '正在检查 {site}...',
  liveWizardSwitchGithub: '或者连接 GitHub 仓库',
  liveWizardSwitchAnySite: '改用任意网站 3 步设置',
  liveWizardConnectedTitle: '已连接到 {site}',
  liveWizardConnectedBody: '已就绪。点击立即发布即可直接同步更新到所有设备。',
  liveWizardViewCode: '查看连接代码',
  liveStep1ChooseHost: '选择你搭建或发布这个网站的工具：',
  liveHostAi: 'AI 建站工具',
  liveHostAiSub: 'Lovable, Cursor, Antigravity, v0',
  liveHostBuilder: '可视化建站',
  liveHostBuilderSub: 'Webflow, Framer, Wix',
  liveHostCms: '商店或博客',
  liveHostCmsSub: 'WordPress, Shopify',
  liveHostHtml: '自写代码',
  liveHostHtmlSub: 'HTML, React, 静态文件',
  liveHostSuggestedBadge: '推荐',
  liveHostDetectedHint: '已识别：{platform}',
  liveHostUnsureBtn: '不确定？发给网站负责人',
  liveGuideHandoff: '不知道网站是如何搭建的也没关系。复制下方消息，发送给帮你管理网站的人即可。',
  liveHandoffCopyBtn: '复制发给网站负责人的消息',
  liveHandoffCopiedBtn: '已复制。请发给你的网站负责人。',
  liveHandoffTemplate: '麻烦帮我把这 1 行代码添加到 {site} 的 <head> 中并重新发布一下，这样我就可以直接在线修改页面样式了：\n{tag}',
  liveGuideAi: '打开你搭建并发布此网站的应用（如 Lovable、Cursor 或 Antigravity，不是 LensP 聊天框）。粘贴下方指令并等待网站重新发布。',
  liveAiPromptCopyBtn: '复制发给建站 AI 的指令',
  liveAiPromptCopiedBtn: '已复制。请粘贴到你的建站应用中。',
  liveAiPromptTemplate: '请保留现有设计不变，将这 1 行 script 标签添加到网站的 <head> 中并重新部署上线：\n{tag}',
  liveGuideBuilder: '在网站后台打开 Site Settings → Custom Code → Head Code，粘贴下方代码后点击 Publish。',
  liveGuideCms: 'WordPress：打开 WPCode → Header。Shopify：模板 → 编辑代码 → theme.liquid，粘贴在 </head> 上方并保存。',
  liveGuideHtml: '打开网站的 index.html 文件，将下方代码粘贴在 </head> 上方，然后重新上传网站。',
  liveStep2Hint: '网站重新发布完成后，进入第 3 步即可完成。',
  liveCloudStep1: '{site} 的连接代码：',
  liveCloudVerifiedBadge: '已连接',
  liveCloudCopyBtn: '复制',
  liveCloudCopiedBtn: '已复制',
  liveCloudStep2Btn: '检查并完成',
  liveCloudStayPreview: '稍后再说',
  liveCloudDisconnect: '断开连接',
  liveCloudErrGenerate: '暂时无法生成连接代码。',
  liveCloudErrConnect: '无法连接到服务器，请重试。',
  liveCloudErrNotFound: '尚未在 {site} 检测到代码。请确认第 2 步中你的建站工具已完成重新发布（不要粘贴在 LensP 聊天框中），然后再试。',
  liveCloudToastVerified: '已连接 {site}，可以开始实时发布。',
  liveCloudToastDisconnected: '已断开 {site}。',

  hostStepPickTitle: '这个网站托管在哪里？',
  hostStepPickBody: '选择运行此网站的平台以开启永久发布权限。',
  hostDetectedBadge: '已识别 {platform}',
  hostChangeBtn: '更换',
  hostShowMore: '更多平台',
  hostShowLess: '收起',
  hostViewCodeToggle: '查看代码',
  hostHideCodeToggle: '隐藏代码',
  hostStep1GrantTitle: '连接 {platform}',
  hostCopyAndOpenBtn: '复制代码并打开 {platform}',
  hostCopiedAndOpenedBtn: '已复制。粘贴到 {platform} 并保存。',
  hostCopyPromptAndOpenBtn: '复制指令并打开 {platform}',
  hostCopyCodeOnlyBtn: '复制连接代码',
  hostAutoVerifyHint: '保存后切回此标签页，LensP 将自动完成验证。',
  hostVerifyNowBtn: '立即检查',
  hostAltUseGithub: '使用 GitHub',
  hostAltUseCode: '不用 GitHub？使用连接代码',
  hostAltCopyAi: '复制指令给 AI',
  hostAltCopiedAi: '已复制 AI 指令',
  hostErrNotFound: '尚未在 {site} 检测到连接。请确认已在 {platform} 保存并重新发布，然后再试。',
  hostSubGithub: '直写源码 · 一键登录',
  hostSubCloudflare: 'Pages 与 Workers',
  hostSubVercel: 'Vercel 与 Netlify',
  hostSubWordpress: '博客与官网',
  hostSubShopify: '在线商店',
  hostSubFramer: '可视化建站',
  hostSubWebflow: '可视化建站',
  hostSubWix: '可视化建站',
  hostSubLovable: 'Lovable 托管',
  hostSubCustom: 'cPanel、FTP、HTML',
  hostGuideWordpress: '点击下方打开 WordPress 后台的 WPCode，粘贴到 Header 后保存。',
  hostGuideShopify: '点击下方打开 Shopify 模板 → 编辑代码 → theme.liquid，粘贴在 </head> 上方并保存。',
  hostGuideFramer: '点击下方打开 Framer → Site Settings → Custom Code (Head)，粘贴后点击 Publish。',
  hostGuideWebflow: '点击下方打开 Webflow → Site Settings → Custom Code → Head Code，粘贴后点击 Publish。',
  hostGuideWix: '点击下方打开 Wix → Settings → Custom Code → Head，粘贴后点击 Apply。',
  hostGuideCloudflare: '下载已嵌入代码的 index.html（保存至 Downloads），复制覆盖电脑里网站文件夹中的旧文件以保留所有图片和子页面，再将整个文件夹上传到 Cloudflare Pages。',
  hostGuideVercel: '登录 GitHub 直接写入源码，或改用连接代码。',
  hostGuideLovable: '点击下方复制指令并打开 Lovable，粘贴到项目中等待发布完成。',
  hostGuideCustom: '下载已嵌入代码的 index.html，复制覆盖网站文件夹中的原文件，再将整个文件夹上传到服务器。',

  hostDownloadHtmlBtn: '下载已嵌入代码的 index.html',
  hostDownloadedHtmlBtn: '已保存 index.html 到 Downloads',
  hostRedownloadBtn: '重新下载',
  hostMoreOptionsToggle: '其他方式',
  hostStep1DownloadTitle: '下载连接文件',
  hostStep1DownloadBody: '将已嵌入连接代码的 index.html 下载到电脑的 Downloads 文件夹。',
  hostStep2UploadTitle: '上传到 {platform}',
  hostStep2CloudflareBody: '从 Downloads 复制 index.html 覆盖到电脑的网站文件夹中（保留图片和子页面），然后打开 Cloudflare 将整个文件夹拖入上传。',
  hostStep2CustomBody: '从 Downloads 复制 index.html 覆盖网站文件夹中的旧文件，再将整个文件夹上传到服务器。',
  hostOpenCloudflareBtn: '打开 Cloudflare Pages 上传',
  copilotTitle: '正在连接 {site}',
  copilotCopyCode: '复制代码',
  copilotCopyPrompt: '复制指令',
  copilotAutoFill: '自动填入输入框',
  copilotAutoFilled: '已填入',
  copilotDone: '完成',
  copilotMinimize: '收起',
  copilotExpand: '展开指引',
  copilotDragHint: '拖动移动',
  copilotReturnHint: '保存后切回 {site} 标签页即可自动验证。',
  copilotStepsCloudflare: '在列表中点击 {project} → 点击 Create deployment。||打开 Downloads，复制刚下载的 index.html 并粘贴替换到电脑上的网站文件夹中，保留所有图片和子页面。||将整个网站文件夹拖到这里的上传区，点击 Save and Deploy。',
  copilotStepsWordpress: '点击 WPCode 的 Install Now，然后点击 Activate。||在左侧菜单打开 Code Snippets → Header & Footer。||粘贴到 Header 框（或点自动填入），点击 Save Changes。',
  copilotStepsShopify: '在当前主题旁点击 ⋯ → Edit code。||在左侧文件列表打开 theme.liquid。||找到 </head>，粘贴在其上方后点击 Save。',
  copilotStepsFramer: '打开项目并点击右上角设置 (⚙)。||找到 Custom Code → Start of <head> tag。||粘贴后点击 Save，再点击 Publish。',
  copilotStepsWebflow: '点击项目的 ⋯ → Settings。||进入 Custom Code 标签页 → Head code 框。||粘贴后点击 Save，再点击 Publish。',
  copilotStepsWix: '进入网站 → Settings → Custom Code。||在 Head 下点击 + Add Custom Code。||粘贴代码，选择 All pages 后点击 Apply。',
  copilotStepsLovable: '打开你的网站项目。||将复制的指令粘贴到对话框并发送。||等发布完成后切回网站标签页。',
  copilotStepsVercel: '在控制台中打开你的项目。||如果已绑定 GitHub，建议直接在 LensP 中一键登录 GitHub。||或部署更新后的 index.html 文件。',

  ghNoticeTitle: '为 {site} 连接 GitHub',
  ghNoticeBody: '仅确认一次。登录并选择构建此网站的仓库。',
  ghContinueBtn: '使用 GitHub 继续',
  ghContinueHint: '一次登录 · 选择仓库 · 自动更新',
  ghShowManualToken: '手动输入令牌',
  ghHideManualToken: '隐藏手动输入',
  ghSignedIn: '已登录 GitHub',
  ghSwitchAccount: '切换账号',
  ghLoadReposBtn: '加载',
  ghLoadingRepos: '正在加载仓库...',
  ghPickRepoLabel: '选择此网站对应的仓库：',
  ghReadOnly: '只读',
  ghVerifying: '检查中...',
  ghSelectRepo: '选择',
  ghNotYourSite: '保持预览',
  ghAdvancedShow: '高级选项',
  ghAdvancedHide: '隐藏高级选项',
  ghDeployHookLabel: 'Deploy Hook URL（可选）',
  ghActiveBadge: '已启用',
  ghSafePrMode: '打开 Pull Request 而不是直接发布',
  ghDisconnect: '断开连接',
  ghErrReadOnly: '没有 {repo} 的写入权限。',
  ghErrMismatch: '{repo} 与 {site} 不匹配。保持预览模式。',
  ghErrHookHttps: 'Deploy Hook URL 必须以 https:// 开头。',
  ghToastVerified: '已将 {site} 连接到 {repo}。',
  ghToastDisconnected: '已断开 {site}。',
  ghToastHookSaved: '已保存 Deploy Hook。',
  ghToastHookRemoved: '已移除 Deploy Hook。',

  publishLiveBtn: '发布 ({n})',
  publishAllBtn: '全部发布 ({n})',
  publishLiveCloudTooltip: '直接同步更新到所有设备的线上网站。',
  publishGithubTooltip: '直接提交到 GitHub。',
  stageLivePublishing: '正在发布到 {site}...',
  toastLivePublished: '已将 {n} 项修改发布上线 (v{v})。按 Ctrl+Z 可撤回。',
  toastLiveBrandPublished: '品牌风格已发布上线 (v{v})。按 Ctrl+Z 可撤回。',
  toastLiveReverted: '所有设备已恢复到上一版本。',
  toastLiveNoChanges: '暂无可发布的修改。',
  toastLiveFailed: '暂时无法发布，请重试。',
  deployWarnTitle: '已保存到 GitHub',
  deployWarnBody: '更改已保存到 {repo}，但 {site} 未自动部署。可切换至直接站点连接来发布更新。',
};

const ES: TranslationDict = {
  openBrandKit: 'Estilo de Marca',
  brandKitTooltip: 'Estilo de Marca. Escanea los colores del sitio y sincronízalos al instante.',
  pickUiOn: 'Dejar de seleccionar',
  pickUiOff: 'Seleccionar elemento',
  pickUiTooltipOn: 'Selección activa. Haz clic o arrastra para elegir varios elementos.',
  pickUiTooltipOff: 'Selecciona cualquier elemento de la página para editarlo.',
  siteDisabledTooltip: 'La edición está en pausa en este sitio.',
  languageLabel: 'Idioma',
  minimizeTooltip: 'Minimizar LensP (Alt+L)',
  closeTooltip: 'Cerrar LensP',
  reopenTooltip: 'Abrir LensP (Alt+L)',

  onboardingTitleIdlePrefix: 'Pulsa ',
  onboardingTitleIdleAction: 'Seleccionar elemento',
  onboardingTitleIdleSuffix: ' arriba para comenzar.',
  onboardingTitleActivePrefix: '',
  onboardingTitleActiveAction: 'Selección activa',
  onboardingTitleActiveSuffix: '. Haz clic en cualquier elemento.',
  onboardingStep1Title: '1. Selecciona.',
  onboardingStep1Body: 'Haz clic en un elemento o arrastra para elegir varios a la vez.',
  onboardingStep2Title: '2. Redimensiona.',
  onboardingStep2BodyBefore: 'Arrastra los bordes azules para ajustar el tamaño. Mantén',
  onboardingStep2BodyAfter: 'para píxeles exactos.',
  onboardingStep3Title: '3. Deshacer al instante.',
  onboardingStep3BodyMid: 'revierte cambios guardados y visuales.',
  onboardingStep3BodyEnd: 'rehace.',
  onboardingStep4Title: '4. IA y Voz.',
  onboardingStep4Body: 'Elige una IA abajo, suelta elementos en el cuadro o habla con el micrófono.',
  onboardingStep5Title: '5. Guarda y Publica.',
  onboardingStep5Body: 'Publica directamente en tu sitio en vivo o guarda en tu código local. Agrupa varios cambios para publicar todo a la vez.',
  onboardingStep6Title: '6. Estilo de Marca.',
  onboardingStep6Body: 'Pulsa la paleta arriba para sincronizar colores en todo el proyecto.',
  onboardingTryPlayground: 'Probar en página de muestra ↗',
  onboardingGuideHeader: 'Guía rápida',
  onboardingCollapseBtn: 'Ocultar',
  onboardingExpandBtn: 'Mostrar',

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

  previewDesc: 'Prueba cambios en privado. Recarga para volver al original.',
  disableOnSite: 'Pausar en este sitio',
  enableOnSite: 'Reanudar en este sitio',
  systemPageLocked: 'Las páginas protegidas del sistema no se pueden editar.',
  selectAiProvider: 'Elegir asistente de IA',
  addCustomApi: 'Añadir conexión propia',
  backLabel: 'Volver',
  saveLabel: 'Guardar',
  createLabel: 'Crear',
  useLabel: 'Usar',
  lockedLabel: 'Bloqueado',
  readyLabel: 'Listo',
  weeklyLabel: 'Semanal',
  deleteKeyLabel: 'Quitar clave',
  quickWebLabel: 'Usar cuenta Web',
  savedLocallyHint: 'Guardado en privado en este dispositivo.',
  manageApiKeys: 'Gestionar claves',
  openKeyPage: 'Obtener clave',
  noProjectsHint: 'Sin proyectos aún. LensP crea uno al empezar a editar.',
  fixedChatLinkOptional: 'Enlace de chat fijo (opcional)',

  chatEmptyPrompt: 'Describe abajo lo que quieres cambiar para empezar con {provider}.',
  chatApply: 'Aplicar',
  chatHideCode: 'Ocultar código',
  chatViewCode: 'Ver código',
  chatCopied: 'Copiado',
  chatCopyCode: 'Copiar',
  chatUpdatedFile: '{file} actualizado',
  chatLines: '{count} líneas',
  chatPreviewOnPage: 'Ver en la página',
  chatSaveToCode: 'Guardar en código',
  chatDownloadImage: 'Descargar imagen',
  chatWaitingUi: '{provider} está ajustando el diseño...',
  chatWaitingReply: '{provider} está pensando...',
  chatStop: 'Detener',
  chatSyncReply: 'Obtener respuesta',
  chatOpenTab: 'Abrir {provider}',
  chatClose: 'Cerrar',

  animNone: 'Ninguna',
  animFadeUp: 'Subir',
  animBlurIn: 'Desenfoque',
  animZoomIn: 'Zoom',
  animFloat: 'Flotar',
  animPulseGlow: 'Pulso',
  glassBlurLabel: 'Cristal',
  shadowLight: 'Sutil',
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
  siteDisabledTitle: 'Edición en pausa en este sitio',
  siteDisabledHintBefore: 'Abre ',
  siteDisabledHintAction: 'En pausa ▾',
  siteDisabledHintAfter: ' abajo para reanudar.',

  backToList: 'Volver',
  backToListTooltip: 'Quitar selección',
  selectedMultiple: '{n} elementos seleccionados',
  layersToggle: 'Mostrar u ocultar capas',
  attachComponent: 'Añadir al prompt',

  saveCode: 'Sincronizar ({n})',
  saving: 'Guardando...',
  saveCodeTooltip: 'Guarda directo en tus archivos. Pulsa Ctrl+Z para deshacer.',
  rescanTokens: 'Actualizar paleta',
  tabAutoLayout: 'Diseño',
  tabEffects: 'Efectos',
  tabMotion: 'Movimiento',
  tabOpenHint: 'Abrir {tab}',
  tabAppliedHint: '{tab} activo. Haz clic para ajustar.',
  chooseEffect: 'Efectos',
  chooseMotion: 'Movimiento',
  hoverToPreview: 'Pasa el cursor para probar',
  effectNone: 'Ninguno',
  effectGlass: 'Cristal',
  effectShadow: 'Sombra',
  effectGlow: 'Brillo',
  effectLift: 'Elevar',
  effectShimmer: 'Destello',
  effectScale: 'Escalar',
  opacityLabel: 'Opacidad',
  shadowDepthLabel: 'Profundidad',
  glowColorLabel: 'Color del brillo',
  motionNone: 'Ninguna',
  motionFadeUp: 'Subir',
  motionBlurIn: 'Desenfoque',
  motionZoomIn: 'Zoom',
  motionFloat: 'Flotar',
  motionPulseGlow: 'Pulso',
  motionReplay: 'Repetir',
  motionSpeed: 'Duración',
  motionEasing: 'Curva',

  queuePending: 'Pendientes ({n})',
  queuePendingTooltip: 'Cambios sin guardar',
  queueSaveAll: 'Sincronizar todo ({n})',
  queueSaveAllTooltip: 'Guarda todos los cambios a la vez. Ctrl+Z compatible.',
  queueChangesCount: '{n} cambios',
  queueUndo: 'Deshacer',
  queueUndoItemTooltip: 'Revertir elemento',
  queueUndoPropTooltip: 'Revertir propiedad',
  queueClickCardTooltip: 'Haz clic para editar',
  queueClickPropTooltip: 'Haz clic para ajustar',
  queueRationalePlaceholder: 'Añadir nota...',
  queueCopyJsonTooltip: 'Copiar JSON',
  queueViewJsonTooltip: 'Ver JSON',

  propColor: 'Color de texto',
  propBg: 'Fondo',
  propRadius: 'Esquinas',
  propShadow: 'Sombra y Brillo',
  propFontSize: 'Tamaño',
  propOpacity: 'Opacidad',
  propGlass: 'Cristal',
  propBorder: 'Borde',
  propTransition: 'Transición',
  propHover: 'Al pasar',

  brandKitTitle: 'Estilo de Marca',
  brandKitBack: 'Volver',
  brandKitSynced: 'Sincronizado',
  brandKitUnsaved: 'Sin guardar',
  brandKitReset: 'Restaurar',
  brandKitResetTooltip: 'Restaurar colores originales',
  brandKitScan: 'Escanear',
  brandKitUpload: 'Importar',
  brandKitUploadTooltip: 'Compatible con .css, .json y .md',
  brandKitEmptyTitle: 'Aún no hay Estilo de Marca',
  brandKitEmptyBody: 'Escanea este sitio para extraer colores automáticamente o importa un archivo.',
  brandKitColors: 'Colores',
  brandKitPagesCount: '({n} págs.)',
  brandKitAddColor: 'Añadir color',
  brandKitRadii: 'Esquinas',
  brandKitFontSizes: 'Tipografía',
  brandKitSaveSync: 'Guardar y sincronizar',
  brandKitSaveProject: 'Guardar en proyecto',
  brandKitExport: 'Exportar',
  brandKitExportTooltip: 'Descargar como .css',
  brandKitSiteDisabledNotice: 'La edición está en pausa en este sitio.',
  brandKitImportedFeedback: 'Se importaron {n} colores de {file}.',
  brandKitImportError: 'No se pudo leer este archivo.',
  brandKitColorNew: 'Color {n}',

  promptPlaceholder: 'Describe un cambio o suelta elementos aquí...',
  promptChooseAi: 'Elegir IA',
  promptChooseAiFirst: 'Elige primero un asistente de IA',
  promptSendAria: 'Enviar',
  promptVoiceStart: 'Hablar',
  promptVoiceStop: 'Detener voz',
  promptVoiceMicDenied: 'Permite el micrófono en Chrome para usar voz.',
  promptVoiceUnsupported: 'Este navegador no admite dictado por voz.',
  promptResetAllTooltip: 'Restaurar cambios sin guardar',
  promptCopyTooltip: 'Copiar prompt',
  promptDisabledBanner: 'La edición está en pausa en este sitio.',
  promptDisableOnSite: 'Pausar en este sitio',
  promptEnableOnSite: 'Reanudar en este sitio',
  promptDisabledBadge: 'En pausa',
  promptEnvAria: 'Elegir modo de guardado',
  promptProjectAria: 'Elegir proyecto',
  promptNoProjects: 'Sin proyectos aún.',

  toastLanguageChanged: 'Idioma cambiado a {lang}.',
  toastBrandReset: 'Colores originales restaurados.',
  toastUndoSelection: 'Selección anterior restaurada.',
  toastUndoBrandCode: 'Sincronización de estilo revertida (Ctrl+Z).',
  toastRedoBrandCode: 'Sincronización de estilo reaplicada (Ctrl+Y).',

  confirmSyncTitleLocal: '¿Guardar en archivos locales?',
  confirmSyncTitleLive: '¿Publicar en tu sitio en vivo?',
  confirmSyncTitlePr: '¿Crear un Pull Request?',
  confirmSyncNoteLocal: 'Tus cambios se guardarán directo en los archivos del proyecto.',
  confirmSyncNoteLive: 'Se enviará a GitHub y tu sitio se actualizará en unos 30 segundos.',
  confirmSyncNoteLiveCloud: 'Los cambios en {site} se publicarán directamente en todos los dispositivos. Pulsa Ctrl+Z cuando quieras para deshacer.',
  confirmSyncNotePr: 'Crea una rama nueva y un Pull Request para revisar antes de publicar.',
  confirmBadgeLiveCloud: 'En vivo · {site}',
  confirmBrandKitSummary: 'Sincronizar {n} colores de marca en todo el sitio',
  confirmCancel: 'Cancelar',
  confirmActionLocal: 'Guardar ahora',
  confirmActionLive: 'Publicar',
  confirmActionPr: 'Abrir PR',
  confirmFooterHint: 'Pulsa Ctrl+Z cuando quieras para deshacer.',

  envPreviewLabel: 'Vista previa',
  envLocalCodeLabel: 'Local',
  envLocalDescOnline: 'Guarda cambios directo en archivos locales.',
  envLocalDescOffline: 'Conexión local apagada. Clic para reintentar.',
  envOfflineLabel: 'Sin conexión',
  envPublishLiveLabel: 'Publicar en vivo',
  envInstantBadge: 'Conectado',
  envLiveCloudDesc: 'Actualiza tu sitio en vivo directamente.',
  envGitHubDesc: 'Guarda cambios en tu repositorio de GitHub.',
  envVerifyDesc: 'Configuración única para publicar en tu sitio.',
  envEditLabel: 'Ajustes',
  envConnectLabel: 'Configurar',
  envLiveInstantPill: 'En vivo',

  liveTabScript: 'Cualquier sitio',
  liveTabGithub: 'GitHub',
  liveCloudNoticeTitle: 'Configuración única para {site}',
  liveCloudNoticeBody: 'Completa unos pasos breves para confirmar que eres el dueño. Después, cada cambio se publica directamente en todos los dispositivos.',
  liveCloudGenerating: 'Preparando código de conexión...',
  liveCloudGenerateBtn: 'Reintentar para {site}',
  liveWizardStepOf: 'Paso {step} de {total}',
  liveWizardStep1Title: '¿Dónde se creó este sitio?',
  liveWizardStep2Title: 'Añade el código a tu sitio',
  liveWizardStep3Title: 'Verifica la conexión',
  liveWizardStep3Body: 'LensP verificará {site} una vez. Después, cada publicación se verá directamente en todos los dispositivos.',
  liveWizardContinue: 'Ya actualicé mi sitio · Continuar',
  liveWizardBack: 'Volver',
  liveWizardChecking: 'Verificando {site}...',
  liveWizardSwitchGithub: 'O conectar un repositorio de GitHub',
  liveWizardSwitchAnySite: 'Usar configuración en 3 pasos para cualquier sitio',
  liveWizardConnectedTitle: 'Conectado a {site}',
  liveWizardConnectedBody: 'Todo listo. Cada publicación se refleja directamente en todos los dispositivos.',
  liveWizardViewCode: 'Ver código de conexión',
  liveStep1ChooseHost: 'Elige dónde creas o publicas este sitio web:',
  liveHostAi: 'Creador con IA',
  liveHostAiSub: 'Lovable, Cursor, Antigravity, v0',
  liveHostBuilder: 'Creador visual',
  liveHostBuilderSub: 'Webflow, Framer, Wix',
  liveHostCms: 'Tienda o Blog',
  liveHostCmsSub: 'WordPress, Shopify',
  liveHostHtml: 'Código propio',
  liveHostHtmlSub: 'HTML, React, archivos estáticos',
  liveHostSuggestedBadge: 'Sugerido',
  liveHostDetectedHint: 'Detectado: {platform}',
  liveHostUnsureBtn: '¿No estás seguro? Enviar al encargado',
  liveGuideHandoff: 'No necesitas saber cómo se creó este sitio. Copia el mensaje de abajo y envíalo a quien administra tu web.',
  liveHandoffCopyBtn: 'Copiar mensaje para tu desarrollador',
  liveHandoffCopiedBtn: 'Copiado. Envíalo a quien gestiona tu sitio.',
  liveHandoffTemplate: '¿Podrías agregar esta línea de código dentro del <head> de {site} y volver a publicarlo para que pueda editar el diseño visualmente?\n{tag}',
  liveGuideAi: 'Abre la app donde creas y publicas este sitio (como Lovable, Cursor o Antigravity, no el chat de LensP). Pega esta instrucción y espera a que tu sitio vuelva a publicarse.',
  liveAiPromptCopyBtn: 'Copiar instrucción para tu IA',
  liveAiPromptCopiedBtn: 'Copiado. Pégalo en tu creador de sitios.',
  liveAiPromptTemplate: 'Por favor agrega esta línea de script dentro del <head> de mi sitio web y vuelve a publicarlo manteniendo todo el diseño actual:\n{tag}',
  liveGuideBuilder: 'En el panel de tu sitio, abre Site Settings → Custom Code → Head Code, pega la línea de abajo y pulsa Publish.',
  liveGuideCms: 'WordPress: WPCode → Header. Shopify: Temas → Editar código → theme.liquid, pega justo encima de </head> y guarda.',
  liveGuideHtml: 'Abre el archivo index.html de tu sitio, pega la línea de abajo justo encima de </head> y vuelve a subir tu web.',
  liveStep2Hint: 'Cuando tu sitio actualizado esté en línea, pasa al Paso 3.',
  liveCloudStep1: 'Código de conexión para {site}:',
  liveCloudVerifiedBadge: 'Conectado',
  liveCloudCopyBtn: 'Copiar',
  liveCloudCopiedBtn: 'Copiado',
  liveCloudStep2Btn: 'Verificar y finalizar',
  liveCloudStayPreview: 'Ahora no',
  liveCloudDisconnect: 'Desconectar',
  liveCloudErrGenerate: 'No se pudo preparar el código de conexión.',
  liveCloudErrConnect: 'No se pudo conectar. Inténtalo de nuevo.',
  liveCloudErrNotFound: 'Aún no se detecta el código en {site}. Asegúrate de haber publicado el sitio actualizado en el Paso 2 (en tu creador web, no en el chat de LensP) e inténtalo de nuevo.',
  liveCloudToastVerified: 'Conectado a {site}. Ya puedes publicar en vivo.',
  liveCloudToastDisconnected: 'Desconectado de {site}.',

  hostStepPickTitle: '¿Dónde está alojado este sitio?',
  hostStepPickBody: 'Elige la plataforma que aloja tu sitio para activar el guardado permanente.',
  hostDetectedBadge: 'Detectado: {platform}',
  hostChangeBtn: 'Cambiar',
  hostShowMore: 'Más plataformas',
  hostShowLess: 'Ver menos',
  hostViewCodeToggle: 'Ver código',
  hostHideCodeToggle: 'Ocultar código',
  hostStep1GrantTitle: 'Conectar {platform}',
  hostCopyAndOpenBtn: 'Copiar código y abrir {platform}',
  hostCopiedAndOpenedBtn: 'Copiado. Pégalo en {platform} y guarda.',
  hostCopyPromptAndOpenBtn: 'Copiar instrucción y abrir {platform}',
  hostCopyCodeOnlyBtn: 'Copiar código de conexión',
  hostAutoVerifyHint: 'Al guardar, vuelve a esta pestaña. LensP verifica automáticamente.',
  hostVerifyNowBtn: 'Verificar ahora',
  hostAltUseGithub: 'Usar GitHub',
  hostAltUseCode: '¿Sin GitHub? Conectar con código',
  hostAltCopyAi: 'Copiar instrucción para IA',
  hostAltCopiedAi: 'Instrucción copiada',
  hostErrNotFound: 'Aún no se detecta en {site}. Asegúrate de haber guardado y publicado en {platform}, y vuelve a intentarlo.',
  hostSubGithub: 'Código fuente · 1 clic',
  hostSubCloudflare: 'Pages y Workers',
  hostSubVercel: 'Vercel y Netlify',
  hostSubWordpress: 'Blog y empresa',
  hostSubShopify: 'Tienda en línea',
  hostSubFramer: 'Creador visual',
  hostSubWebflow: 'Creador visual',
  hostSubWix: 'Creador visual',
  hostSubLovable: 'Alojado en Lovable',
  hostSubCustom: 'cPanel, FTP, HTML',
  hostGuideWordpress: 'Pulsa abajo para abrir WPCode en WordPress, pégalo en Header y guarda.',
  hostGuideShopify: 'Pulsa abajo para abrir Shopify Temas → Editar código → theme.liquid, pégalo encima de </head> y guarda.',
  hostGuideFramer: 'Pulsa abajo para abrir Framer → Site Settings → Custom Code (Head), pega y pulsa Publish.',
  hostGuideWebflow: 'Pulsa abajo para abrir Webflow → Site Settings → Custom Code → Head Code, pega y pulsa Publish.',
  hostGuideWix: 'Pulsa abajo para abrir Wix → Settings → Custom Code → Head, pega y pulsa Apply.',
  hostGuideCloudflare: 'Descarga el index.html listo (en Descargas), pégalo reemplazando el anterior dentro de la carpeta de tu sitio para conservar imágenes y subpáginas, y sube toda la carpeta en Cloudflare Pages.',
  hostGuideVercel: 'Inicia sesión con GitHub para guardar en el código fuente, o usa el código de conexión.',
  hostGuideLovable: 'Pulsa abajo para copiar la instrucción y abrir Lovable, pégala en tu proyecto y espera la publicación.',
  hostGuideCustom: 'Descarga el index.html listo (en Descargas), reemplaza el anterior en la carpeta de tu sitio y sube la carpeta a tu servidor.',

  hostDownloadHtmlBtn: 'Descargar index.html listo',
  hostDownloadedHtmlBtn: 'index.html guardado en Descargas',
  hostRedownloadBtn: 'Descargar de nuevo',
  hostMoreOptionsToggle: 'Otras opciones',
  hostStep1DownloadTitle: 'Descargar archivo',
  hostStep1DownloadBody: 'Descarga el archivo index.html ya listo con el código incluido (se guarda en Descargas).',
  hostStep2UploadTitle: 'Subir a {platform}',
  hostStep2CloudflareBody: 'Copia index.html desde Descargas y pégalo en la carpeta de tu sitio (elige Reemplazar) para conservar imágenes y subpáginas; luego abre Cloudflare y arrastra toda la carpeta.',
  hostStep2CustomBody: 'Copia index.html desde Descargas, reemplaza el archivo en la carpeta de tu sitio y sube toda la carpeta a tu servidor.',
  hostOpenCloudflareBtn: 'Abrir Cloudflare Pages',
  copilotTitle: 'Conectando {site}',
  copilotCopyCode: 'Copiar código',
  copilotCopyPrompt: 'Copiar instrucción',
  copilotAutoFill: 'Rellenar campo',
  copilotAutoFilled: 'Rellenado',
  copilotDone: 'Listo',
  copilotMinimize: 'Minimizar',
  copilotExpand: 'Ver guía',
  copilotDragHint: 'Arrastra para mover',
  copilotReturnHint: 'Al guardar, vuelve a la pestaña de {site} para verificar automáticamente.',
  copilotStepsCloudflare: 'Haz clic en {project} en la lista → pulsa Create deployment.||Abre Descargas, copia el nuevo index.html y pégalo en la carpeta de tu sitio (elige Reemplazar) para conservar todas las imágenes y subpáginas.||Arrastra toda esa carpeta al área de subida y pulsa Save and Deploy.',
  copilotStepsWordpress: 'Pulsa Install Now y luego Activate en WPCode.||En el menú izquierdo abre Code Snippets → Header & Footer.||Pega en el cuadro Header (o pulsa Rellenar) y guarda cambios.',
  copilotStepsShopify: 'Junto a tu tema activo, pulsa ⋯ → Edit code.||En la lista izquierda abre theme.liquid.||Busca </head>, pega justo encima y pulsa Save.',
  copilotStepsFramer: 'Abre tu proyecto y pulsa Configuración (⚙) arriba a la derecha.||Baja a Custom Code → Start of <head> tag.||Pega (Ctrl+V), pulsa Save y luego Publish.',
  copilotStepsWebflow: 'Pulsa ⋯ en tu proyecto → Settings.||Abre la pestaña Custom Code → cuadro Head code.||Pega (Ctrl+V), pulsa Save y luego Publish.',
  copilotStepsWix: 'Abre tu sitio → Settings → Custom Code.||En Head pulsa + Add Custom Code.||Pega (Ctrl+V), elige All pages y pulsa Apply.',
  copilotStepsLovable: 'Abre tu proyecto web.||Pega la instrucción copiada (Ctrl+V) en el chat y envíala.||Espera a que publique y vuelve a la pestaña de tu sitio.',
  copilotStepsVercel: 'Abre tu proyecto en el panel.||Si usa GitHub, usa Continuar con GitHub dentro de LensP en 1 clic.||O despliega tu archivo index.html actualizado.',

  ghNoticeTitle: 'Conectar GitHub para {site}',
  ghNoticeBody: 'Solo se pide una vez. Inicia sesión y elige el repositorio de este sitio.',
  ghContinueBtn: 'Continuar con GitHub',
  ghContinueHint: 'Inicia sesión una vez · Elige repositorio · Actualización automática',
  ghShowManualToken: 'Ingresar token manualmente',
  ghHideManualToken: 'Ocultar token manual',
  ghSignedIn: 'Sesión iniciada en GitHub',
  ghSwitchAccount: 'Cambiar cuenta',
  ghLoadReposBtn: 'Cargar',
  ghLoadingRepos: 'Cargando repositorios...',
  ghPickRepoLabel: 'Elige el repositorio de este sitio:',
  ghReadOnly: 'Solo lectura',
  ghVerifying: 'Verificando...',
  ghSelectRepo: 'Elegir',
  ghNotYourSite: 'Seguir en Vista previa',
  ghAdvancedShow: 'Avanzado',
  ghAdvancedHide: 'Ocultar avanzado',
  ghDeployHookLabel: 'Deploy Hook URL (opcional)',
  ghActiveBadge: 'Activo',
  ghSafePrMode: 'Abrir Pull Request en lugar de publicar directo',
  ghDisconnect: 'Desconectar',
  ghErrReadOnly: 'Sin permiso de escritura en {repo}.',
  ghErrMismatch: '{repo} no coincide con {site}. Se mantiene Vista previa.',
  ghErrHookHttps: 'Deploy Hook URL debe comenzar por https://',
  ghToastVerified: '{site} conectado con {repo}.',
  ghToastDisconnected: '{site} desconectado.',
  ghToastHookSaved: 'Deploy Hook guardado.',
  ghToastHookRemoved: 'Deploy Hook eliminado.',

  publishLiveBtn: 'Publicar ({n})',
  publishAllBtn: 'Publicar todo ({n})',
  publishLiveCloudTooltip: 'Publica cambios directamente en tu sitio en todos los dispositivos.',
  publishGithubTooltip: 'Envía los cambios directo a GitHub.',
  stageLivePublishing: 'Publicando en {site}...',
  toastLivePublished: '{n} cambios publicados en vivo (v{v}). Pulsa Ctrl+Z para deshacer.',
  toastLiveBrandPublished: 'Estilo de Marca publicado en vivo (v{v}). Pulsa Ctrl+Z para deshacer.',
  toastLiveReverted: 'Sitio en vivo revertido en todos los dispositivos.',
  toastLiveNoChanges: 'No hay cambios para publicar.',
  toastLiveFailed: 'No se pudo publicar ahora. Inténtalo de nuevo.',
  deployWarnTitle: 'Guardado en GitHub',
  deployWarnBody: 'Los cambios se guardaron en {repo}, pero {site} no se actualizó automáticamente. Cambia a la conexión directa para publicar cambios.',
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
