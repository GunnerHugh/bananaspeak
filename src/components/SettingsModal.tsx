import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { useFeedback } from './Feedback';
import SettingsPanel from './SettingsPanel';

const DISMISS_PX = 96;

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const { confirm } = useFeedback();
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const start = useRef<number | null>(null);
  const [drag, setDrag] = useState(0);
  const setDirty = useCallback((v: boolean) => { dirty.current = v; }, []);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const close = async () => {
    const ok = !dirty.current || (await confirm({ title: '키를 저장하지 않고 닫을까요?', body: '입력한 API 키가 사라져요.', action: '저장 안 함' }));
    if (ok) dialog.current?.close();
  };

  // 위쪽을 아래로 끌어 닫기. 닫기 버튼과 바깥 영역 누르기도 같은 일을 합니다.
  const release = () => {
    if (start.current === null) return;
    start.current = null;
    setDrag(0);
    if (drag > DISMISS_PX) void close();
  };
  const dragHandlers = {
    onPointerDown: (e: PointerEvent) => {
      if ((e.target as Element).closest('button')) return;
      start.current = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      if (start.current !== null) setDrag(Math.max(0, e.clientY - start.current));
    },
    onPointerUp: release,
    onPointerCancel: () => { start.current = null; setDrag(0); },
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); void close(); }}
      onClick={(e) => { if (e.target === dialog.current) void close(); }}
      aria-labelledby="settings-title"
      style={{ transform: drag ? `translateY(${drag}px)` : undefined }}
      className="mx-auto mb-[var(--kb,0px)] mt-auto max-h-[calc(var(--app-h,100dvh)*.9)] w-full max-w-md overflow-hidden rounded-t-3xl bg-surface p-0 text-ink open:flex open:flex-col"
    >
      <div {...dragHandlers} className="shrink-0 cursor-grab touch-none">
        <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-edge" aria-hidden />
        <div className="grid min-h-14 grid-cols-[3rem_1fr_3rem] items-center px-3">
          <button className="icon-btn" onClick={close} aria-label="설정 닫기">
            <X size={24} aria-hidden />
          </button>
          <h2 id="settings-title" className="text-center text-lg font-extrabold">설정</h2>
        </div>
      </div>
      <div className="pb-safe min-h-0 overflow-y-auto px-5">
        <SettingsPanel onDirty={setDirty} />
      </div>
    </dialog>
  );
}
