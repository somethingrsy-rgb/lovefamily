// 처음 쓰는 사람을 위한 '낙서 안내'(코치마크): 화면 위에 반투명 막을 깔고, 설명할 곳만 뚫어서 손글씨 설명과 화살표로 알려 준다.
// 화면마다 처음 한 번만 자동으로 나오고, 설정 맨 아래 [사용법 다시 보기]로 다시 볼 수 있다.
import { lsGet, lsSet } from './util.js';

const V = 'coach2-'; // 문구를 크게 바꾸면 숫자를 올려 모두에게 다시 보여 준다
const seen = (k) => !!lsGet(V + k, false);
const mark = (k) => lsSet(V + k, true);

// 화면별 안내 순서. sel 이 화면에 없으면(권한이 없는 칸 등) 그 컷은 건너뛴다. hot:true 는 빨간 테두리로 강조.
const T = (title, line) => `<b>${title}</b><br>${line}`;
const TOURS = {
  login: [
    { sel: 'input[name=loginId]', text: T('아이디', '한글로 해도 돼요.') },
    { sel: 'input[name=password]', text: T('비밀번호', '기억하기 쉬운 걸로 정해 주세요.<br>개인정보를 받지 않아서 잊어버리면 찾기 어려워요.'), hot: true },
    { sel: 'a[href="#/register"]', text: T('새 가족 만들기', '처음이면 여기서 시작해요.'), hot: true },
    { sel: 'a[href="#/join"]', text: T('가족 코드로 참여', '두 번째로 가입하는 가족은<br>가족 코드로 참여를 눌러서 진행해 주세요.'), hot: true },
    { sel: 'a[href="#/pair"]', text: T('어린이 핸드폰 연결', '어른이 먼저 가입하고 코드를 만든 뒤,<br>아이 핸드폰에서 그 코드로 연결해요.') },
  ],
  home: [
    { sel: '[data-room=living]', text: T('거실', '건물에서 제일 위층이에요.<br>누르면 알림장이 나와요.') },
    { sel: '.walker.sz-kid', text: T('아이', '한 번 누르고 가고 싶은 곳을 터치하면 이동해요.<br>두 번 누르면 아이 탭으로 넘어가요.') },
    { sel: '[data-tab=meals]', text: T('급식', '아이별 오늘 급식을 봐요.') },
    { sel: '[data-tab=timetable]', text: T('시간표', '요일별 과목과 준비물이에요.') },
    { sel: '[data-tab=bank]', text: T('통장', '용돈과 저금을 기록해요.') },
    { sel: '[data-tab=family]', text: T('설정', '가족 초대와 알림이 있어요.<br>바탕화면 설치도 여기서 해요.'), hot: true },
  ],
  kid: [
    { sel: 'a[href$="/today"]', text: T('오늘 할일', '체크하면 도장이 쌓여요.') },
    { sel: 'a[href$="/timer"]', text: T('활동', '공부나 놀이 타이머를 시작해요.') },
    { sel: 'a[href$="/stamps"]', text: T('도장판', '모은 도장을 보고 선물을 받아요.') },
    { sel: 'a[href$="/talk"]', text: T('가족에게 말하기', '메시지와 사진을 보내요.') },
  ],
  meals: [
    { sel: '#paste', text: T('식단 넣기', '가정통신문 식단표를 붙여넣어요.') },
    { sel: '#howto', text: T('사용법 보기', '사진을 식단 글로 바꾸는 방법이에요.') },
    { sel: '.kid-tabs', text: T('아이 고르기', '고른 아이의 급식이 나와요.') },
  ],
  family: [
    { sel: '#install', text: T('바탕화면 설치', '꼭 눌러 주세요.<br>설치해야 앱처럼 쓰고 알림도 잘 옵니다.'), hot: true },
    { sel: '#refresh', text: T('새로고침', '화면이 이상하거나 새 기능이 안 보일 때 눌러요.') },
    { sel: 'a[href="#/notebook"]', text: T('알림장', '학교 알림장을 사진으로 모아요.') },
    { sel: 'a[href="#/adult"]', text: T('어른 홈', '승인할 것과 어른 전용 메뉴가 있어요.') },
    { sel: '[data-fold=members] > summary', text: T('가족 방선택', '가족 수정, 방 고르기,<br>어린이 핸드폰 연결, 비밀번호.') },
    { sel: '[data-fold=pets] > summary', text: T('반려동물', '이름, 주인, 집 그림 표시를 정해요.') },
    { sel: '[data-fold=invite] > summary', text: T('가족 초대', '코드를 보내 어른을 초대해요.') },
    { sel: '[data-fold=famopts] > summary', text: T('가족 옵션', '메시지 보기와 조부모 카드 설정이에요.') },
    { sel: '[data-fold=routines] > summary', text: T('할일 관리', '아이별 할일을 만들고 고쳐요.') },
    { sel: '[data-fold=act] > summary', text: T('활동 설정', '활동 이름, 기본 시간, 알람 소리예요.') },
    { sel: '[data-fold=screen] > summary', text: T('화면', '낮/밤 테마, 배경화면, 집 그림이에요.') },
    { sel: '[data-fold=account] > summary', text: T('내 계정', '비밀번호 변경과 복구 코드예요.') },
    { sel: '[data-fold=notify] > summary', text: T('알림', '휴대폰 알림을 켜고 테스트해요.') },
    { sel: '[data-fold=reset] > summary', text: T('전체 리셋', '쌓인 기록을 모두 지워요. 되돌릴 수 없어요.') },
  ],
  me: [
    { sel: '#install', text: T('바탕화면 설치', '꼭 눌러 주세요.<br>설치해야 앱처럼 쓸 수 있어요.'), hot: true },
    { sel: '#refresh', text: T('새로고침', '화면이 이상할 때 눌러요.') },
  ],
};

