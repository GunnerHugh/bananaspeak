import { diffWords, type Op, type Piece } from '../lib/diff';

const STYLE: Record<Op['type'], string> = {
  same: 'text-leaf',
  missing: 'rounded bg-banana-soft px-1 text-banana-deep underline decoration-dashed underline-offset-4',
  extra: 'text-coral line-through decoration-2',
};
const SPOKEN: Record<Op['type'], string> = { same: '', missing: '빠짐: ', extra: '다름: ' };

/** 줄임말 조각은 붙여 쓰고, 낱말 사이에만 빈칸을 둡니다. */
const gap = (glue: boolean, i: number) => (glue || i === 0 ? '' : ' ');

/** 드릴용: 목표 문장 위에 맞은 말, 빠진 말, 다르게 한 말을 한 줄로 보여 줍니다. */
export function DrillDiff({ said, target }: { said: string; target: string }) {
  const { ops } = diffWords(said, target);
  const has = (t: Op['type']) => ops.some((o) => o.type === t);
  return (
    <div>
      <p lang="en" className="text-xl font-bold leading-relaxed">
        {ops.map((o, i) => (
          <span key={i}>
            {gap(o.glue, i)}
            <span className={STYLE[o.type]}>
              {SPOKEN[o.type] && <span lang="ko" className="sr-only">{SPOKEN[o.type]}</span>}
              {o.text}
            </span>
          </span>
        ))}
      </p>
      {(has('missing') || has('extra')) && (
        <p className="mt-2 flex flex-wrap gap-x-3 text-sm font-semibold" aria-hidden>
          <span className="text-leaf">맞음</span>
          {has('missing') && <span className="text-banana-deep underline decoration-dashed underline-offset-4">빠짐</span>}
          {has('extra') && <span className="text-coral line-through">다름</span>}
        </p>
      )}
    </div>
  );
}

function Pieces({ pieces, changed }: { pieces: Piece[]; changed: string }) {
  return (
    <>
      {pieces.map((p, i) => (
        <span key={i}>
          {gap(p.glue, i)}
          <span className={p.ok ? '' : changed}>{p.text}</span>
        </span>
      ))}
    </>
  );
}

/** 교정 카드용: 내 문장에서 지울 말은 취소선, 고친 문장에서 바뀐 말은 강조색 */
export const Before = ({ said, fixed }: { said: string; fixed: string }) => (
  <Pieces pieces={diffWords(said, fixed).said} changed="text-coral line-through decoration-2" />
);
export const After = ({ said, fixed }: { said: string; fixed: string }) => (
  <Pieces pieces={diffWords(said, fixed).target} changed="rounded bg-mint px-1 font-extrabold text-banana-on" />
);
