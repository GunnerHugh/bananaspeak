/** 유튜브 링크를 임베드 주소로 변환. 유튜브 링크가 아니면 null */
export function toEmbedUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, '');
  let id: string | null | undefined;
  if (host === 'youtu.be') id = url.pathname.slice(1);
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
    id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const start = parseInt(url.searchParams.get('t') ?? url.searchParams.get('start') ?? '', 10);
  return `https://www.youtube-nocookie.com/embed/${id}?playsinline=1${start > 0 ? `&start=${start}` : ''}`;
}
