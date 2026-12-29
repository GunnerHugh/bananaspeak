import { beats, type Beat } from '../lib/rhythm';
import { useStore } from '../store';

const STYLE: Record<Beat['weight'], string> = {
  front: 'text-[0.8em] font-medium text-sub',
  weak: 'font-medium text-sub',
  strong: 'font-extrabold text-ink',
  peak: 'font-extrabold text-banana-deep underline decoration-2 underline-offset-4',
};

/** 영어 문장. '힘주기 표시'가 켜져 있으면 흘릴 앞부분은 작게, 핵심어는 진하게 보입니다. */
export default function Beats({ text, on }: { text: string; on?: boolean }) {
  const { accent } = useStore().state.settings;
  if (!(on ?? accent)) return <span lang="en">{text}</span>;
  return (
    <span lang="en">
      {beats(text).map((b, i) => <span key={i}>{i > 0 && ' '}<span className={STYLE[b.weight]}>{b.text}</span></span>)}
    </span>
  );
}
