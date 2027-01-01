// 처음 쓰는 사람을 위한 '낙서 안내'(코치마크): 화면 위에 반투명 막을 깔고, 설명할 곳만 뚫어서 손글씨 설명과 화살표로 알려 준다.
// 화면마다 처음 한 번만 자동으로 나오고, 설정 맨 아래 [사용법 다시 보기]로 다시 볼 수 있다.
import { lsGet, lsSet } from './util.js';

const V = 'coach2-'; // 문구를 크게 바꾸면 숫자를 올려 모두에게 다시 보여 준다
const seen = (k) => !!lsGet(V + k, false);
const mark = (k) => lsSet(V + k, true);

// 화면별 안내 순서. sel 이 화면에 없으면(권한이 없는 칸 등) 그 컷은 건너뛴다. hot:true 는 빨간 테두리로 강조.
const TOURS = {
  login: [
    { sel: 'input[name=loginId]', text: '아이디는 <b>한글</b>도 돼요!<br>영어·메일 모양이 아니어도 돼요<br>(3글자 이상)' },
    { sel: 'input[name=password]', text: '개인정보를 받지 않아서<br>비밀번호를 잊으면 <b>찾기 어려워요</b><br>쉬운 비밀번호가 좋아요 (6자 이상)', hot: true },
    { sel: 'a[href="#/register"]', text: '처음이면 여기부터!<br><b>새 가족 만들기</b>를 눌러 시작해요', hot: true },
    { sel: 'a[href="#/pair"]', text: '아이 폰은 여기서<br>어른이 준 코드로 연결해요' },
  ],
  home: [
    { sel: '[data-tab=meals]', text: '급식 탭<br>아이별로 오늘 급식을 봐요' },
    { sel: '[data-tab=timetable]', text: '시간표 탭<br>요일별 과목과 준비물이에요' },
    { sel: '[data-tab=bank]', text: '통장 탭<br>용돈과 저금을 기록해요' },
    { sel: '[data-tab=family]', text: '설정 탭<br>가족 초대·알림이 모여 있어요.<br>맨 아래 <b>바탕화면 설치</b>는 꼭 눌러요!', hot: true },
  ],
  kid: [
    { sel: 'a[href$="/today"]', text: '오늘 할일<br>눌러서 체크하면 도장이 쌓여요' },
    { sel: 'a[href$="/timer"]', text: '활동<br>공부·놀이 타이머를 시작해요' },
    { sel: 'a[href$="/stamps"]', text: '도장판<br>모은 도장을 보고 선물을 받아요' },
    { sel: 'a[href$="/talk"]', text: '가족에게 말하기<br>메시지와 사진을 보내요' },
  ],
  meals: [
    { sel: '#paste', text: '식단 넣기<br>가정통신문 식단표를 붙여넣어요' },
    { sel: '#howto', text: '사용법 보기<br>사진을 식단 글로 바꾸는 방법이 나와요' },
    { sel: '.kid-tabs', text: '아이를 골라서<br>그 아이 급식을 봐요' },
  ],
  family: [
    { sel: '#install', text: '바탕화면 설치 ★ 꼭 해 주세요!<br>이걸 해야 <b>앱처럼</b> 쓸 수 있고<br>알림도 잘 와요', hot: true },
    { sel: '#refresh', text: '새로고침<br>화면이 이상하거나 새 기능이 안 보일 때' },
    { sel: 'a[href="#/notebook"]', text: '알림장<br>학교 알림장을 사진으로 모아요' },
    { sel: 'a[href="#/adult"]', text: '어른 홈<br>승인할 것과 어른 전용 메뉴' },
    { sel: '[data-fold=members] > summary', text: '가족 방선택<br>가족 수정·방 고르기·어린이 핸드폰 연결·비번' },
    { sel: '[data-fold=pets] > summary', text: '반려동물<br>이름·주인·집 그림에 보일지' },
    { sel: '[data-fold=invite] > summary', text: '가족 초대<br>코드를 보내 어른을 초대해요' },
    { sel: '[data-fold=famopts] > summary', text: '가족 옵션<br>메시지 보기·조부모 카드 설정' },
    { sel: '[data-fold=routines] > summary', text: '할일 관리<br>아이별 할일을 만들고 고쳐요' },
    { sel: '[data-fold=act] > summary', text: '활동 설정<br>활동 이름과 기본 시간, 알람 소리' },
    { sel: '[data-fold=screen] > summary', text: '화면<br>낮/밤 테마, 배경화면, 집 그림' },
    { sel: '[data-fold=account] > summary', text: '내 계정<br>비밀번호 바꾸기·복구 코드' },
    { sel: '[data-fold=notify] > summary', text: '알림<br>휴대폰 알림을 켜고 테스트해요' },
    { sel: '[data-fold=reset] > summary', text: '전체 리셋<br>기록을 모두 지워요. 조심!' },
  ],
  me: [
    { sel: '#install', text: '바탕화면 설치 ★<br>이걸 해야 앱처럼 쓸 수 있어요!', hot: true },
    { sel: '#refresh', text: '새로고침<br>화면이 이상할 때 눌러요' },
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
  const close = () => { root.remove(); running = false; window.removeEventListener('resize', draw); window.removeEventListener('hashchange', close); };
  const finish = () => { close(); mark(name); };
  window.addEventListener('hashchange', close); // 다른 화면으로 가면 안내만 닫고(본 것으로 치지 않음) 다음에 다시 보여 준다
  const next = () => { i++; if (i >= steps.length) finish(); else draw(); };

  function draw() {
    const s = steps[i]; const el = document.querySelector(s.sel);
    if (!el) { next(); return; }
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect(); const W = innerWidth; const H = innerHeight;
    const pad = 6; const x = Math.max(4, r.x - pad); const y = Math.max(4, r.y - pad); const w = Math.min(W - 8, r.width + pad * 2); const h = r.height + pad * 2;
    const below = r.y + r.height / 2 < H * 0.55; // 대상이 위쪽이면 설명은 아래, 아래쪽이면 위에
    const ty = below ? Math.min(H - 150, y + h + 70) : Math.max(110, y - 70);
    const cx = x + w / 2;
    const tw = Math.min(330, W - 28); const tx = Math.min(Math.max(14, cx - tw / 2), W - tw - 14);
    const ax = tx + tw / 2; const ay = below ? ty - 24 : ty + 30;
    const bx = Math.min(Math.max(x + 16, cx), x + w - 16); const by = below ? y + h + 6 : y - 6;
    const col = s.hot ? '#ff3b30' : '#fff';
    root.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">
      <defs><filter id="cwob"><feTurbulence baseFrequency="0.03" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
      <marker id="cah" markerWidth="14" markerHeight="14" refX="7" refY="7" orient="auto"><path d="M2,2 L11,7 L2,12" stroke="${col}" stroke-width="2.6" fill="none" stroke-linecap="round"/></marker>
      <mask id="cm"><rect width="100%" height="100%" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#000"/></mask></defs>
      <rect width="100%" height="100%" fill="rgba(35,25,60,.74)" mask="url(#cm)"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="${col}" stroke-width="${s.hot ? 5 : 3}" stroke-dasharray="${s.hot ? '0' : '9 6'}" filter="url(#cwob)"/>
      <path d="M${ax},${ay} Q${(ax + bx) / 2 + 24},${(ay + by) / 2} ${bx},${by}" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round" marker-end="url(#cah)" filter="url(#cwob)"/></svg>
      <div class="coach-text${s.hot ? ' hot' : ''}" style="left:${tx}px;top:${ty - 34}px;width:${tw}px">${s.text}</div>
      <button class="coach-skip" type="button">건너뛰기 ✕</button>
      <div class="coach-foot">화면을 누르면 다음 ▶ &nbsp;${i + 1} / ${steps.length}</div>`;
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
