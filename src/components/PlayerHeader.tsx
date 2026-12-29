import { X } from 'lucide-react';

export default function PlayerHeader({ label, done, total, onClose }: { label: string; done: number; total: number; onClose: () => void }) {
  return (
    <header className="flex min-h-16 shrink-0 items-center gap-2 px-3">
      <button className="icon-btn" onClick={onClose} aria-label="닫기">
        <X size={24} aria-hidden />
      </button>
      <div
        role="progressbar"
        aria-label="진행률"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
        className="h-3 flex-1 overflow-hidden rounded-full bg-ground ring-1 ring-inset ring-edge"
      >
        <div className="h-full rounded-full bg-banana transition-all duration-500" style={{ width: `${Math.max(4, (done / total) * 100)}%` }} />
      </div>
      <span className="min-w-[5.25rem] text-center text-sm font-bold">{label}</span>
    </header>
  );
}
