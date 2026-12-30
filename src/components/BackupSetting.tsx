import { ClipboardPaste, Download, History, Smartphone, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { absorb, exportFile, hasProgress, pack, unpack } from '../lib/backup';
import { IOS } from '../lib/ear';
import { appBackup, IN_APP } from '../lib/native';
import { useStore } from '../store';
import type { AppState } from '../types';

interface Notice {
  text: string;
  bad?: boolean;
  /** 되돌릴 때 쓸, 가져오기 전 기록 */
  before?: AppState;
}
const NOT_OURS = '바나나스픽 기록이 아니에요.';
const dayText = (day: string) => day.replace(/^(\d+)-0?(\d+)-0?(\d+)/, '$1년 $2월 $3일').replace('-reset', ' 초기화 전');

/** 기록 내보내기, 가져오기, 사파리에서 앱으로 옮기기 */
export default function BackupSetting() {
  const { state, setAll } = useStore();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [days, setDays] = useState<string[] | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const take = (text: string, wrong: string) => {
    const theirs = unpack(text);
    if (!theirs) return setNotice({ text: wrong, bad: true });
    setAll(absorb(state, theirs));
    setNotice({ text: `끝낸 레슨 ${theirs.completedDays.length}개, 오답노트 ${theirs.cards.length}장을 지금 기록과 합쳤어요.`, before: state });
  };
  const attempt = (work: () => Promise<void>, failed: string) => {
    setNotice(null);
    work().catch(() => setNotice({ text: failed, bad: true }));
  };

  const save = () => attempt(async () => {
    if (await exportFile(state, IOS)) setNotice({ text: '파일로 내보냈어요.' });
  }, '내보내지 못했어요. 다시 눌러 주세요.');
  const open = (file: File) => attempt(async () => take(await file.text(), `${NOT_OURS} 내보낸 .json 파일을 골라 주세요.`), '파일을 읽지 못했어요.');
  const copy = () => attempt(async () => {
    await navigator.clipboard.writeText(pack(state));
    setNotice({ text: "복사했어요. 이제 바나나스픽 앱의 설정에서 '사파리 기록 붙여넣기'를 누르세요." });
  }, '복사하지 못했어요. 파일로 내보낸 뒤 앱에서 가져와 주세요.');
  const paste = () => attempt(async () => take(await appBackup!.paste(), "복사한 기록이 없어요. 사파리에서 바나나스픽 설정의 '아이폰 앱으로 옮기기'를 먼저 누르세요."), '붙여넣지 못했어요. 다시 눌러 주세요.');
  const showDays = () => attempt(async () => setDays(days ? null : await appBackup!.days()), '백업 목록을 열지 못했어요.');
  const restore = (day: string) => attempt(async () => take(await appBackup!.read(day), '이 백업은 읽을 수 없어요. 다른 날짜를 골라 주세요.'), '백업을 읽지 못했어요.');

  const row = 'btn-line w-full justify-start';
  return (
    <section className="mt-6" aria-labelledby="backup-title">
      <h2 id="backup-title" className="font-bold">학습 기록 백업</h2>
      <p className="mt-1 text-sm text-sub">
        {appBackup && '기록은 앱에 날마다 자동으로 저장돼요. '}
        가져온 기록은 지금 기록과 합쳐져요. API 키는 백업과 파일에 들어가지 않아요.
      </p>
      <div className="mt-3 grid gap-2">
        {appBackup && (
          <button type="button" className={row} onClick={paste}><ClipboardPaste size={18} className="shrink-0" aria-hidden /> 사파리 기록 붙여넣기</button>
        )}
        {!IN_APP && IOS && hasProgress(state) && (
          <button type="button" className={row} onClick={copy}><Smartphone size={18} className="shrink-0" aria-hidden /> 아이폰 앱으로 옮기기</button>
        )}
        {/* 예전 앱 코드에는 내보내는 통로가 없습니다. */}
        {(!IN_APP || appBackup) && (
          <button type="button" className={row} onClick={save}><Upload size={18} className="shrink-0" aria-hidden /> 파일로 내보내기</button>
        )}
        <button type="button" className={row} onClick={() => picker.current?.click()}><Download size={18} className="shrink-0" aria-hidden /> 파일에서 가져오기</button>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="기록 파일"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ''; // 같은 파일을 다시 골라도 동작하도록
            if (file) open(file);
          }}
        />
        {appBackup && (
          <button type="button" className={row} onClick={showDays} aria-expanded={days !== null}><History size={18} className="shrink-0" aria-hidden /> 지난 백업에서 되돌리기</button>
        )}
        {days && (
          <ul className="grid gap-2 pl-4">
            {days.length === 0 && <li className="text-sm text-sub">아직 백업이 없어요. 첫 레슨을 시작하면 생겨요.</li>}
            {days.map((day) => (
              <li key={day}><button type="button" className={row} onClick={() => restore(day)}>{dayText(day)} 기록 합치기</button></li>
            ))}
          </ul>
        )}
      </div>
      <div role="status" className="mt-3 empty:hidden">
        {notice && (
          <div className={`rounded-2xl p-3 text-sm leading-relaxed ${notice.bad ? 'border border-line text-coral' : 'bg-banana-soft'}`}>
            {notice.text}
            {notice.before && (
              <button
                type="button"
                className="press block min-h-12 font-bold underline underline-offset-4"
                onClick={() => { setAll(notice.before!); setNotice({ text: '가져오기 전으로 되돌렸어요.' }); }}
              >
                실행 취소
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
