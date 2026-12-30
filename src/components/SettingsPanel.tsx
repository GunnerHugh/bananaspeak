import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { KEY_PREFIX } from '../lib/aiTutor';
import { IN_CLAUDE, useHasTutor } from '../lib/claude';
import { backUpBeforeReset } from '../lib/backup';
import { appBackup } from '../lib/native';
import { useStore } from '../store';
import { useFeedback } from './Feedback';
import BackupSetting from './BackupSetting';
import EarSetting from './EarSetting';
import { SwitchRow } from './ui';

const RESET_NOTE = IN_CLAUDE ? '되돌릴 수 없어요.' : appBackup ? "지금 기록은 앱 백업에 '초기화 전'으로 남겨 둘게요." : '되돌릴 수 없으니 필요하면 먼저 파일로 내보내세요.';
const GOALS = [10, 20, 30];

/** 설정 내용. '설정' 탭 화면과 톱니바퀴 시트가 함께 씁니다. */
export default function SettingsPanel({ onDirty }: { onDirty?: (dirty: boolean) => void }) {
  const { state, setSettings, resetProgress } = useStore();
  const { confirm } = useFeedback();
  const { apiKey, quiet, slowVoice, autoVoice, handsFree, autoMic, dailyGoal, dark } = state.settings;
  const [draft, setDraft] = useState(apiKey);
  const [visible, setVisible] = useState(false);
  const [badKey, setBadKey] = useState(false);
  const hasTutor = useHasTutor(apiKey);
  const dirty = draft.trim() !== apiKey;

  useEffect(() => onDirty?.(dirty), [dirty, onDirty]);

  const deleteKey = async () => {
    const ok = await confirm({ title: 'API 키를 삭제할까요?', body: '다시 쓰려면 키를 새로 입력해야 해요. 그동안은 체험 모드로 동작해요.', action: '삭제' });
    if (!ok) return;
    setDraft('');
    setSettings({ apiKey: '' });
  };
  const reset = async () => {
    const ok = await confirm({ title: '학습 기록을 초기화할까요?', body: `진도, 불꽃, 오답노트, 저장한 영상 링크가 모두 지워져요. ${RESET_NOTE}`, action: '초기화' });
    if (!ok) return;
    const saved = await backUpBeforeReset(state).then(() => true, () => false);
    if (saved || (await confirm({ title: '백업하지 못했어요', body: '그래도 초기화하면 지금 기록은 되돌릴 수 없어요.', action: '초기화' }))) resetProgress();
  };

  return (
    <>
      <div className="divide-y divide-line border-y border-line">
        <SwitchRow label="조용한 모드" description="마이크 대신 타이핑하고, 튜터 목소리도 자동으로 나오지 않아요" checked={quiet} onChange={(v) => setSettings({ quiet: v })} />
        <SwitchRow label="튜터 목소리 자동 재생" description="꺼도 스피커 버튼으로 들을 수 있어요" checked={autoVoice} onChange={(v) => setSettings({ autoVoice: v })} />
        <SwitchRow label="튜터 말 천천히 듣기" description="0.8배 속도로 읽어요" checked={slowVoice} onChange={(v) => setSettings({ slowVoice: v })} />
        {!IN_CLAUDE && <SwitchRow label="말할 차례에 마이크 자동으로 켜기" description="마이크 버튼을 누르지 않고 바로 말해요" checked={autoMic} onChange={(v) => setSettings({ autoMic: v })} />}
        <SwitchRow label="말 멈추면 자동으로 보내기" description={handsFree ? '1.8초 조용하면 끝내고 바로 보내요' : '마이크를 다시 눌러 끝내고, 대화에서는 고친 뒤 보내요'} checked={handsFree} onChange={(v) => setSettings({ handsFree: v })} />
        <EarSetting />
        {!IN_CLAUDE && <SwitchRow label="어두운 화면" checked={dark} onChange={(v) => setSettings({ dark: v })} />}
      </div>

      <fieldset className="mt-6">
        <legend className="font-bold">하루 목표</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {GOALS.map((goal) => (
            <button
              key={goal}
              type="button"
              aria-pressed={dailyGoal === goal}
              onClick={() => setSettings({ dailyGoal: goal })}
              className={dailyGoal === goal ? 'btn-main px-2' : 'btn-line px-2'}
            >
              {goal}문장
            </button>
          ))}
        </div>
      </fieldset>

      {IN_CLAUDE ? (
        <section className="mt-6">
          <h2 className="font-bold">AI 튜터</h2>
          <p className="mt-1 text-sm text-sub">
            {hasTutor
              ? '내 Claude 계정으로 답해요. API 키는 필요 없고, 대화한 만큼 Claude 사용량에 포함돼요.'
              : '지금은 Claude를 쓸 수 없어 체험 모드로 동작해요. 자주 하는 패턴 실수만 고쳐줘요.'}
          </p>
        </section>
      ) : (
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          const key = draft.trim();
          setBadKey(key !== '' && !key.startsWith(KEY_PREFIX));
          if (key === '' || key.startsWith(KEY_PREFIX)) setSettings({ apiKey: key });
        }}
      >
        <label htmlFor="api-key" className="font-bold">Claude API 키</label>
        <p id="api-key-help" className="mb-3 mt-1 text-sm text-sub">
          {apiKey ? 'Claude가 답해요. 쓴 만큼 API 요금이 나가요.' : '키가 없으면 체험 모드로 동작해요. 자주 하는 패턴 실수만 고쳐줘요.'}
        </p>
        <div className="flex items-center rounded-2xl border border-edge focus-within:border-ink">
          <input
            id="api-key"
            type={visible ? 'text' : 'password'}
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setBadKey(false); }}
            placeholder="sk-ant-..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby="api-key-help api-key-error"
            aria-invalid={badKey}
            className="h-12 min-w-0 flex-1 rounded-2xl bg-transparent px-4 text-base outline-none"
          />
          <button type="button" className="icon-btn" onClick={() => setVisible(!visible)} aria-label={visible ? '키 숨기기' : '키 보기'}>
            {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
          </button>
        </div>
        <p id="api-key-error" role="alert" className="mt-2 text-sm text-coral empty:hidden">
          {badKey && 'Claude API 키는 sk-ant-로 시작해요. platform.claude.com에서 만든 키를 넣어주세요.'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-main flex-1" disabled={!dirty}>{apiKey && !dirty ? '저장됨' : '저장'}</button>
          {apiKey && <button type="button" className="btn-line" onClick={deleteKey}>키 삭제</button>}
        </div>
        <p className="mt-3 text-sm text-sub">키는 이 브라우저에만 저장되고 Anthropic으로만 전송돼요. 공용 기기에서는 입력하지 마세요.</p>
      </form>
      )}

      {!IN_CLAUDE && <BackupSetting />}

      <button className="press my-6 min-h-12 font-bold text-coral" onClick={reset}>학습 기록 초기화</button>
    </>
  );
}
