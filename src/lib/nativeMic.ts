import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { Dictation } from './claude';

/* 아이폰 앱의 음성 인식. 실제 일은 ios/App/App/MicPlugin.swift가 합니다. */

interface MicPlugin {
  start(options: { language: string }): Promise<void>;
  stop(): Promise<void>;
  addListener(event: string, handler: (e: never) => void): Promise<PluginListenerHandle>;
}
const mic = registerPlugin<MicPlugin>('Mic');

/** 끄는 순간부터는 늦게 도착한 소식도 전하지 않습니다. */
const listen = <E>(event: string) => (handler: (e: E) => void) => {
  let on = true;
  const added = mic.addListener(event, ((e: E) => { if (on) handler(e); }) as (e: never) => void);
  return () => {
    on = false;
    void added.then((handle) => handle.remove());
  };
};

export const nativeMic: Dictation = {
  start: ({ language }) => mic.start({ language }),
  stop: () => mic.stop(),
  onPartial: listen('partial'),
  onFinal: listen('final'),
  onState: listen('state'),
};
