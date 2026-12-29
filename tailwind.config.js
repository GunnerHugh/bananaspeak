const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // 실제 값은 src/index.css에 있고, 시스템의 라이트/다크/고대비 설정에 따라 바뀝니다.
      colors: {
        page: token('page'),
        surface: token('surface'),
        ground: token('ground'),
        ink: token('ink'),
        sub: token('sub'),
        line: token('line'),
        edge: token('edge'),
        banana: { DEFAULT: token('banana'), soft: token('banana-soft'), deep: token('banana-deep'), on: token('on-banana') },
        leaf: { DEFAULT: token('leaf'), soft: token('leaf-soft') },
        coral: { DEFAULT: token('coral'), soft: token('coral-soft') },
      },
      fontFamily: {
        sans: ['Pretendard', '-apple-system', 'BlinkMacSystemFont', '"Apple SD Gothic Neo"', '"Noto Sans KR"', '"Malgun Gothic"', 'sans-serif'],
      },
    },
  },
};
