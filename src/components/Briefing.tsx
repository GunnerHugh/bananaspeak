import { ExternalLink, Video } from 'lucide-react';
import { useState } from 'react';
import { IN_CLAUDE } from '../lib/claude';
import { toEmbedUrl } from '../lib/youtube';
import { useStore } from '../store';
import type { Lesson } from '../types';
import Scene from './Scene';
import { SpeakButton } from './ui';

function VideoSlot({ lesson }: { lesson: Lesson }) {
  const { state, setVideo } = useStore();
  const url = state.videos[lesson.day] ?? lesson.briefing.youtube_clip_url;
  const embed = toEmbedUrl(url);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(url);
  const [error, setError] = useState(false);

  if (editing)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim() && !toEmbedUrl(draft)) return setError(true);
          setVideo(lesson.day, draft.trim());
          setEditing(false);
        }}
      >
        <label htmlFor="video-url" className="font-bold">YouTube 링크</label>
        <div className="mt-2 flex gap-2">
          <input
            id="video-url"
            type="url"
            autoFocus
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setError(false); }}
            placeholder="https://youtu.be/..."
            aria-invalid={error}
            className="h-12 min-w-0 flex-1 rounded-2xl border border-edge bg-transparent px-4 text-base"
          />
          <button className="btn-main">저장</button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-coral">YouTube 영상 링크가 아니에요. 주소를 다시 확인해 주세요.</p>}
      </form>
    );

  if (!embed)
    return (
      <button className="btn-line w-full" onClick={() => setEditing(true)}>
        <Video size={20} aria-hidden /> 참고할 YouTube 영상 추가
      </button>
    );

  return (
    <div>
      {!IN_CLAUDE && <iframe
        src={embed}
        title={`${lesson.target_pattern} 참고 영상`}
        className="aspect-video w-full rounded-2xl bg-ground"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
      />}
      <div className="flex justify-between text-sm font-bold">
        <a href={url} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-1">
          YouTube에서 열기 <ExternalLink size={15} aria-hidden />
        </a>
        <button className="min-h-12 font-bold text-sub" onClick={() => setEditing(true)}>링크 바꾸기</button>
      </div>
    </div>
  );
}

export default function Briefing({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const { briefing } = lesson;
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{lesson.target_pattern}</h1>
        <p className="mt-1 text-lg">{lesson.title}</p>
        <div className="theme-light mt-4 rounded-3xl bg-banana-soft p-5 text-ink">
          <Scene day={lesson.day} label={briefing.metaphor} />
          <p className="mt-3 text-center font-bold leading-relaxed">{briefing.metaphor}</p>
        </div>
        <p className="mt-5 text-[1.0625rem] leading-relaxed">{briefing.core_feeling}</p>
        <ul className="card my-5 divide-y divide-line py-0">
          {briefing.examples.map((ex) => (
            <li key={ex.en} className="flex items-center gap-3 py-3">
              <div className="flex-1">
                <p lang="en" className="text-lg font-bold">{ex.en}</p>
                <p className="text-sub">{ex.ko}</p>
                <p className="mt-1.5 text-[0.9375rem] leading-relaxed">{ex.tip}</p>
              </div>
              <SpeakButton text={ex.en} />
            </li>
          ))}
        </ul>
        <VideoSlot lesson={lesson} />
      </div>
      <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
        <button className="btn-main mb-3 w-full" onClick={onNext}>느낌 왔어요, 말해볼래요</button>
      </div>
    </>
  );
}
