/* 아이폰 앱(xcode/ContentView.swift)이 웹 화면에 열어 주는 통로 */

interface Port {
  postMessage(message: unknown): Promise<unknown>;
}
const ports = typeof window === 'undefined' ? undefined : (window as { webkit?: { messageHandlers?: { mic?: Port; backup?: Port } } }).webkit?.messageHandlers;

export const IN_APP = Boolean(ports?.mic);
/** 백업이 없던 예전 앱 코드에서는 undefined입니다. */
const port = ports?.backup;

export const appBackup = port && {
  /** reset이면 그날 백업과 따로 '초기화 전' 기록으로 남깁니다. */
  save: (file: string, reset = false) => port.postMessage({ cmd: 'save', file, reset }),
  /** 백업이 있는 날짜들. 최근 것부터. '초기화 전' 기록은 날짜 뒤에 -reset이 붙습니다. */
  days: () => port.postMessage({ cmd: 'days' }) as Promise<string[]>,
  read: (day: string) => port.postMessage({ cmd: 'read', day }) as Promise<string>,
  /** 공유 창을 엽니다. 취소하면 false */
  share: (file: string, name: string) => port.postMessage({ cmd: 'share', file, name }) as Promise<boolean>,
  paste: () => port.postMessage({ cmd: 'paste' }) as Promise<string>,
};
