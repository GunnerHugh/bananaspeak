/* 레슨별 비유 그림 (curriculum.json의 metaphor) */
const INK = '#1f1c14';
const YEL = '#ffd52e';
const MUTE = '#c9b56a';

const Label = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="13" fontWeight="600" fill={INK}>{children}</text>
);
const Person = ({ x, y, lean = 0 }: { x: number; y: number; lean?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${lean})`}>
    <circle cy="-56" r="13" fill={INK} />
    <path d="M-17 0v-20a17 17 0 0 1 34 0V0z" fill={INK} />
  </g>
);
const Ground = () => <path d="M20 140h280" stroke={INK} strokeWidth="3" strokeLinecap="round" />;

const scenes: Record<number, JSX.Element> = {
  // 지갑 속 영수증
  1: (
    <>
      <path d="M118 18h84v92h-84z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M132 58h56M132 70h36" stroke={MUTE} strokeWidth="3" strokeLinecap="round" />
      <Label x={160} y={44}>계산 끝!</Label>
      <rect x="80" y="82" width="160" height="70" rx="12" fill={INK} />
      <path d="M206 104h40v28h-40a14 14 0 0 1 0-28z" fill={YEL} stroke={INK} strokeWidth="2.5" />
      <circle cx="210" cy="118" r="4" fill={INK} />
    </>
  ),
  // 떡볶이 냄새에 끌려가기
  2: (
    <>
      <Ground />
      <Person x={84} y={138} lean={16} />
      <path d="M206 78c-24-26-46 8-70-14M200 98c-20-14-38 8-60-6" fill="none" stroke={MUTE} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M208 104h76c0 22-16 34-38 34s-38-12-38-34z" fill={INK} />
      <path d="M214 102c0-10 14-12 18-6 4-10 20-10 24 0 6-6 20-4 20 6z" fill="#e4572e" />
      <path d="M232 76c-6-10 6-14 0-24M250 74c-6-10 6-14 0-24M268 76c-6-10 6-14 0-24" fill="none" stroke={MUTE} strokeWidth="3" strokeLinecap="round" />
      <Label x={84} y={162}>나</Label>
      <Label x={246} y={162}>왠지 끌리는 쪽</Label>
    </>
  ),
  // 상상 채널
  3: (
    <>
      <path d="M130 12l26 22 26-22" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="56" y="34" width="208" height="122" rx="18" fill={INK} />
      <rect x="70" y="48" width="138" height="94" rx="12" fill={YEL} />
      <path d="M82 124h114" stroke={INK} strokeWidth="2.5" strokeDasharray="6 6" />
      <Label x={139} y={78}>상상 채널</Label>
      <Label x={139} y={104}>놓쳤을 거야</Label>
      <circle cx="236" cy="74" r="12" fill="#fff" />
      <path d="M236 74l7-8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M226 106h20M226 116h20M226 126h20" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // 빛바랜 폴라로이드
  4: (
    <>
      <g transform="rotate(-7 92 82)">
        <rect x="44" y="18" width="96" height="118" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <rect x="54" y="28" width="76" height="76" fill={YEL} opacity=".7" />
        <g opacity=".55"><Person x={92} y={104} /></g>
        <Label x={92} y={125}>그땐 그랬지</Label>
      </g>
      <path d="M180 26v36M180 98v36" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M170 74l20 12M170 88l20-12" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M210 140h84" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <Person x={252} y={138} />
      <Label x={252} y={162}>지금은 아님</Label>
    </>
  ),
  // 적혀 있는 일정
  5: (
    <>
      <Ground />
      <Person x={66} y={138} />
      <path d="M77 114l57-30" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M148 18h138v96l-22 18H148z" fill={YEL} />
      <path d="M286 114h-22v18z" fill={MUTE} />
      <Label x={216} y={44}>오늘 일정</Label>
      <path d="M164 56h106" stroke={INK} strokeWidth="2" />
      <Label x={216} y={82}>6:00 만나기</Label>
      <Label x={216} y={106}>오늘까지 끝내기</Label>
      <Label x={66} y={162}>나</Label>
    </>
  ),
  // 선 긋기
  6: (
    <>
      <Ground />
      <Person x={68} y={138} />
      <path d="M79 116l35-40" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M106 54q12-6 20 4M102 42q18-10 32 6" fill="none" stroke={MUTE} strokeWidth="3" strokeLinecap="round" />
      <path d="M156 22v116" stroke={YEL} strokeWidth="9" strokeLinecap="round" />
      <path d="M206 116a24 24 0 0 1-8-46 30 30 0 0 1 54-20 26 26 0 0 1 40 26 21 21 0 0 1-8 40z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeDasharray="7 6" />
      <Label x={242} y={90}>큰일 났다?!</Label>
      <Label x={68} y={162}>에이, 아니야</Label>
      <Label x={242} y={162}>과한 걱정</Label>
    </>
  ),
  // 조수석에서 건네는 팁
  7: (
    <>
      <path d="M20 152h280" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="136" cy="70" r="13" fill={INK} />
      <path d="M118 112v-10a18 18 0 0 1 36 0v10z" fill={INK} />
      <circle cx="196" cy="70" r="13" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M178 112v-10a18 18 0 0 1 36 0v10z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M222 104l12-20" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M240 106l-16-40" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M58 104h196c26 4 34 14 34 34H44c0-18 2-30 14-34z" fill={YEL} stroke={INK} strokeWidth="2.5" />
      <circle cx="96" cy="140" r="15" fill={INK} /><circle cx="238" cy="140" r="15" fill={INK} />
      <circle cx="96" cy="140" r="5" fill="#fff" /><circle cx="238" cy="140" r="5" fill="#fff" />
      <path d="M34 10h100a12 12 0 0 1 12 12v12a12 12 0 0 1-12 12h-4l4 9-18-9H34a12 12 0 0 1-12-12V22a12 12 0 0 1 12-12z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <Label x={84} y={33}>나라면 말이야</Label>
      <Label x={136} y={126}>나</Label>
      <Label x={196} y={126}>너 (운전석)</Label>
    </>
  ),
};

export default function Scene({ day, label }: { day: number; label: string }) {
  return (
    <svg viewBox="0 0 320 172" role="img" aria-label={label} className="w-full">
      {scenes[day]}
    </svg>
  );
}
