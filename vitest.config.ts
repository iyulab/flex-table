import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { readFileSync } from 'node:fs';

/** `/slow-font.ttf?ms=<n>` — a web font that arrives late, as on a first visit over a slow line. */
const slowFont = {
  name: 'slow-font',
  configureServer(server: { middlewares: { use(path: string, handler: (req: { url?: string }, res: { setHeader(k: string, v: string): void; end(body: Uint8Array): void }) => void): void } }) {
    server.middlewares.use('/slow-font.ttf', (req, res) => {
      const ms = Number(new URL(req.url ?? '/', 'http://localhost').searchParams.get('ms') ?? 0);
      setTimeout(() => {
        res.setHeader('Content-Type', 'font/ttf');
        res.end(readFileSync(new URL('./tests/browser/fixtures/wide.ttf', import.meta.url)));
      }, ms);
    });
  },
};

// - unit:    src/**/*.test.ts. jsdom 에서 돈다.
// - browser: **jsdom 이 원리적으로 볼 수 없는 것**을 측정한다.
//
// ⚠browser 프로젝트가 왜 필요했는가: 이 컴포넌트는 가로 가상 스크롤 때문에 셀을
// 전부 `position: absolute` 로 놓고, 어느 셀이 어디에 오는지를 스스로 계산한다.
// 그런데 jsdom 은 레이아웃을 계산하지 않아 `getBoundingClientRect()` 가 전부 0 이다
// ⇒ ***이 패키지의 핵심 메커니즘이 유닛 테스트의 시야 밖에 있다.***
//
// 실제로 그 공백에서 결함이 나왔다: 오른쪽 고정 열이 뷰포트가 아니라
// 스크롤 내용에 붙어 한 번도 보이지 않았고, 게다가 스크롤할 때마다 스크롤 가능 폭이
// 늘어나 스크롤바가 자기 끝에 닿지 못했다. 유닛 테스트 둘이 그 자리를 «초록으로»
// 지키고 있었는데, 둘 다 배치가 아니라 **어떤 CSS 프로퍼티가 emit 되는가**를 단언하고
// 있었기 때문이다. emit 되는 문자열은 배치가 아니다.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          environment: 'jsdom',
        },
      },
      {
        plugins: [slowFont],
        test: {
          name: 'browser',
          // 직렬 — 파일마다 브라우저 페이지가 함께 뜨면 여유 메모리가 바닥나 시험이 «timed out waiting for click»·
          // «Failed to fetch dynamically imported module» 로 비결정적으로 죽는다(메모리가 적은 기계에서 병렬은 여유를 바닥까지 끌어내렸다).
          fileParallelism: false,
          include: ['tests/browser/**/*.test.ts'],
          browser: {
            enabled: true,
            // 실제 스크롤바로 — headless 기본(`--hide-scrollbars`)은 스크롤바 폭이 0 이라 «스크롤바가 폭을 먹는» 결함을 못 본다.
            provider: playwright({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] }, contextOptions: { viewport: { width: 1600, height: 1200 } } }),
            // headless 고정 — 헤드 있는 창은 OS 표시 배율에 물려 얇은 테두리가 장치 픽셀로 스냅된다(components 설정 주석 참조).
            instances: [{ browser: 'chromium', headless: true }],
            viewport: { width: 1280, height: 900 },
          },
          // 고정 포트 이유는 packages/components/vitest.config.ts 참조.
          // 41501~41505 는 형제 패키지가 쓰고 있다.
          api: { host: '127.0.0.1', port: 41506 },
          isolate: true,
        },
      },
      {
        plugins: [slowFont],
        // WebKit 표본 — 엔진 차이가 알려진 축(키보드 · 편집 초점 · 선택 · 글꼴 도착)만. 편집 루프(`npm test`)가 아니라 게시 전 전체 검증에서
        // `npm run test:webkit` 으로 돈다. 대상 밖: 클립보드(시험이 Chromium 의 copy · paste 이벤트 경로를 단언한다 — Safari 는 선택 없이
        // copy 를 내지 않아 다른 경로를 탄다) · 날짜 편집기(headless WebKit 프레임에서 달력 입력 클릭이 «보이게 스크롤» 에서 멈춘다) · IME(CDP).
        test: {
          name: 'webkit',
          include: ['keyboard', 'editor-focus-once', 'edit-follows-row', 'selection-color', 'rtl-grid', 'rtl-grid-gestures', 'column-auto-width'].map((name) => `tests/browser/${name}.browser.test.ts`),
          browser: {
            enabled: true,
            provider: playwright({ contextOptions: { viewport: { width: 1600, height: 1200 } } }),
            instances: [{ browser: 'webkit', headless: true }],
            viewport: { width: 1280, height: 900 },
          },
          api: { host: '127.0.0.1', port: 41513 },
          isolate: true,
          fileParallelism: false,
        },
      },
    ],
  },
});
