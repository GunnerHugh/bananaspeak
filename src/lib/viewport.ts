/*
 * 화면을 '지금 보이는 영역'에 맞춥니다.
 * 아이폰 사파리는 키보드가 떠도 화면 높이를 줄이지 않고 페이지를 통째로 밀어 올려서,
 * 음성 입력으로 글자가 늘 때마다 화면이 출렁입니다.
 */

export interface View { height: number; top: number; keyboard: number }

export function measure(page: number, visible: { height: number; offsetTop: number }): View {
  const height = Math.round(visible.height);
  // iOS 26은 키보드를 닫은 뒤에도 offsetTop이 남을 때가 있어, 가려진 높이보다 크면 버립니다.
  const top = Math.round(Math.min(Math.max(0, visible.offsetTop), Math.max(0, page - height)));
  return { height, top, keyboard: Math.max(0, Math.round(page - height - top)) };
}

export function followViewport() {
  const view = window.visualViewport;
  if (!view) return;
  const root = document.documentElement;
  const update = () => {
    if (view.scale > 1.01) return; // 손쉬운 사용의 확대를 쓰는 중
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
    const { height, top, keyboard } = measure(window.innerHeight, view);
    root.style.setProperty('--app-h', `${height}px`);
    root.style.setProperty('--app-top', `${top}px`);
    root.style.setProperty('--kb', `${keyboard}px`);
    root.toggleAttribute('data-keyboard', height < window.innerHeight - 120);
  };
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update);
  window.addEventListener('scroll', update, { passive: true });
  // 키보드가 닫힌 뒤 마지막 알림이 빠지는 경우가 있습니다.
  document.addEventListener('focusout', () => setTimeout(update, 350));
  update();
}
