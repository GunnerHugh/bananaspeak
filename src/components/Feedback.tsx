import { X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/*
 * 확인 창과 스낵바.
 * - 되돌릴 수 없는 일: 확인 창. 버튼에는 '확인' 대신 실제로 일어날 일을 적습니다.
 * - 되돌릴 수 있는 일: 묻지 않고 바로 하고, 스낵바에 '실행 취소'를 둡니다.
 */
interface ConfirmOptions {
  title: string;
  body: string;
  action: string;
}
interface Snack {
  text: string;
  action?: { label: string; run: () => void };
}

const FeedbackContext = createContext<{
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  snack: (s: Snack | null) => void;
} | null>(null);

function ConfirmDialog({ title, body, action, onResult }: ConfirmOptions & { onResult: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const accepted = useRef(false);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-body"
      onClose={() => onResult(accepted.current)}
      className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-3xl bg-surface p-6 text-ink"
    >
      <h2 id="confirm-title" className="text-xl font-extrabold">{title}</h2>
      <p id="confirm-body" className="mt-2 leading-relaxed text-sub">{body}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button className="btn-line flex-1" onClick={() => ref.current?.close()}>취소</button>
        <button
          className="btn flex-1 bg-coral text-surface"
          onClick={() => {
            accepted.current = true;
            ref.current?.close();
          }}
        >
          {action}
        </button>
      </div>
    </dialog>
  );
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [asking, setAsking] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const [current, setCurrent] = useState<Snack | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setAsking({ ...options, resolve })),
    [],
  );

  // 웹에서는 저절로 사라지는 스낵바를 읽지 못하는 사람이 있어, 직접 닫을 때까지 남겨 둡니다. (Material 3)
  return (
    <FeedbackContext.Provider value={{ confirm, snack: setCurrent }}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[var(--kb,0px)] z-10 mx-auto max-w-md px-4 pb-safe">
        {current && (
          <div className="pointer-events-auto mb-20 flex items-center gap-1 rounded-2xl bg-ink py-1 pl-4 pr-1 text-surface shadow-lg">
            <p className="flex-1 py-2">{current.text}</p>
            {current.action && (
              <button
                className="press min-h-12 shrink-0 px-3 font-bold underline underline-offset-4"
                onClick={() => {
                  current.action?.run();
                  setCurrent(null);
                }}
              >
                {current.action.label}
              </button>
            )}
            <button className="press grid h-12 w-12 shrink-0 place-items-center" onClick={() => setCurrent(null)} aria-label="알림 닫기">
              <X size={20} aria-hidden />
            </button>
          </div>
        )}
      </div>
      {asking && (
        <ConfirmDialog
          {...asking}
          onResult={(ok) => {
            asking.resolve(ok);
            setAsking(null);
          }}
        />
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback must be used inside FeedbackProvider');
  return value;
}