// 라우트(경로) → 안내 이름
export function tourFor(path) {
  if (path === '/') return 'home';
  if (path === '/login') return 'login';
  if (/^\/kid\/\d+$/.test(path)) return 'kid';
  if (path === '/meals') return 'meals';
  if (path === '/family') return 'family';
  if (path === '/me') return 'me';
  return null;
}

let running = false;
const NS = 'http://www.w3.org/2000/svg';

function start(name, { force = false } = {}) {
  if (running || !TOURS[name]) return;
  if (!force && seen(name)) return;
  if (document.getElementById('layer')?.children.length) return; // 팝업이 열려 있으면 미룬다
  const steps = TOURS[name].filter((s) => document.querySelector(s.sel));
  if (!steps.length) return;
  running = true;
  let i = 0;
  const root = document.createElement('div');
  root.id = 'coach'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '사용 안내');
  document.body.appendChild(root);
  const close = () => { root.remove(); running = false; window.removeEventListener('resize', draw); window.removeEventListener('hashchange', close); window.removeEventListener('scroll', redraw, true); ro.disconnect(); clearInterval(settle); cancelAnimationFrame(raf); };
  const finish = () => { close(); mark(name); };
  // 화면이 늦게 바뀌어도(스크롤바가 생기거나 내용이 뒤늦게 채워져도) 강조 테두리가 칸에 딱 맞도록 다시 그린다
  let raf = 0; const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (running) draw(true); }); };
  const ro = new ResizeObserver(redraw); const mainEl = document.getElementById('main'); if (mainEl) ro.observe(mainEl); ro.observe(document.documentElement);
  const settle = setInterval(redraw, 500); // 혹시 놓친 변화도 0.5초마다 맞춘다
  window.addEventListener('scroll', redraw, true);
  window.addEventListener('hashchange', close); // 다른 화면으로 가면 안내만 닫고(본 것으로 치지 않음) 다음에 다시 보여 준다
  const next = () => { i++; if (i >= steps.length) finish(); else draw(); };

  function draw(again) {
    const s = steps[i]; const el = document.querySelector(s.sel);
    if (!el) { if (again !== true) next(); return; }
    if (again !== true) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect(); const W = innerWidth; const H = innerHeight;
    const pad = 6; const x = Math.max(4, r.x - pad); const y = Math.max(4, r.y - pad); const w = Math.min(W - 8, r.width + pad * 2); const h = r.height + pad * 2;
    const cx = x + w / 2;
    const tw = Math.min(300, W - 28);
    const probe = document.createElement('div'); probe.className = 'coach-text'; probe.style.cssText = `visibility:hidden;left:0;top:0;max-width:${tw}px`; probe.innerHTML = s.text; root.replaceChildren(probe);
    const th = probe.offsetHeight; const bw = probe.offsetWidth;
    const GAP = 44; const TOP = 64; const BOT = 56; // 화살표가 지나갈 틈, 위(건너뛰기)·아래(진행 표시) 여유
    const roomBelow = H - BOT - (y + h + GAP); const roomAbove = y - GAP - TOP;
    const below = (roomBelow >= th && (roomAbove < th || r.y + r.height / 2 < H * 0.5)) || (roomBelow < th && roomAbove < th && roomBelow >= roomAbove);
    const ty = below ? y + h + GAP : y - GAP - th; // 설명 상자는 강조한 칸과 절대 겹치지 않는다
    const tx = Math.min(Math.max(14, cx - bw / 2), W - bw - 14);
    const ax = Math.min(Math.max(tx + 20, cx), tx + bw - 20); const ay = below ? ty - 3 : ty + th + 3;
    const bx = Math.min(Math.max(x + 16, ax), x + w - 16); const by = below ? y + h + 3 : y - 3;
    const col = s.hot ? '#ff5a4f' : '#fff';
    root.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">
      <defs>
      <marker id="cah" markerWidth="14" markerHeight="14" refX="7" refY="7" orient="auto"><path d="M2,2 L11,7 L2,12" stroke="${col}" stroke-width="2.6" fill="none" stroke-linecap="round"/></marker>
      <mask id="cm"><rect width="100%" height="100%" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#000"/></mask></defs>
      <rect width="100%" height="100%" fill="rgba(30,22,52,.66)" mask="url(#cm)"/>
      <rect data-sel="${s.sel.replace(/"/g, "&quot;")}" x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="${col}" stroke-width="${s.hot ? 3 : 2}"/>
      <path d="M${ax},${ay} Q${(ax + bx) / 2 + (bx >= ax ? 10 : -10)},${(ay + by) / 2} ${bx},${by}" stroke="${col}" stroke-width="2" fill="none" stroke-linecap="round" marker-end="url(#cah)"/></svg>
      <div class="coach-text${s.hot ? ' hot' : ''}" style="left:${tx}px;top:${ty}px;max-width:${tw}px">${s.text}</div>
      <button class="coach-skip" type="button">건너뛰기</button>
      <div class="coach-foot">${i + 1} / ${steps.length} · 눌러서 다음으로</div>`;
    root.querySelector('.coach-skip').onclick = (e) => { e.stopPropagation(); finish(); };
  }
  root.addEventListener('click', next);
  window.addEventListener('resize', draw);
  draw();
}

// 화면이 그려진 뒤 처음이면 안내를 시작한다
export function maybeCoach(path) {
  if (navigator.webdriver && !localStorage.getItem('coach-e2e')) return; // 자동 시험 브라우저에서는 끄고, 안내 시험에서만 켠다
  const n = tourFor(path); if (!n || seen(n)) return;
  setTimeout(() => { if (tourFor(location.hash.slice(1).split('?')[0] || '/') === n) start(n); }, 900);
}
// 설정의 [사용법 다시 보기]: 지금 화면의 안내를 다시 보여 준다 (지금 화면 안내가 없으면 우리집부터)
export function replayCoach() {
  ['login', 'home', 'kid', 'meals', 'family', 'me'].forEach((k) => lsSet(V + k, false));
  const n = tourFor(location.hash.slice(1).split('?')[0] || '/');
  if (n) start(n, { force: true });
}
