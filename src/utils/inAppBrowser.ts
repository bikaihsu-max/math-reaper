/**
 * 偵測社群 App 內建瀏覽器（In-App WebView）
 * Google OAuth 基於安全政策會封鎖 LINE / Instagram / Facebook 等內建瀏覽器的登入視窗，
 * 因此在觸發登入前主動偵測並引導學生改用 Chrome 或 Safari 開啟。
 */
export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string | null;
}

export function detectInAppBrowser(userAgent?: string): InAppBrowserInfo {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');

  if (!ua) {
    return { isInApp: false, appName: null };
  }

  if (/\bLine\//i.test(ua)) {
    return { isInApp: true, appName: 'LINE' };
  }
  if (/Instagram/i.test(ua)) {
    return { isInApp: true, appName: 'Instagram' };
  }
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua)) {
    return { isInApp: true, appName: 'Facebook / Messenger' };
  }
  if (/Barcelona/i.test(ua)) {
    return { isInApp: true, appName: 'Threads' };
  }
  if (/MicroMessenger/i.test(ua)) {
    return { isInApp: true, appName: 'WeChat' };
  }
  if (/TikTok|BytedanceWebview/i.test(ua)) {
    return { isInApp: true, appName: 'TikTok' };
  }

  return { isInApp: false, appName: null };
}
