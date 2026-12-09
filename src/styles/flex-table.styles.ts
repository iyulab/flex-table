import { css } from 'lit';

export const flexTableStyles = css`
  /* --- Theme Variables (Light defaults) --- */
  :host {
    /* 글꼴은 색과 같이 components 토큰에서 파생한다 — 시트가 없으면 종전 묶음. */
    --ft-font-family: var(--u-font-base, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
    /* 밀도 스위치 진입점 — components 의 --u-density 를 그대로 읽는다. */
    --ft-font-size: var(--u-density, 14px);

    /* --- 치수·위계 축 (기본값 = 종전 렌더값) ---
       이 표는 가상 스크롤이라 행 높이가 **JS 로 계산된다**(index * rowHeight).
       그래서 --ft-row-height 는 CSS 만으로는 닿지 않고, 컴포넌트가 첫 렌더와
       값이 바뀔 때 판독해 가상화 계산에 넣는다(.ft-density-probe). 그 결과가 rowHeight 프로퍼티의 기본값이다.

       ⚠여백과 행 높이의 관계: 행 높이는 **고정**이고 여백은 그 안에서 글자를
       배치한다. 행 높이를 줄이면서 여백을 그대로 두면 아래가 잘린다
       (padding-block * 2 + 한 줄 높이 <= row-height 를 유지할 것). */
    --ft-row-height: 32px;
    --ft-cell-padding-block: 6px;
    --ft-cell-padding-inline: 12px;
    --ft-header-font-size: var(--ft-font-size);
    --ft-header-font-weight: 600;
    --ft-border-color: var(--u-border-color, #E0E0E0);
    --ft-bg: var(--u-bg-color, #FFFFFF);
    --ft-text-color: var(--u-txt-color, #212121);
    --ft-header-bg: var(--u-bg-color-raised, #FAFAFA);
    --ft-header-hover-bg: var(--u-bg-color-active, #EEEEEE);
    --ft-header-text-color: var(--u-txt-color, #212121);
    --ft-row-even-bg: var(--u-bg-color, #FFFFFF);
    --ft-row-odd-bg: var(--u-bg-color-raised, #FAFAFA);
    --ft-row-hover-bg: var(--u-bg-color-hover, #F5F5F5);
    /* ★홀수 행은 --ft-row-odd-bg(=raised) 위에 앉는다 — 짝수 행과 같은
       --ft-row-hover-bg(=전역 hover) 를 쓰면 다크에서 raised==hover 라 «올려도 아무
       일도 안 일어난다»(소비자 실측). --u-bg-color-raised-hover 는 다크에서
       color-mix 로 새로 계산되고, 라이트에서는 기존 hover 에 별칭된다(components
       light.css) — 두 테마 다 늘 선언돼 있으므로 폴백 리터럴은 시트 미로드 시에만
       쓰인다(다른 토큰들과 같은 관례). */
    --ft-row-odd-hover-bg: var(--u-bg-color-raised-hover, #F5F5F5);
    --ft-active-color: var(--u-primary-color-strong, #1565C0);
    --ft-selection-bg: var(--u-primary-bg-color, #E3F2FD);
    --ft-selection-color: var(--u-selection-color, #1976D2);
    --ft-bool-color: var(--u-primary-color-strong, #1565C0);
    --ft-sort-indicator-color: var(--u-txt-color-weak, #616161);
    --ft-editor-bg: var(--u-input-bg-color, #FFFFFF);
    /* #999 was 2.85 against --ft-bg (#fff); AA needs 4.5. The dark value (#9aa0a6 on
       #1e1e2e = 6.31) was already fine, so this was a light-only defect. #5f6368 is the
       same grey the sort indicator uses, which keeps the palette to one family. */
    --ft-empty-color: var(--u-txt-color-weak, #616161);

    /* 상태 색 — 종전에는 규칙 안에 리터럴로 박혀 있어 소비자가 덮을 경로가 없었고
       테마도 따라오지 않았다(다크에서 라이트용 값 그대로).

       ★**셀 배경은 불투명 면이 아니라 반투명 겹침이다.** 줄무늬(홀/짝 행)와 선택 표시가
       아래에 있고 그것이 비쳐야 "어느 행의 어떤 셀"인지 읽힌다. 그래서 면 토큰
       (--u-*-bg-color)이 아니라 **상태 색에서 알파를 뽑는다** — 부수 효과로 두 테마
       모두에서 성립하므로 아래 다크 블록에 이 셋을 다시 적을 필요가 없다. */
    --ft-invalid-color: var(--u-danger-color-strong, #C62828);
    --ft-invalid-bg: color-mix(in srgb, var(--ft-invalid-color) 8%, transparent);
    --ft-drop-color: var(--u-primary-color-strong, #1565C0);
    --ft-drop-bg: color-mix(in srgb, var(--ft-drop-color) 15%, transparent);
    --ft-find-color: var(--u-warning-color, #FDD835);
    --ft-find-bg: color-mix(in srgb, var(--ft-find-color) 25%, transparent);
    --ft-find-current-bg: color-mix(in srgb, var(--ft-find-color) 50%, transparent);
  }

  /* --- Dark Theme (auto via prefers-color-scheme) ---
     ★**토큰 시트가 로드된 환경에서 아래 두 블록은 아무 일도 하지 않는다** — --u-* 가
     이미 테마별로 다른 값을 가리키므로 base 규칙만으로 두 테마가 성립한다.
     남겨 두는 이유는 **시트가 없는 소비자**다: 그때는 각 var() 의 리터럴 폴백이
     발동하고, 아래 블록이 그 폴백을 다크 값으로 바꿔 준다.
     ⇒ 즉 이 표는 시트 없이도 종전처럼 자체 테마를 갖는다(그것이 이 패키지의 계약이었다). */
  @media (prefers-color-scheme: dark) {
    :host(:not([theme="light"])) {
      --ft-border-color: var(--u-border-color, #E0E0E0);
      --ft-bg: var(--u-bg-color, #FFFFFF);
      --ft-text-color: var(--u-txt-color, #212121);
      --ft-header-bg: var(--u-bg-color-raised, #FAFAFA);
      --ft-header-hover-bg: var(--u-bg-color-active, #EEEEEE);
      --ft-header-text-color: var(--u-txt-color, #212121);
      --ft-row-even-bg: var(--u-bg-color, #FFFFFF);
      --ft-row-odd-bg: var(--u-bg-color-raised, #FAFAFA);
      --ft-row-hover-bg: var(--u-bg-color-hover, #F5F5F5);
      --ft-row-odd-hover-bg: var(--u-bg-color-raised-hover, #F5F5F5);
      --ft-active-color: var(--u-primary-color-strong, #1565C0);
      --ft-selection-bg: var(--u-primary-bg-color, #E3F2FD);
      --ft-selection-color: var(--u-selection-color, #1976D2);
      --ft-bool-color: var(--u-primary-color-strong, #1565C0);
      --ft-sort-indicator-color: var(--u-txt-color-weak, #616161);
      --ft-editor-bg: var(--u-input-bg-color, #FFFFFF);
      --ft-empty-color: var(--u-txt-color-weak, #616161);
    }
  }

  /* --- Force dark via attribute --- */
  :host([theme="dark"]) {
    --ft-border-color: var(--u-border-color, #E0E0E0);
    --ft-bg: var(--u-bg-color, #FFFFFF);
    --ft-text-color: var(--u-txt-color, #212121);
    --ft-header-bg: var(--u-bg-color-raised, #FAFAFA);
    --ft-header-hover-bg: var(--u-bg-color-active, #EEEEEE);
    --ft-header-text-color: var(--u-txt-color, #212121);
    --ft-row-even-bg: var(--u-bg-color, #FFFFFF);
    --ft-row-odd-bg: var(--u-bg-color-raised, #FAFAFA);
    --ft-row-hover-bg: var(--u-bg-color-hover, #F5F5F5);
    --ft-row-odd-hover-bg: var(--u-bg-color-raised-hover, #F5F5F5);
    --ft-active-color: var(--u-primary-color-strong, #1565C0);
    --ft-selection-bg: var(--u-primary-bg-color, #E3F2FD);
    --ft-selection-color: var(--u-selection-color, #1976D2);
    --ft-bool-color: var(--u-primary-color-strong, #1565C0);
    --ft-sort-indicator-color: var(--u-txt-color-weak, #616161);
    --ft-editor-bg: var(--u-input-bg-color, #FFFFFF);
    --ft-empty-color: var(--u-txt-color-weak, #616161);
  }

  /* --- Layout --- */
  /* 아래 display 가 [hidden] 의 UA 규칙을 이긴다 — 숨긴 표가 그려지지 않게(목록 골격이 보이지 않는 뷰에 hidden 을 건다). */
  :host([hidden]) {
    display: none !important;
  }

  /* 호스트는 크기만 받는다(height · flex) — 상자와 스크롤은 섀도 안 base 가 갖는다. 호스트에 준 테두리 · 여백은
     문서의 전역 리셋(Tailwind preflight 류)에 지고, 섀도 안 규칙은 리셋이 닿지 않는다. */
  :host {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-family: var(--ft-font-family);
    font-size: var(--ft-font-size);
    color: var(--ft-text-color);
    outline: none;
  }

  .ft-base {
    position: relative;
    /* 호스트가 flex 열이면 남은 높이를, 소비자가 호스트를 block 으로 바꿨으면 그 높이를 그대로 받는다. */
    flex: 1 1 auto;
    height: 100%;
    min-height: 0;
    min-width: 0;
    overflow: auto;
    box-sizing: border-box;
    background: var(--ft-bg);
    /* 외곽선 — 감싸는 면이 자기 테두리 안에 표를 넣을 때 --ft-outline: none 으로 걷는다(속성은 섀도를 넘어 상속된다). */
    border: var(--ft-outline, 1px solid var(--ft-border-color));
    outline: none; /* 초점 표시는 셀이 한다 — 호스트와 같다 */
  }

  /* 밀도 토큰의 변화를 크기로 드러낸다 — 보이지 않고, 고정 위치라 어디에도 자리를 차지하지 않는다. */
  .ft-density-probe {
    position: fixed;
    inset-block-start: 0;
    inset-inline-start: 0;
    inline-size: var(--u-target-size, 0px);
    block-size: var(--ft-row-height);
    visibility: hidden;
    pointer-events: none;
    contain: strict;
  }

  .ft-header {
    display: block;
    position: sticky;
    top: 0;
    z-index: 3;
  }

  .ft-header-cell {
    position: absolute;
    top: 0;
    /* 머리행은 종전에도 본문보다 상하 2px 넉넉했다 — 그 관계를 유지한다. */
    padding: calc(var(--ft-cell-padding-block) + 2px) var(--ft-cell-padding-inline);
    background: var(--ft-header-bg);
    color: var(--ft-header-text-color);
    font-size: var(--ft-header-font-size);
    font-weight: var(--ft-header-font-weight);
    user-select: none;
    border-bottom: 2px solid var(--ft-border-color);
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the column menu auto-fits or widens the column (keyboard too) */
    white-space: nowrap;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .ft-header-cell.ft-sortable { cursor: pointer; }
  .ft-header-cell.ft-sortable:hover { background: var(--ft-header-hover-bg); }
  /* The header cell the keyboard is on (ArrowUp from the first row) — same ring as the active body cell. */
  .ft-header-cell.ft-header-active {
    outline: 2px solid var(--ft-active-color);
    outline-offset: -2px;
  }

  .ft-header-cell.ft-header-align-center { justify-content: center; }
  .ft-header-cell.ft-header-align-end { justify-content: flex-end; }

  .ft-resize-handle {
    position: absolute;
    inset-inline-end: 0; top: 0; bottom: 0;
    width: 6px;
    cursor: col-resize;
    z-index: 3;
  }

  .ft-resize-handle:hover,
  .ft-resize-handle.ft-resizing {
    background: var(--ft-active-color);
    opacity: 0.3;
  }

  .ft-header-cell.ft-col-dragging {
    opacity: 0.5;
  }

  .ft-drop-indicator {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--ft-active-color);
    pointer-events: none;
    z-index: 5;
    transform: translateX(-1px);
  }

  .ft-row-drop-indicator {
    position: absolute;
    inset-inline-start: 0;
    height: 2px;
    background: var(--ft-active-color);
    pointer-events: none;
    z-index: 5;
    transform: translateY(-1px);
  }

  .ft-fill-handle {
    position: absolute;
    width: 8px;
    height: 8px;
    background: var(--ft-active-color);
    cursor: crosshair;
    z-index: 6;
    border: 1px solid white;
  }

  .ft-fill-preview {
    position: absolute;
    border: 2px dashed var(--ft-active-color);
    pointer-events: none;
    z-index: 4;
    box-sizing: border-box;
  }

  .ft-sort-indicator {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--ft-sort-indicator-color);
  }
  /* The mark is drawn, not written: the direction is said by aria-sort, and a theme can give its own marks. */
  .ft-sort-indicator::before { content: var(--ft-sort-asc-mark, '▲'); }
  .ft-sort-indicator.ft-sort-desc::before { content: var(--ft-sort-desc-mark, '▼'); }

  .ft-sort-order {
    font-size: 10px;
    color: var(--ft-sort-indicator-color);
  }

  .ft-body { position: relative; }

  .ft-frozen-rows {
    display: block;
    position: sticky;
    z-index: 3;
    border-bottom: 2px solid var(--ft-active-color);
    background: var(--ft-bg);
  }

  .ft-row {
    display: block;
    position: absolute;
    inset-inline-start: 0;
  }

  .ft-group-header {
    display: block;
    position: absolute;
    inset-inline-start: 0;
    z-index: 2;
    background: var(--ft-group-header-bg, var(--ft-header-bg));
    border-bottom: 1px solid var(--ft-border-color);
    box-sizing: border-box;
  }
  .ft-group-header-cell {
    position: absolute;
    top: 0;
    display: flex;
    align-items: center;
    gap: 0.5em;
    box-sizing: border-box;
    padding-inline: var(--ft-cell-padding-inline);
    font-weight: var(--ft-header-font-weight);
    color: var(--ft-header-text-color);
    white-space: nowrap;
  }
  .ft-group-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: a text label is also the element's title */
  }
  .ft-group-count { font-weight: 400; opacity: 0.7; font-variant-numeric: tabular-nums; }
  .ft-group-summary { margin-inline-start: auto; font-weight: 400; font-variant-numeric: tabular-nums; }

  .ft-cell {
    position: absolute;
    top: 0;
    padding: var(--ft-cell-padding-block) var(--ft-cell-padding-inline);
    /* 행이 «패딩 + 한 줄» 보다 높으면(테마가 --ft-row-height 를 키운 경우) 내용은 가운데에 선다 — 세로 패딩은
       내용의 시작점이 아니라 하한이다. safe: 셀보다 큰 내용은 위에서 시작한다(잘려도 첫 줄은 보인다). */
    align-content: safe center;
    border-bottom: 1px solid var(--ft-border-color);
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the column menu auto-fits or widens the column; the editor shows the value */
    white-space: nowrap;
    box-sizing: border-box;
    cursor: default;
  }

  .ft-row-even .ft-cell { background: var(--ft-row-even-bg); }
  .ft-row-odd .ft-cell { background: var(--ft-row-odd-bg); }
  .ft-row-even:hover .ft-cell { background: var(--ft-row-hover-bg); }
  .ft-row-odd:hover .ft-cell { background: var(--ft-row-odd-hover-bg); }

  /* mergeRepeated — one surface per run: the row it starts on sets the background, the lines
     inside the run go, and the repeated values stay in the DOM (copy, find and screen readers
     read them) but are not painted. A selected or active cell paints its value again. */
  .ft-row-even .ft-cell.ft-merge-even:not(.ft-invalid), .ft-row-odd .ft-cell.ft-merge-even:not(.ft-invalid) { background: var(--ft-row-even-bg); }
  .ft-row-even .ft-cell.ft-merge-odd:not(.ft-invalid), .ft-row-odd .ft-cell.ft-merge-odd:not(.ft-invalid) { background: var(--ft-row-odd-bg); }
  .ft-cell.ft-merge-open { border-bottom-color: transparent; }
  .ft-cell.ft-merge-continued:not(.ft-active):not(.ft-selected) { color: transparent; }
  .ft-cell.ft-merge-continued:not(.ft-active):not(.ft-selected) > :not(.ft-comment-indicator) { opacity: 0; }

  .ft-cell.ft-active {
    outline: 2px solid var(--ft-active-color);
    outline-offset: -2px;
    z-index: 1;
  }
  /* A row cursor marks the row, not a cell: a tinted line with a bar at its start. */
  :host([cursor='row']) .ft-cell.ft-active { outline: none; }
  :host([cursor='row']) .ft-row { cursor: default; }
  .ft-row-current .ft-cell,
  .ft-row-current .ft-checkbox-cell,
  .ft-row-current .ft-row-num { background: var(--ft-current-row-bg, var(--ft-selection-bg)); }
  .ft-row-current::before {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: 2px;
    z-index: 3;
    background: var(--ft-active-color);
  }

  .ft-cell.ft-selected {
    background: var(--ft-selection-bg) !important;
  }

  .ft-cell.ft-invalid {
    outline: 2px solid var(--ft-invalid-color);
    outline-offset: -2px;
    background: var(--ft-invalid-bg);
  }

  .ft-cell.ft-editing { padding: 0; overflow: visible; }

  .ft-editor {
    width: 100%; height: 100%;
    border: none; outline: none;
    /* 편집기는 셀 위에 겹쳐 뜬다 — 여백이 어긋나면 글자가 튄다. */
    padding: var(--ft-cell-padding-block) var(--ft-cell-padding-inline);
    font: inherit;
    color: var(--ft-text-color);
    background: var(--ft-editor-bg);
    box-sizing: border-box;
  }
  .ft-editor:focus {
    outline: 2px solid var(--ft-active-color);
    outline-offset: -2px;
  }

  .ft-editor-number { text-align: end; }
  /* 숫자 편집기는 text 입력이라(브라우저의 숫자 입력 기본이 안 닿는다) 오른쪽에서 왼쪽으로 쓰는 페이지의 문단 방향을 받으면
     부호가 줄 끝으로 가 «-1234.5» 가 «1234.5-» 로 읽힌다. 입력은 왼쪽에서 오른쪽으로 두고 자리는 그대로 둔다 — 입력의 방향이
     ltr 이면 start 가 왼쪽이고, 이 페이지에서 숫자의 끝 가장자리(end)가 왼쪽이다. */
  :host(:dir(rtl)) .ft-editor-number { direction: ltr; text-align: start; }

  /* 날짜 편집기(u-date-picker) — 텍스트 편집기와 같은 자리·여백·초점선으로 셀을 채운다. 테두리는
     셀의 것이고, 달력은 피커 자신의 팝오버다. */
  u-date-picker.ft-editor {
    display: block;
    padding: 0;
    background: none;
    --u-date-picker-display: block;
    --u-date-picker-width: 100%;
  }
  u-date-picker.ft-editor:focus { outline: none; }
  u-date-picker.ft-editor:focus-within {
    outline: 2px solid var(--ft-active-color);
    outline-offset: -2px;
  }
  u-date-picker.ft-editor::part(field) { height: 100%; }
  u-date-picker.ft-editor::part(container) {
    height: 100%;
    min-height: 0;
    border: none;
    border-radius: 0;
    box-shadow: none;
    background: var(--ft-editor-bg);
    padding: var(--ft-cell-padding-block) var(--ft-cell-padding-inline);
  }
  u-date-picker.ft-editor::part(input) {
    font: inherit;
    color: var(--ft-text-color);
  }

  select.ft-editor {
    cursor: pointer;
    padding: 4px 6px;
    appearance: auto;
  }

  .ft-autocomplete-dropdown {
    position: absolute;
    top: 100%;
    inset-inline-start: 0;
    z-index: 100;
    min-width: 100%;
    max-height: 180px;
    overflow-y: auto;
    background: var(--ft-editor-bg, #fff);
    border: 1px solid var(--ft-active-color);
    border-top: none;
    box-shadow: 0 4px 8px rgba(0,0,0,0.12);
  }

  .ft-autocomplete-item {
    padding: 4px 8px;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the list sizes to its longest candidate; this is a fallback */
    font-size: var(--ft-font-size, 14px);
    color: var(--ft-text-color);
  }

  .ft-autocomplete-item:hover,
  .ft-autocomplete-item.ft-autocomplete-active {
    background: var(--ft-selection-bg);
    color: var(--ft-active-color);
  }

  .ft-cell.ft-type-number { font-variant-numeric: tabular-nums; }

  /* 셀 정렬은 열의 실효 정렬(align, 없으면 type 기본값)에서 온다 — 논리값이라 RTL 에서 뒤집힌다. */
  .ft-cell.ft-align-center { text-align: center; }
  .ft-cell.ft-align-end { text-align: end; }
  .ft-bool { color: var(--ft-bool-color); }
  /* 숫자 서식 섹션의 색([Red] · [Green] · [Blue] · [Yellow]) — 테마 상태 색으로 */
  .ft-format-tone[data-tone='danger'] { color: var(--u-danger-color-strong, #C62828); }
  .ft-format-tone[data-tone='success'] { color: var(--u-success-color-strong, #1B5E20); }
  .ft-format-tone[data-tone='info'] { color: var(--u-info-color-strong, #1565C0); }
  .ft-format-tone[data-tone='warning'] { color: var(--u-warning-color-strong, #8A4A00); }

  /* 빈 상태 · 오류 문구는 표(호스트)의 보이는 폭에 서서 가로로 굴려도 그 자리에 머문다 — 머리글이 넓은 표에서 오른쪽으로 굴린 채
     결과가 비면 문구가 화면 밖에 있었다. 블록이라 폭은 이미 보이는 폭이다. */
  /* 카드 목록 — layout cards 또는 표가 맞지 않는 자리의 auto. 카드 사이는 선 하나. 가상 스크롤 대신 화면 밖 카드를 그리지 않는다. */
  .ft-cards {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ft-card-group {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 0.5em;
    padding: var(--ft-cell-padding-block) var(--ft-cell-padding-inline);
    background: var(--ft-group-header-bg, var(--ft-header-bg));
    border-bottom: 1px solid var(--ft-border-color);
    font-weight: var(--ft-header-font-weight);
    color: var(--ft-header-text-color);
  }
  .ft-card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px;
    border-bottom: 1px solid var(--ft-border-color);
    cursor: pointer;
    content-visibility: auto;
    contain-intrinsic-size: auto 72px;
  }
  .ft-card:last-child {
    border-bottom: none;
  }
  .ft-card:hover {
    background: var(--ft-row-hover-bg);
  }
  .ft-card-selected {
    background: var(--ft-selection-bg);
  }
  .ft-card:focus {
    outline: none;
  }
  .ft-card:focus-visible {
    outline: 2px solid var(--ft-active-color);
    outline-offset: -2px;
  }
  /* 카드의 선택 상자 — 그리드 칸의 누름 자리(칸 전체)가 아니라 24px 자리. 제목 줄 높이에 맞춰 위에 선다. */
  .ft-card .ft-card-check {
    flex: 0 0 auto;
    align-self: flex-start;
    margin-inline: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: max(24px, var(--u-target-size, 0px));
    min-block-size: max(24px, var(--u-target-size, 0px));
    margin-block: -2px 0;
    cursor: pointer;
  }
  .ft-card-body {
    flex: 1 1 auto;
    min-width: 0;
  }
  .ft-card-title {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .ft-card-fields {
    margin: 4px 0 0;
    display: grid;
    gap: 2px;
  }
  .ft-card-field {
    display: flex;
    gap: 8px;
    min-width: 0;
  }
  .ft-card-field dt {
    flex: 0 0 auto;
    max-width: 45%;
    color: var(--ft-empty-color);
  }
  .ft-card-field dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .ft-empty {
    position: sticky;
    inset-inline-start: 0;
    padding: 24px;
    text-align: center;
    color: var(--ft-empty-color);
  }

  .ft-empty-own {
    padding: 0;
    text-align: start;
    color: inherit;
  }

  .ft-error {
    color: var(--ft-invalid-color);
  }

  .ft-has-comment {
    position: relative;
  }

  .ft-comment-indicator {
    position: absolute;
    top: 0;
    inset-inline-end: 0;
    width: 0;
    height: 0;
    border-style: solid;
    border-block-start-width: 0;
    border-inline-end-width: 7px;
    border-block-end-width: 7px;
    border-inline-start-width: 0;
    border-color: transparent;
    border-inline-end-color: #f59e0b;
    pointer-events: none;
    z-index: 1;
  }

  .ft-import-overlay {
    position: absolute;
    inset: 0;
    z-index: 100;
    background: var(--ft-drop-bg);
    border: 2px dashed var(--ft-drop-color);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 500;
    color: var(--ft-drop-color);
    pointer-events: none;
    border-radius: 4px;
  }

  .ft-loading-overlay {
    position: absolute;
    inset: 0;
    z-index: 90;
    background: rgba(255, 255, 255, 0.5);
    pointer-events: none;
  }

  @media (prefers-color-scheme: dark) {
    :host(:not([theme="light"])) .ft-loading-overlay {
      background: rgba(30, 30, 30, 0.5);
    }
  }

  :host([theme="dark"]) .ft-loading-overlay {
    background: rgba(30, 30, 30, 0.5);
  }

  .ft-row-num-header,
  .ft-row-num {
    position: absolute;
    top: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-sort-indicator-color);
    font-size: 12px;
    padding: 6px 4px;
    box-sizing: border-box;
    user-select: none;
  }

  .ft-row-num-header {
    background: var(--ft-header-bg);
    font-weight: 600;
    border-bottom: 2px solid var(--ft-border-color);
    padding: 8px 4px;
  }

  .ft-row-num {
    border-bottom: 1px solid var(--ft-border-color);
    cursor: pointer;
    background: var(--ft-row-even-bg);
  }

  .ft-row-odd .ft-row-num { background: var(--ft-row-odd-bg); }
  .ft-row-even:hover .ft-row-num { background: var(--ft-row-hover-bg); }
  .ft-row-odd:hover .ft-row-num { background: var(--ft-row-odd-hover-bg); }

  .ft-row-num:hover {
    background: var(--ft-header-hover-bg);
  }

  /* --- Pinned Columns --- */

  .ft-pinned {
    background: var(--ft-bg);
  }

  .ft-header-cell.ft-pinned {
    background: var(--ft-header-bg);
  }

  .ft-row-even .ft-cell.ft-pinned { background: var(--ft-row-even-bg); }
  .ft-row-odd .ft-cell.ft-pinned { background: var(--ft-row-odd-bg); }
  .ft-row-even:hover .ft-cell.ft-pinned { background: var(--ft-row-hover-bg); }
  .ft-row-odd:hover .ft-cell.ft-pinned { background: var(--ft-row-odd-hover-bg); }
  .ft-cell.ft-pinned.ft-selected { background: var(--ft-selection-bg) !important; }

  /* --- Filter UI --- */

  /* 열 메뉴 버튼 — 필터·숨기기·폭 조절이 모두 여기서 열린다. 24px 은 WCAG 2.2 SC 2.5.8 하한이고,
     6px 리사이즈 핸들의 «등가 수단» 이 이 버튼의 메뉴다. */
  .ft-column-menu-btn {
    all: unset;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    /* 호스트 하한(--u-target-size)이 있으면 그 값 — 미설정이면 24px. */
    inline-size: max(24px, var(--u-target-size, 0px));
    block-size: max(24px, var(--u-target-size, 0px));
    margin-inline-start: auto;
    flex-shrink: 0;
    border-radius: 4px;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    color: var(--ft-sort-indicator-color);
    opacity: 0.7;
  }

  .ft-column-menu-btn:hover,
  .ft-column-menu-btn[aria-expanded="true"] {
    opacity: 1;
    background: var(--ft-header-hover-bg);
  }

  /* 열 설명(description) 아이콘 — 라벨 옆. 모양은 폼의 힌트(u-field)와 같은 «원 안의 i». 눌러 열 수 있어야(탭) 하므로 메뉴 버튼과 같은 24px 하한. */
  .ft-header-hint {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: max(24px, var(--u-target-size, 0px));
    block-size: max(24px, var(--u-target-size, 0px));
    flex-shrink: 0;
    margin-inline-start: -4px;
    color: var(--ft-sort-indicator-color);
    opacity: 0.7;
    cursor: help;
  }

  .ft-header-hint:hover { opacity: 1; }

  /* 설명 툴팁 — 표 밖(fixed)에 띄운다. 머리 칸의 overflow 에 잘리지 않고, 포인터를 받지 않아 아래 칸의 클릭을 가리지 않는다. */
  .ft-header-tooltip {
    box-sizing: border-box;
    max-inline-size: min(320px, calc(100vw - 8px));
    padding: 6px 10px;
    border-radius: var(--u-radius-md, 4px);
    background: var(--u-tooltip-bg-color, rgba(0, 0, 0, 0.75));
    color: var(--u-tooltip-txt-color, #FFFFFF);
    font-size: var(--ft-header-font-size);
    font-weight: normal;
    line-height: 1.4;
    white-space: normal;
    overflow-wrap: anywhere;
    box-shadow: var(--u-shadow-xl, 0 6px 18px rgba(0, 0, 0, 0.24), 0 2px 6px rgba(0, 0, 0, 0.08));
    pointer-events: none;
  }

  .ft-column-menu-btn:focus-visible {
    opacity: 1;
    outline: 2px solid var(--ft-active-color);
    outline-offset: -2px;
  }

  .ft-column-menu-btn.ft-filter-active {
    color: var(--ft-active-color);
    opacity: 1;
  }

  /* 표 밖에 띄운다 — 자리는 머리 칸에 맞춰 스크립트가 정한다(_adjustFilterDropdown). 표의 스크롤 영역에 잘리지 않는다. */
  .ft-filter-dropdown {
    position: fixed;
    min-width: 200px;
    background: var(--ft-bg);
    border: 1px solid var(--ft-border-color);
    border-radius: 4px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    padding: 8px;
    z-index: var(--u-layer-floating, 1000);
    box-sizing: border-box;
  }

  .ft-filter-input {
    width: 100%;
    /* 호스트 하한(--u-target-size, 미설정 = 0) — 아래 필터·찾기 패널의 입력·버튼도 같다. */
    min-height: var(--u-target-size, 0px);
    padding: 4px 8px;
    font: inherit;
    font-size: 13px;
    border: 1px solid var(--ft-border-color);
    border-radius: 3px;
    color: var(--ft-text-color);
    background: var(--ft-editor-bg);
    box-sizing: border-box;
  }

  .ft-filter-input:focus {
    outline: 1px solid var(--ft-active-color);
  }

  .ft-filter-range {
    display: flex;
    gap: 4px;
  }

  .ft-filter-range .ft-filter-input {
    width: 50%;
  }

  /* Date bounds stack: side by side, half of the dropdown is narrower than a date (and far narrower
     than a date and a time) plus the calendar button. */
  .ft-filter-range-dates {
    flex-direction: column;
    gap: 6px;
  }

  .ft-filter-date {
    display: block;
    width: 100%;
    min-width: 0;
  }

  .ft-filter-actions {
    margin-top: 6px;
    text-align: end;
  }

  .ft-filter-clear {
    all: unset;
    cursor: pointer;
    font-size: 12px;
    color: var(--ft-sort-indicator-color);
    padding: 2px 8px;
    border-radius: 3px;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--u-target-size, 0px);
    min-width: var(--u-target-size, 0px);
  }

  .ft-filter-clear:hover {
    background: var(--ft-header-hover-bg);
    color: var(--ft-text-color);
  }

  .ft-filter-mode-row {
    display: flex;
    gap: 4px;
    margin-bottom: 4px;
  }

  .ft-filter-mode-select {
    flex: 1;
    box-sizing: border-box;
    min-height: var(--u-target-size, 0px);
    min-width: var(--u-target-size, 0px);
    padding: 3px 6px;
    font: inherit;
    font-size: 12px;
    border: 1px solid var(--ft-border-color);
    border-radius: 3px;
    color: var(--ft-text-color);
    background: var(--ft-editor-bg);
    cursor: pointer;
  }

  .ft-num-cond-row {
    display: flex;
    gap: 4px;
    margin-bottom: 4px;
  }

  .ft-num-op-select {
    flex: 0 0 44px;
  }

  .ft-num-cond-input {
    flex: 1;
  }
  /* 숫자 조건 값도 같은 이유로 왼쪽에서 오른쪽으로 읽힌다(위 편집기와 같다). 자리는 페이지의 시작 가장자리(오른쪽) 그대로 —
     입력의 방향이 ltr 이면 end 가 오른쪽이다. */
  :host(:dir(rtl)) .ft-num-cond-input { direction: ltr; text-align: end; }

  .ft-filter-empty-row {
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid var(--ft-border-color);
  }

  .ft-filter-empty-row label {
    display: block;
    font-size: 11px;
    color: var(--ft-sort-indicator-color);
    margin-bottom: 3px;
  }

  /* --- Row Selection (Checkbox) --- */

  .ft-checkbox-header,
  .ft-checkbox-cell {
    position: absolute;
    top: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    box-sizing: border-box;
    user-select: none;
  }

  .ft-checkbox-header {
    background: var(--ft-header-bg);
    border-bottom: 2px solid var(--ft-border-color);
  }\n  .ft-checkbox-header .ft-checkbox-hit {\n    margin-block-end: -2px;\n  }

  .ft-checkbox-cell {
    border-bottom: 1px solid var(--ft-border-color);
    background: var(--ft-row-even-bg);
  }

  .ft-row-odd .ft-checkbox-cell { background: var(--ft-row-odd-bg); }
  .ft-row-even:hover .ft-checkbox-cell { background: var(--ft-row-hover-bg); }
  .ft-row-odd:hover .ft-checkbox-cell { background: var(--ft-row-odd-hover-bg); }
  .ft-row-selected .ft-checkbox-cell { background: var(--ft-selection-bg); }
  .ft-row-selected .ft-cell { background: var(--ft-selection-bg) !important; }
  .ft-row-selected .ft-row-num { background: var(--ft-selection-bg); }
  /* The row cursor stays readable on a ticked row: where you are, over what is ticked. */
  .ft-row-selected.ft-row-current .ft-cell { background: var(--ft-current-row-bg, var(--ft-selection-bg)) !important; }
  .ft-row-selected.ft-row-current .ft-checkbox-cell,
  .ft-row-selected.ft-row-current .ft-row-num { background: var(--ft-current-row-bg, var(--ft-selection-bg)); }

  /* 누르는 자리는 칸 전체다(라벨이 입력을 토글한다) — 체크 상자는 16px 그대로. 칸의 좌우 여백(4px)까지 덮는다. */
  .ft-checkbox-hit {
    flex: 1;
    align-self: stretch;
    margin-inline: -4px;
    /* 칸 아래 경계선(본문 1px · 머리 2px)까지 — 행 높이가 곧 누르는 높이가 되게. */
    margin-block-end: -1px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .ft-checkbox-header input[type="checkbox"],
  .ft-checkbox-cell input[type="checkbox"] {
    width: 16px;
    height: 16px;
    cursor: pointer;
    accent-color: var(--ft-selection-color);
  }

  /* --- Footer Row --- */

  .ft-footer {
    display: block;
    position: sticky;
    bottom: 0;
    z-index: 2;
    background: var(--ft-header-bg);
    border-top: 2px solid var(--ft-border-color);
  }

  .ft-footer-cell {
    position: absolute;
    top: 0;
    padding: 6px 12px;
    font-weight: 600;
    font-size: 13px;
    color: var(--ft-header-text-color);
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the footer shares its column width; widen the column to read it */
    white-space: nowrap;
    box-sizing: border-box;
  }

  /* Header context menu */
  .ft-header-menu {
    background: var(--ft-editor-bg, #fff);
    border: 1px solid var(--ft-border-color);
    box-shadow: 0 2px 8px rgba(0,0,0,0.16);
    min-width: 160px;
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    padding-block: 4px;
  }

  .ft-header-menu-item {
    all: unset;
    box-sizing: border-box;
    display: block;
    min-block-size: max(28px, var(--u-target-size, 0px));
    padding: 6px 12px;
    cursor: pointer;
    font-size: var(--ft-font-size, 14px);
    color: var(--ft-text-color);
    white-space: nowrap;
    text-align: start;
  }

  .ft-header-menu-item:hover,
  .ft-header-menu-item:focus-visible {
    background: var(--ft-selection-bg);
    color: var(--ft-active-color);
  }

  .ft-header-menu-separator {
    block-size: 1px;
    margin-block: 4px;
    background: var(--ft-border-color);
  }

  /* Hidden column indicator in header */
  .ft-hidden-col-indicator {
    position: absolute;
    inset-inline-start: 0;
    top: 0;
    height: 100%;
    width: 16px;
    background: var(--ft-selection-bg);
    border-inline-end: 2px solid var(--ft-active-color);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    color: var(--ft-active-color);
    padding: 0;
    border-top: none;
    border-bottom: none;
    border-inline-start: none;
    flex-shrink: 0;
  }

  /* 활성 색은 바탕 위의 글자 · 선으로 고른 단이다 — 그 위에는 바탕색을 얹어야 두 테마에서 같은 대비가 남는다(흰 글자는 다크 3.5). */
  .ft-hidden-col-indicator:hover {
    background: var(--ft-active-color);
    color: var(--ft-bg);
  }

  /* Body context menu */
  .ft-body-context-menu {
    background: var(--ft-editor-bg, #fff);
    border: 1px solid var(--ft-border-color);
    box-shadow: 0 2px 8px rgba(0,0,0,0.16);
    min-width: 180px;
    border-radius: 4px;
    overflow: hidden;
    padding: 4px 0;
  }

  .ft-context-menu-item {
    all: unset;
    box-sizing: border-box;
    display: block;
    inline-size: 100%;
    min-block-size: max(28px, var(--u-target-size, 0px));
    padding: 6px 14px;
    cursor: pointer;
    font-size: var(--ft-font-size, 14px);
    color: var(--ft-text-color);
    white-space: nowrap;
    user-select: none;
    text-align: start;
  }

  .ft-context-menu-item:hover,
  .ft-context-menu-item:focus-visible {
    background: var(--ft-selection-bg);
    color: var(--ft-active-color);
  }

  .ft-context-menu-item.ft-context-menu-danger:hover,
  .ft-context-menu-item.ft-context-menu-danger:focus-visible {
    background: #fdd;
    color: #c0392b;
  }

  .ft-context-menu-separator {
    height: 1px;
    background: var(--ft-border-color);
    margin: 4px 0;
  }

  /* Comment edit popup */
  .ft-comment-popup {
    background: var(--ft-editor-bg, #fff);
    border: 1px solid var(--ft-border-color);
    box-shadow: 0 2px 10px rgba(0,0,0,0.18);
    border-radius: 4px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 220px;
  }

  .ft-comment-popup-textarea {
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    font-size: var(--ft-font-size, 14px);
    font-family: inherit;
    color: var(--ft-text-color);
    background: var(--ft-editor-bg, #fff);
    border: 1px solid var(--ft-border-color);
    border-radius: 3px;
    padding: 4px 6px;
    outline: none;
    min-height: 72px;
  }

  .ft-comment-popup-textarea:focus {
    border-color: var(--ft-active-color, #3b82f6);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--ft-active-color) 20%, transparent);
  }

  .ft-comment-popup-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }

  .ft-comment-popup-cancel,
  .ft-comment-popup-save {
    padding: 4px 12px;
    font-size: var(--ft-font-size, 13px);
    border-radius: 3px;
    border: 1px solid var(--ft-border-color);
    cursor: pointer;
    background: var(--ft-editor-bg, #fff);
    color: var(--ft-text-color);
  }

  .ft-comment-popup-save {
    background: var(--ft-active-color);
    color: var(--ft-bg);
    border-color: transparent;
  }

  .ft-comment-popup-cancel:hover {
    background: var(--ft-selection-bg);
  }

  .ft-comment-popup-save:hover {
    opacity: 0.9;
  }

  /* Find / Replace panel */
  .ft-find-panel {
    position: sticky;
    top: 0;
    inset-inline-end: 0;
    z-index: 20;
    background: var(--ft-header-bg);
    border-bottom: 1px solid var(--ft-border-color);
    padding: 4px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  }

  .ft-find-row {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .ft-find-input, .ft-find-replace-input {
    flex: 1;
    min-width: 120px;
    /* content-box 다(최소 폭 120px 의 뜻을 바꾸지 않으려고) — 여백 3px ×2 와 테두리 1px ×2 를 뺀다. */
    min-height: max(0px, calc(var(--u-target-size, 0px) - 8px));
    padding: 3px 6px;
    border: 1px solid var(--ft-border-color);
    border-radius: 3px;
    font: inherit;
    font-size: 13px;
    background: var(--ft-editor-bg);
    color: var(--ft-text-color);
  }

  .ft-find-input:focus, .ft-find-replace-input:focus {
    outline: 2px solid var(--ft-active-color);
    outline-offset: -1px;
  }

  .ft-find-count {
    font-size: 12px;
    color: var(--ft-sort-indicator-color);
    min-width: 60px;
    text-align: center;
  }

  .ft-find-panel button {
    box-sizing: border-box;
    min-height: var(--u-target-size, 0px);
    min-width: var(--u-target-size, 0px);
    padding: 2px 8px;
    border: 1px solid var(--ft-border-color);
    border-radius: 3px;
    cursor: pointer;
    font-size: 12px;
    background: var(--ft-header-bg);
    color: var(--ft-text-color);
  }

  .ft-find-panel button:hover:not(:disabled) {
    background: var(--ft-header-hover-bg);
  }

  .ft-find-panel button:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .ft-find-panel label {
    display: flex;
    align-items: center;
    min-height: var(--u-target-size, 0px);
    min-width: var(--u-target-size, 0px);
    gap: 2px;
    font-size: 12px;
    cursor: pointer;
    user-select: none;
  }

  /* Find highlight */
  .ft-cell.ft-find-match {
    background: var(--ft-find-bg) !important;
  }

  .ft-cell.ft-find-current {
    background: var(--ft-find-current-bg) !important;
    outline: 2px solid var(--ft-find-color);
    outline-offset: -2px;
  }

  /* reveal: 'hover' — a row-actions column shows while the row is hovered, focused or selected.
     opacity (not display/visibility) keeps the controls focusable, so Tab reveals them. */
  .ft-cell.ft-reveal-hover > * {
    opacity: 0;
    transition: opacity var(--u-duration-fast, 140ms) ease-out;
  }
  .ft-row:hover .ft-cell.ft-reveal-hover > *,
  .ft-row:focus-within .ft-cell.ft-reveal-hover > *,
  .ft-row-selected .ft-cell.ft-reveal-hover > *,
  .ft-cell.ft-reveal-hover.ft-active > * {
    opacity: 1;
  }
  @media (hover: none) {
    .ft-cell.ft-reveal-hover > * { opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ft-cell.ft-reveal-hover > * { transition: none; }
  }
  @media print {
    .ft-cell.ft-reveal-hover > * { visibility: hidden; }
  }
`;
