// artistcoach 공개 사이트 만들기 (설치할 것 없음, 노드만 있으면 된다)
//
//   node 만들기.js      → 결과/ 폴더에 완성된 사이트가 생긴다
//
// 읽는 것   자료/공고.json (조사 봇이 내보낸 확인된 공고)   색.json (색 두 개)   원본/ (아이콘 등 그대로 복사)
// 만드는 것  결과/index.html · notice/<번호>/index.html · about · 404 · sitemap · robots · 스타일 · 로고
//
// 시험용 환경변수  SITE_DATA=공고.json 경로   SITE_OUT=결과를 만들 폴더
// 규칙: 마감일과 원문 링크가 확인된 공고만 올린다. 요약·지원내용은 기관 원문 기준(위아츠 문장은 쓰지 않는다).

const fs = require('fs');
const path = require('path');

const 뿌리 = __dirname;
const 결과 = process.env.SITE_OUT || path.join(뿌리, '결과');
fs.rmSync(결과, { recursive: true, force: true });   // 예전에 만든 페이지(내려간 공고)가 남지 않게 매번 비우고 시작
const 자료경로 = process.env.SITE_DATA || path.join(뿌리, '자료', '공고.json');
const 주소 = 'https://artistcoach.kr';
const 인스타 = 'https://instagram.com/artistcoach_0gam';
const 기준 = (process.env.SITE_BASE || '').replace(/\/$/, '');   // 예: /artistcoach-site  (도메인을 연결하면 비운다)
const 길 = (p) => 기준 + p;

const 읽기 = (파일) => fs.readFileSync(path.join(뿌리, 파일), 'utf8');
const 쓰기 = (상대경로, 내용) => {
  const 파일 = path.join(결과, 상대경로);
  fs.mkdirSync(path.dirname(파일), { recursive: true });
  fs.writeFileSync(파일, 내용);
};
const 막기 = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ───────── 색: bg 와 brand 두 값에서 나머지를 계산한다 ─────────
const 숫자 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const 글자 = (v) => '#' + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('').toUpperCase();
const 섞기 = (a, b, t) => { const x = 숫자(a), y = 숫자(b); return 글자(x.map((v, i) => v * (1 - t) + y[i] * t)); };
const 밝기 = (h) => { const c = 숫자(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const 대비 = (a, b) => { const x = 밝기(a), y = 밝기(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const 색설정 = JSON.parse(읽기('색.json'));
const { bg, 면, ink, sub, brand } = 색설정;
const 흰 = '#FFFFFF';
const 브랜드글 = 대비(ink, brand) >= 대비(흰, brand) ? ink : 흰;           // 단추 글씨: 더 잘 읽히는 쪽
let 깊음 = brand;                                                          // 링크 글씨: 흰 카드 위에서 4.5 이상 읽힐 때까지 어둡게
for (let t = 0; 대비(깊음, 흰) < 4.5 && t < 1; t += 0.04) 깊음 = 섞기(brand, ink, t);
const 연함 = 섞기(brand, 흰, 0.62);
const 아주연함 = 섞기(brand, 흰, 0.88);
const 바탕투명 = `rgba(${숫자(bg).join(',')},.92)`;
const 선 = 섞기(ink, bg, 0.88);

// ───────── 로고 (SVG, 선 굵기 52 하나) ─────────
const 로고SVG = (갓색 = brand, 먹 = ink, 수염 = 흰) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><title>아티스트 코치</title><g stroke-linejoin="round" stroke-linecap="round"><circle cx="512" cy="566" r="282" fill="none" stroke="${먹}" stroke-width="52"/><path d="M362 488 L446 538 M662 488 L578 538" fill="none" stroke="${먹}" stroke-width="52"/><g fill="${먹}" stroke="${먹}" stroke-width="104"><circle cx="512" cy="716" r="92"/><circle cx="352" cy="782" r="100"/><circle cx="672" cy="782" r="100"/><circle cx="512" cy="852" r="112"/></g><g fill="${수염}"><circle cx="512" cy="716" r="92"/><circle cx="352" cy="782" r="100"/><circle cx="672" cy="782" r="100"/><circle cx="512" cy="852" r="112"/></g><ellipse cx="512" cy="304" rx="402" ry="56" fill="${갓색}"/><path d="M396 52 Q512 38 628 52 L660 300 L364 300 Z" fill="${갓색}" stroke="${갓색}" stroke-width="10"/></g></svg>`;

// ───────── 날짜 ─────────
const 오늘 = new Date(); 오늘.setHours(0, 0, 0, 0);
const 오늘글 = `${오늘.getFullYear()}-${String(오늘.getMonth() + 1).padStart(2, '0')}-${String(오늘.getDate()).padStart(2, '0')}`;
const 남은날 = (d) => Math.round((new Date(d + 'T00:00:00') - 오늘) / 86400000);
const 요일 = ['일', '월', '화', '수', '목', '금', '토'];
const 날짜짧게 = (d) => { const x = new Date(d + 'T00:00:00'); return `${x.getMonth() + 1}월 ${x.getDate()}일 (${요일[x.getDay()]})`; };
const 마감글 = (d) => { const x = new Date(d + 'T00:00:00'); return `~ ${x.getMonth() + 1}월 ${x.getDate()}일<i> (${요일[x.getDay()]})</i>`; };
const 딱지글 = (d) => (d === '상시' ? '상시 접수' : 남은날(d) === 0 ? '오늘 마감' : `D-${남은날(d)}`);
const 급함 = (d) => d !== '상시' && 남은날(d) <= 3;

// ───────── 자료 ─────────
const 모음 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '모음사이트.json'), 'utf8'));
const 호스트 = (u) => { try { return new URL(u).host.toLowerCase(); } catch (e) { return ''; } };
// 영감 규칙(2026-10-01): 위아츠·모모365·아트누리 같은 모음 사이트로 연결하거나 그 이름을 출처로 보이면 안 된다.
// 진짜 원문(기관 공고 페이지) 링크가 있는 공고만 올린다.
const 모음인가 = (x) => 모음.호스트.some((h) => 호스트(x.link).includes(h)) || 모음.이름.some((n) => (x.org || '').includes(n));
const 살아있는 = JSON.parse(fs.readFileSync(자료경로, 'utf8'))
  .filter((x) => x.deadline === '상시' || 남은날(x.deadline) >= 0);
const 가림 = 살아있는.filter(모음인가);
// 지역 칸에 모음 사이트 이름이 잘못 들어온 경우는 지역 없음으로 본다
살아있는.forEach((x) => { if (모음.이름.some((n) => (x.region || '').includes(n)) || /^모음/.test(x.region || '')) x.region = ''; });
// 제목 정리(2026-10-28 영감 지적): 기관 원문 제목의 이모티콘·별표·도형·"!!!" 같은 장식과 맨 앞 말머리(알림·공지·안내·축제·행사)를 지워 다른 공고와 같은 모양으로 보인다. 뜻이 바뀌는 글자는 건드리지 않는다.
const 제목정리 = (t) => String(t || '')
  .replace(/[\p{Extended_Pictographic}☀-➿■-◿★☆️‍]/gu, '')
  .replace(/!{2,}/g, '')
  .replace(/^\s*(알림|공지사항|공지|안내|축제[·ㆍ]행사)[\s:：\-]+(?=\S)/, '')
  .replace(/\s{2,}/g, ' ').replace(/\s+([~,])/g, ' $1').trim();
살아있는.forEach((x) => { x.title = 제목정리(x.title) || x.title; });
// 지원사업 공고가 아닌 기관의 소개·안내 글(예: 한국예술인복지재단 '예술인복지 안내 07 음악 분야 예술활동증명 기준')은 공고 목록에 올리지 않는다(영감 지적 2026-11-25). 자료는 조사 봇이 내보내므로 원천에서도 거르도록 요청해 두었다.
const 제외설정 = (() => { try { return JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '공고제외.json'), 'utf8')); } catch (e) { return {}; } })();
const 제외패턴 = (제외설정.제목패턴 || []).map((p) => new RegExp(p));
const 안내글인가 = (x) => (제외설정.기관 || []).includes(x.org) || (제외설정.번호 || []).includes(x.id) || 제외패턴.some((r) => r.test(String(x.title || '').trim()));   // 공고가 아닌 글
const 공고 = 살아있는.filter((x) => !모음인가(x) && !안내글인가(x))
  .sort((a, b) => (a.deadline === '상시') - (b.deadline === '상시') || a.deadline.localeCompare(b.deadline));
// 마감된 공고(2026-12-24 영감 결정): 목록·첫 화면·건수에는 넣지 않고, 공고 글만 '마감' 표시를 달아 남긴다. 가리는 규칙은 접수 중인 공고와 같다.
// 마감된 뒤에 원문을 다시 읽고 채운 요약(2026-12-27 영감: "요약을 넣으면 되잖음"). 조사 봇 자료에 요약이 있으면 그것을 쓴다.
// { 번호: { summary, benefit, deadline } } — deadline 은 자료의 마감일이 원문과 달랐던 것만 적는다.
const 지난요약 = (() => { try { return JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '지난요약.json'), 'utf8')); } catch (e) { return {}; } })();
const 요약보충 = (x) => { const 보 = 지난요약[x.id]; return 보 && !String(x.summary || '').trim() ? { ...x, summary: 보.summary, benefit: x.benefit || 보.benefit || '', deadline: 보.deadline || x.deadline } : x; };
// 공고가 우리 자료에 처음 올라온 날(첫 화면의 "새로 올라온 순")
const 처음본날 = new Map();
const 지난 = (() => {
  const 산번호 = new Set(살아있는.map((x) => x.id));
  const 같은글 = (x) => x.link + '|' + x.title;
  const 본글 = new Set(살아있는.map(같은글));
  return require('./지난공고.js')({ 뿌리, 자료경로, 오늘글, 처음본날 })
    .filter((x) => !산번호.has(x.id))
    .map(요약보충)
    .map((x) => ({ ...x, title: 제목정리(x.title) || x.title, region: 모음.이름.some((n) => (x.region || '').includes(n)) || /^모음/.test(x.region || '') ? '' : x.region }))
    .filter((x) => !모음인가(x) && !안내글인가(x) && !모음.이름.some((n) => [x.title, x.summary, x.benefit].join(' ').includes(n)))
    .sort((a, b) => b.deadline.localeCompare(a.deadline))
    .filter((x) => { const k = 같은글(x); if (본글.has(k)) return false; 본글.add(k); return true; });
})();
const 상시수 = 공고.filter((x) => x.deadline === '상시').length;
// 첫 화면의 인스타 카드뉴스 배너는 뺐다(2026-12-31 영감 지시). 조사 봇의 자료/추천.json 은 쓰지 않는다.
const 곧마감 = 공고.filter((x) => x.deadline !== '상시' && 남은날(x.deadline) <= 7);

const 사업자 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '사업자정보.json'), 'utf8'));
const 상품설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '상품.json'), 'utf8'));
// 검수용(staging) 빌드: SITE_STAGING=1. 일반 사람에게 열지 않고 토스·카드사 심사에만 보여 줄 때 쓴다.
// 상품 페이지를 켜고, 모든 페이지를 검색에서 숨기고(noindex·robots 차단), 광고 코드는 넣지 않는다.
const 검수용 = process.env.SITE_STAGING === '1';
if (검수용) 상품설정.사용 = true;
const 스토어켜짐 = !!(상품설정.사용 && (상품설정.상품 || []).some((p) => Number(p.가격) > 0));   // 진짜 사이트도 상품 기능이 켜지면 메뉴·메인에 스토어를 보인다
const 자료실설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '자료실.json'), 'utf8'));
const 자료실켜짐 = !!(자료실설정.사용 || 검수용);
// 가이드 글(/guide/): 자료/가이드설정.json 의 '사용'이 true 일 때만 만든다. 2026-10-09 영감 결정으로 끔(글 파일은 자료/가이드/ 에 그대로 보관).
const 가이드켜짐 = (() => { try { return JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '가이드설정.json'), 'utf8')).사용 === true; } catch (e) { return false; } })();
const 로그인설정 = (() => { try { return JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '로그인.json'), 'utf8')); } catch (e) { return {}; } })();
if (process.env.SITE_LOGIN) 로그인설정.서버 = process.env.SITE_LOGIN;   // 시험용: SITE_LOGIN=http://127.0.0.1:8787
const 로그인켜짐 = !!(로그인설정.서버 && (검수용 || 로그인설정.정식공개 === true));   // 검수 사이트에서만 먼저 보여 준다. 정식 공개는 영감이 허락한 뒤 '정식공개'를 true 로
const 커뮤니티 = 로그인켜짐 ? require('./커뮤니티페이지.js')({ 틀: (...a) => 틀(...a), 길, 쓰기 }) : null;
const 멤버십켜짐 = !!(로그인켜짐 && (검수용 || 로그인설정.멤버십공개 === true));   // 코치 크루 이용권(월 구독): 검수 사이트에서만 먼저 보인다. 토스 정기결제 승인 뒤 영감이 허락하면 로그인.json 에 '멤버십공개': true
const 멤버십 = 멤버십켜짐 ? require('./멤버십페이지.js')({ 틀: (...a) => 틀(...a), 길, 쓰기, 토스키: 검수용 ? (로그인설정.멤버십시험키 || '') : (로그인설정.멤버십라이브키 || '') }) : null;   // 정기결제는 빌링 전용 상점(bill_…)의 키를 쓴다. 전자책 키(상품.json)와 섞지 않는다
const 컨설팅켜짐 = !!(로그인켜짐 && 검수용);   // 지원사업 컨설팅(질문지·피드백): 결제 연결과 영감 승인 전에는 검수 사이트에서만 만든다
const 컨설팅 = 컨설팅켜짐 ? require('./컨설팅페이지.js')({ 틀: (...a) => 틀(...a), 길, 쓰기, 토스키: 검수용 ? (로그인설정.컨설팅시험키 || '') : (로그인설정.컨설팅라이브키 || '') }) : null;
const 로그인 = 로그인켜짐 ? require('./로그인페이지.js')({ 설정: { ...로그인설정, 판매서버: 상품설정.승인확인서버 }, 공고, 틀: (...a) => 틀(...a), 길, 막기, 쓰기, 멤버십: 멤버십켜짐, 검수용 }) : null;
const 검색등록 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '검색등록.json'), 'utf8'));
const 구글확인 = (!검수용 && /^[A-Za-z0-9_-]{20,80}$/.test(검색등록.구글서치콘솔 || '')) ? 검색등록.구글서치콘솔 : '';
const 네이버확인 = (!검수용 && /^[A-Za-z0-9_-]{20,80}$/.test(검색등록.네이버서치어드바이저 || '')) ? 검색등록.네이버서치어드바이저 : '';
const 광고설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '광고.json'), 'utf8'));
const 애드센스 = (!검수용 && 광고설정.애드센스 && 광고설정.애드센스.사용 && /^ca-pub-\d+$/.test(광고설정.애드센스.client)) ? 광고설정.애드센스.client : '';
const 광고사용 = !검수용 && !!광고설정.사용 && Object.values(광고설정.자리).some((v) => v.unit);
// 방문 통계(GoatCounter): 자료/통계.json 의 '사용'이 true 이고 '코드'(goatcounter.com 에서 만든 이름)가 있을 때만 정식 사이트에 넣는다.
const 통계설정 = (() => { try { return JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '통계.json'), 'utf8')); } catch (e) { return {}; } })();
const 통계코드 = (!검수용 && 통계설정.사용 === true && /^[a-z0-9-]{2,40}$/.test(통계설정.코드 || '')) ? 통계설정.코드 : '';
const 법 = require('./법률문서.js')(사업자, { 광고사용, 애드센스: !!애드센스, 통계사용: !!통계코드, 로그인: 로그인켜짐, 멤버십: 멤버십켜짐 });
// 카카오 애드핏 광고 칸. 켜져 있고 광고단위 번호가 있을 때만 그린다. 가림막(광고 표시)을 함께 둬서 광고임을 알린다.
const 광고칸 = (자리) => {
  const v = 광고사용 && 광고설정.자리[자리];
  if (!v || !v.unit || !/^DAN-[A-Za-z0-9]+$/.test(v.unit)) return '';
  return `<aside class="광고칸" aria-label="광고"><small>광고</small><ins class="kakao_ad_area" style="display:none;" data-ad-unit="${v.unit}" data-ad-width="${v.width}" data-ad-height="${v.height}"></ins></aside>`;
};
const 광고스크립트 = 광고사용 ? '<script async type="text/javascript" src="//t1.daumcdn.net/kas/static/ba.min.js"></script>' : '';

// ───────── 스타일 ─────────
const 스타일 = `
${로그인 ? 로그인.스타일 : ''}${커뮤니티 ? 커뮤니티.스타일 : ''}${멤버십 ? 멤버십.스타일 : ''}${컨설팅 ? 컨설팅.스타일 : ''}
:root{--bg:${bg};--면:${면};--ink:${ink};--sub:${sub};--브랜드:${brand};--브랜드글:${브랜드글};--깊음:${깊음};--연함:${연함};--아주연함:${아주연함};--선:${선};--바탕투명:${바탕투명}}
*{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","맑은 고딕",system-ui,sans-serif;line-height:1.6;-webkit-font-smoothing:antialiased;word-break:keep-all}
a{color:inherit}
:focus-visible{outline:3px solid var(--브랜드);outline-offset:2px;border-radius:6px}
.틀{max-width:980px;margin:0 auto;padding:0 18px}
mark{background:linear-gradient(transparent 58%,var(--연함) 58%);color:inherit}
i{font-style:normal}

.머리{position:sticky;top:0;z-index:30;background:var(--바탕투명);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--선)}
.머리 .틀{display:flex;align-items:center;gap:22px;height:56px}
.로고줄{display:flex;align-items:center;gap:9px;text-decoration:none;margin-right:auto}
.로고줄 img{display:block;width:36px;height:36px}
.글자로고{font-weight:900;font-size:18.5px;letter-spacing:-.03em;white-space:nowrap}
.글자로고 mark{padding:0 7px;border-radius:8px;margin-left:2px;background:var(--연함)}
.머리 nav{display:flex;gap:20px}
.머리 nav a{text-decoration:none;font-size:14.5px;font-weight:600;color:var(--sub)}
.머리 nav a:hover,.머리 nav a[aria-current]{color:var(--ink)}
.메뉴묶음{position:relative;display:inline-flex}.드롭{display:none}
@media (hover:hover) and (min-width:561px){.드롭{position:absolute;top:100%;left:50%;transform:translateX(-50%);padding-top:14px;z-index:40}.메뉴묶음:hover .드롭,.메뉴묶음:focus-within .드롭{display:block}.드롭상자{display:flex;flex-direction:column;min-width:176px;padding:8px;background:#fff;border:1px solid var(--선);border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.12)}.머리 nav .드롭상자 a{display:flex;align-items:center;gap:6px;padding:10px 12px;border-radius:9px;font-size:14.5px;font-weight:600;color:var(--ink);white-space:nowrap}.머리 nav .드롭상자 a:hover{background:color-mix(in srgb,var(--브랜드) 8%,#fff);color:var(--깊음)}.드롭상자 small{font-size:11px;font-weight:700;color:var(--깊음);background:color-mix(in srgb,var(--브랜드) 10%,#fff);border-radius:999px;padding:1px 7px}}
@media (max-width:560px){.머리 .틀{gap:8px}.로고줄{gap:6px}.로고줄 img{width:30px;height:30px}.글자로고{font-size:15.5px}.글자로고 mark{padding:0 5px}.머리 nav{gap:11px}.머리 nav a{font-size:13.5px}}

.영웅{padding:26px 0 14px}
.윗글{display:inline-block;font-size:12.5px;font-weight:800;padding:5px 12px;border-radius:999px;background:var(--브랜드);color:var(--브랜드글);margin:0 0 12px}
.영웅 h1{font-size:clamp(28px,6vw,44px);line-height:1.22;margin:0 0 10px;font-weight:900;letter-spacing:-.045em}
.영웅 .설명{font-size:15px;color:var(--sub);margin:0 0 16px;max-width:560px}
.검색줄{display:flex;gap:10px;max-width:560px}
.검색줄 input{flex:1;min-width:0;font:inherit;font-size:16px;padding:14px 18px;border:1.5px solid var(--ink);border-radius:16px;background:var(--면);color:var(--ink)}
.검색줄 input::placeholder{color:var(--sub)}
.수치{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;font-size:13px;color:var(--sub)}
.수치 span{background:var(--면);border:1px solid var(--선);border-radius:999px;padding:4px 12px}
.수치 b{color:var(--ink);font-weight:800}

.추천{margin:18px 0 8px}
.추천 .줄{display:flex;gap:12px;overflow-x:auto;scrollbar-width:none;padding:2px 0 4px;-webkit-overflow-scrolling:touch}
.추천 .줄::-webkit-scrollbar{display:none}
.추천 .줄,.띠줄{cursor:grab}.추천 .줄.끄는중,.띠줄.끄는중{cursor:grabbing;user-select:none}.추천 .장 img{-webkit-user-drag:none}
.추천 .장{flex:0 0 calc((100% - 36px) / 4);display:block;border-radius:16px;overflow:hidden;background:var(--연함);box-shadow:0 2px 10px rgba(0,0,0,.08);transition:transform .15s}
.추천 .장:hover{transform:translateY(-3px)}
.추천 .장 img{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover}
@media (max-width:900px){.추천 .장{flex-basis:calc((100% - 24px) / 3)}}
@media (max-width:560px){.추천 .줄{margin:0 -18px;padding-left:18px;padding-right:18px}.추천 .장{flex-basis:46%}}

.곧마감{margin:14px 0 6px}
.제목줄{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px}
.제목줄 h2{font-size:18px;margin:0;letter-spacing:-.03em;font-weight:900}
.글단추{font:inherit;font-size:13.5px;font-weight:800;color:var(--깊음);background:none;border:0;padding:4px 0;cursor:pointer}
.띠목록{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x proximity;padding:2px 2px 10px;margin:0 -18px;padding-left:18px;padding-right:18px;scrollbar-width:thin}
.미니{flex:none;width:236px;scroll-snap-align:start;background:var(--면);border:1px solid var(--선);border-radius:16px;padding:12px 14px;text-decoration:none;display:flex;flex-direction:column;gap:6px}
.미니:hover{border-color:var(--연함);box-shadow:0 5px 0 var(--아주연함)}
.미니 b{font-size:14.5px;line-height:1.42;font-weight:800;letter-spacing:-.02em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.미니 small{font-size:12.5px;color:var(--sub)}
.미니 .혜택{margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

.도구{position:sticky;top:56px;z-index:20;background:var(--바탕투명);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:10px 0 9px;border-bottom:1px solid var(--선)}
.칩줄{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.칩줄::-webkit-scrollbar{display:none}
.칩{flex:none;font:inherit;font-size:14px;font-weight:600;padding:8px 15px;border:1px solid var(--선);border-radius:999px;background:var(--면);color:var(--ink);cursor:pointer}
.칩[aria-pressed=true]{background:var(--브랜드);color:var(--브랜드글);border-color:var(--브랜드);font-weight:800}
.거름{padding-top:10px}
.거름 .칩{font-size:13.5px;padding:7px 13px}
.선택줄{display:flex;gap:8px;margin-top:8px}
.선택줄 select{flex:1;min-width:0;font:inherit;font-size:14.5px;padding:10px 12px;border:1px solid var(--선);border-radius:12px;background:var(--면);color:var(--ink)}
.개수줄{display:flex;align-items:center;justify-content:space-between;margin:14px 0 10px}
.개수{font-size:13.5px;color:var(--sub)}
.보기바꿈{display:flex;border:1px solid var(--선);border-radius:10px;overflow:hidden;background:var(--면)}
.보기바꿈 button{font:inherit;font-size:13px;font-weight:700;padding:6px 13px;border:0;background:transparent;color:var(--sub);cursor:pointer}
.보기바꿈 button[aria-pressed=true]{background:var(--ink);color:var(--bg)}

.목록{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:900px){.목록{grid-template-columns:1fr 1fr}}
.카드{display:block;background:var(--면);border:1px solid var(--선);border-radius:18px;padding:16px 18px;text-decoration:none;transition:transform .12s,box-shadow .12s}
.카드:hover{transform:translateY(-1px);box-shadow:0 5px 0 var(--아주연함);border-color:var(--연함)}
.카드[hidden]{display:none!important}
.위{display:flex;align-items:center;gap:8px;margin-bottom:9px;flex-wrap:wrap}
.디{display:inline-block;font-size:12.5px;font-weight:800;padding:3px 11px;border-radius:999px;background:var(--연함);color:var(--깊음);white-space:nowrap}
.디.급{background:var(--브랜드);color:var(--브랜드글)}
.디.끝{background:#E4E7EF;color:var(--sub)}
.마감안내{margin:0 0 20px;padding:15px 17px;border-radius:14px;background:#fff;border:1px solid #C9D0E0;font-size:15px;line-height:1.7}
.마감안내 b{display:block}
.접수중 ul{padding:0;list-style:none}
.접수중 li{padding:11px 0;border-bottom:1px solid #E4E7EF;line-height:1.5}
.접수중 li small{display:block;color:var(--sub);font-size:13px}
.마감일{font-size:13px;color:var(--sub)}
.카드 h3{font-size:17px;line-height:1.45;margin:0 0 7px;font-weight:800;letter-spacing:-.02em}
.곳{font-size:13.5px;color:var(--sub)}
.혜택{margin-top:8px;font-size:13.5px;font-weight:700;color:var(--깊음);line-height:1.45}
.라벨{display:inline-block;font-size:11px;font-weight:800;padding:1px 7px;border-radius:6px;background:var(--아주연함);color:var(--깊음);margin-right:6px;vertical-align:1px}
/* 간단(한 줄) 보기: 카드보다 절반쯤 낮아서 스크롤이 크게 줄어든다 */
.목록.간단 .카드{display:flex;align-items:flex-start;gap:12px;padding:11px 14px;border-radius:14px}
.목록.간단 .본{flex:1;min-width:0}
.목록.간단 .위{flex:none;flex-direction:column;align-items:flex-start;gap:3px;width:78px;margin:0}
.목록.간단 .마감일 i{display:none}
.목록.간단 .마감일{font-size:12px}
.목록.간단 .카드 h3{font-size:15.5px;margin:0 0 2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.목록.간단 .곳{font-size:12.5px}
.목록.간단 .혜택{margin-top:4px;font-size:12.5px}
.더보기{display:block;margin:18px auto 0;font:inherit;font-size:15px;font-weight:800;padding:13px 28px;border:1.5px solid var(--ink);border-radius:14px;background:transparent;color:var(--ink);cursor:pointer}
.없음{text-align:center;color:var(--sub);padding:46px 0}
.맨위{position:fixed;right:16px;bottom:18px;z-index:40;width:46px;height:46px;border-radius:50%;border:0;background:var(--ink);color:var(--bg);font-size:20px;line-height:1;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .2s}
.맨위.보임{opacity:1;pointer-events:auto}

.단추{display:inline-block;font:inherit;font-size:15px;font-weight:800;padding:13px 22px;border-radius:14px;text-decoration:none;border:0;cursor:pointer}
.단추.주{background:var(--브랜드);color:var(--브랜드글)}
.단추.준비{background:rgba(255,255,255,.14);color:inherit;cursor:default}

.상세{padding:22px 0 8px;max-width:720px}
.뒤로{display:inline-block;font-size:14px;font-weight:700;color:var(--sub);text-decoration:none;margin-bottom:14px}
.뒤로:hover{color:var(--ink)}
.상세 h1{font-size:clamp(24px,5vw,34px);line-height:1.35;margin:6px 0 18px;font-weight:900;letter-spacing:-.04em}
.정보{margin:0 0 20px;background:var(--면);border:1px solid var(--선);border-radius:18px;padding:6px 18px}
.정보 div{display:flex;gap:14px;padding:12px 0;border-bottom:1px solid var(--선)}
.정보 div:last-child{border-bottom:0}
.정보 dt{flex:none;width:76px;font-size:13.5px;color:var(--sub);font-weight:600}
.정보 dd{margin:0;font-size:15px;font-weight:600}
.정보 .혜택행 dd{color:var(--깊음);font-weight:800;font-size:16px}
.출처줄{font-size:13.5px;color:var(--sub);margin:-6px 2px 18px;line-height:1.7}
.출처줄 b{color:var(--ink)}
.요약{font-size:16px;line-height:1.75;margin:0 0 24px;padding:16px 18px;border-left:4px solid var(--브랜드);background:var(--아주연함);border-radius:0 14px 14px 0}
.요약.없음글{color:var(--sub);background:transparent;border-left-color:var(--선)}
.원문단추{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;font-size:17px;padding:17px 20px;border-radius:16px}
.원문단추.위쪽{margin:0 0 20px}
.안내{font-size:13.5px;color:var(--sub);margin:12px 2px 0}
.일반글{max-width:680px;padding:30px 0 10px}
.일반글 h1{font-size:clamp(26px,5vw,36px);letter-spacing:-.04em;margin:0 0 14px;font-weight:900}
.일반글 p{font-size:16px;line-height:1.8}
.일반글 .단추{margin-top:10px}

.법문서 h1{font-size:30px;margin:10px 0 4px}
.법문서 h2{font-size:18px;margin:26px 0 6px;letter-spacing:-.02em}
.법문서 h3{font-size:15.5px;margin:16px 0 4px}
.법문서 p,.법문서 li{font-size:15px;line-height:1.75}
.법문서 ul{margin:6px 0 0;padding-left:20px}
.법문서 .작은{font-size:13px;color:var(--sub)}
.바닥 .법링크{margin:10px 0 6px}
.바닥 .법링크 a{margin-right:14px;font-weight:700}
.바닥 .사업자{margin-top:8px;font-size:12px;opacity:.9}
.광고칸{margin:30px auto;text-align:center;min-height:0}
.광고칸 small{display:block;font-size:11px;color:var(--sub);margin-bottom:4px;letter-spacing:.05em}
.상품목록{display:grid;gap:12px;margin:14px 0}
.자료단추{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.복사칸{position:relative;margin:12px 0;background:var(--면);border:1px solid var(--선);border-radius:12px;padding:14px 76px 14px 16px}
.복사칸 pre{margin:0;white-space:pre-wrap;word-break:break-word;font:inherit;font-size:15px;line-height:1.75}
.복사칸 .복사{position:absolute;top:10px;right:10px;border:1px solid var(--선);background:var(--bg);border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;font-weight:700;color:var(--깊음);cursor:pointer}
.자료영웅{display:flex;align-items:flex-end;gap:12px;background:var(--아주연함);border:1px solid var(--선);border-radius:22px;padding:24px 20px 0 24px;overflow:hidden;margin:0 0 6px}
.자료영웅 .영웅글{flex:1;min-width:0;padding-bottom:24px}
.자료영웅 h1{margin:10px 0 8px;font-size:clamp(26px,5vw,34px);line-height:1.25}
.자료영웅 .리드{margin:0;font-size:15.5px}
.자료영웅 img{flex:0 0 auto;width:150px;height:auto;display:block}
@media (max-width:560px){.자료영웅{padding:18px 12px 0 18px}.자료영웅 img{width:96px}}
.자료글{counter-reset:카드}
.글카드{background:var(--면);border:1px solid var(--선);border-radius:20px;padding:18px 20px 12px;margin:14px 0}
.글카드 h2{display:flex;align-items:center;gap:10px;margin:0 0 10px;font-size:19px;line-height:1.35}
.글카드 h2::before{counter-increment:카드;content:counter(카드);flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:var(--브랜드);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px;font-weight:800}
.글카드 .표칸{margin:12px 0}
.글본문 a[target=_blank]{color:var(--깊음);text-decoration:underline;text-underline-offset:3px}
.글본문 a[target=_blank]::after{content:" ↗";font-size:.8em;opacity:.7}
.도구칸 .도구안내{margin:0 0 12px;font-size:13.5px;color:var(--sub)}
.도구칸 input,.도구칸 select,.도구칸 textarea{font:inherit;font-size:15px;padding:8px 10px;border:1px solid var(--선);border-radius:10px;background:var(--bg);color:inherit;max-width:100%}
.도구칸 textarea{width:100%;min-height:90px}
.도구칸 label{display:block;font-weight:700;font-size:14px;margin:10px 0 4px}
.도구칸 button{font:inherit;font-weight:700;border:0;border-radius:999px;padding:9px 16px;background:var(--브랜드);color:#fff;cursor:pointer}
.책상세{counter-reset:카드}
.책머리{display:flex;gap:22px;align-items:flex-start;margin:6px 0 16px}
.책머리 .상품이미지{width:200px;flex:none;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.16)}
.책머리글{min-width:0}.책머리글 h1{margin:0 0 6px;font-size:clamp(24px,4.6vw,32px);line-height:1.25}
.책머리글 .부제{margin:0 0 8px;color:var(--sub);font-size:15.5px}.책머리글 .저자줄{margin:0 0 10px;font-weight:700}
.책머리글 .가격{margin:6px 0}.책단추{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 0}
@media (max-width:560px){.책머리{flex-direction:column;align-items:center;text-align:center}.책머리 .상품이미지{width:170px}.책단추{justify-content:center}}
.책소개 p{margin:10px 0}.책소개 ul{margin:8px 0}.책목차{list-style:none;padding:0;margin:0}
.책목차 li{display:flex;flex-direction:column;gap:2px;padding:10px 0;border-bottom:1px solid var(--선)}.책목차 li:last-child{border-bottom:0}.책목차 li span{font-size:14px;color:var(--sub)}
.글그림{margin:18px 0;text-align:center}.글그림 img{max-width:min(100%,380px);height:auto;border-radius:14px;box-shadow:0 2px 12px rgba(0,0,0,.08)}
.글본문 h3.번호{display:flex;align-items:center;gap:10px;margin:22px 0 6px;font-size:17px}
.글본문 h3.번호 span{flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:var(--브랜드);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px}
.글본문 blockquote.예시{margin:8px 0;padding:9px 14px;background:var(--연함);border:0;border-radius:12px;font-size:14.5px}
.글본문 blockquote.영감말{margin:18px 0;padding:14px 18px;background:var(--연함);border:0;border-left:5px solid var(--브랜드);border-radius:14px}
.글본문 ul.체크목록{list-style:none;padding-left:0}
.글본문 li.체크{position:relative;padding:8px 10px 8px 38px;margin:6px 0;background:var(--면);border:1px solid var(--선);border-radius:10px}
.글본문 li.체크::before{content:"";position:absolute;left:12px;top:11px;width:16px;height:16px;border:2px solid var(--브랜드);border-radius:4px}
.표칸{overflow-x:auto;margin:14px 0;-webkit-overflow-scrolling:touch}
.표칸 table{border-collapse:collapse;width:100%;min-width:460px;font-size:14.5px}
.표칸 th,.표칸 td{border:1px solid var(--선);padding:9px 11px;text-align:left;vertical-align:top;line-height:1.6}
.표칸 th{background:var(--연함);font-weight:700}
.표칸 td:empty{height:38px}
.자료띠{margin:26px 0 8px;padding:16px 0 16px 16px;background:var(--아주연함);border:1px solid var(--선);border-radius:16px;overflow:hidden}
.띠머리{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-right:16px}
.띠머리 b{display:block;font-size:17px}.띠머리 span{font-size:13px;color:var(--sub)}
.띠줄{display:flex;gap:10px;margin-top:14px;padding:2px 16px 4px 0;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.띠줄::-webkit-scrollbar{display:none}
.띠카드{flex:0 0 190px;scroll-snap-align:start;display:flex;flex-direction:column;gap:5px;background:var(--면);border:1px solid var(--선);border-radius:14px;padding:13px 14px;text-decoration:none;color:inherit}
.띠카드:hover{border-color:var(--브랜드)}
.띠꼬리{display:flex;align-items:center;gap:6px}
.무료꼬리{text-decoration:none;font-style:normal;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:var(--연함);color:var(--깊음);vertical-align:middle}
.띠카드 em{align-self:flex-start;font-style:normal;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px}
.띠카드 em.종자료{background:var(--브랜드);color:#fff}.띠카드 em.종가이드{border:1px solid var(--브랜드);color:var(--깊음)}
.띠카드 b{font-size:14.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.띠카드 span{font-size:12.5px;color:var(--sub);line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.띠카드.준비중{opacity:.55}
.자료목록{display:grid;gap:12px;margin:16px 0}
.자료카드{display:flex;align-items:center;justify-content:space-between;gap:14px;background:var(--면);border:1px solid var(--선);border-radius:16px;padding:14px 16px;margin:10px 0}
.자료몸{display:flex;flex-direction:column;gap:3px;min-width:0}.자료몸 b{font-size:16px}.자료몸 span{font-size:14px;color:var(--sub);line-height:1.5}.자료몸 small{font-size:12px;color:var(--sub)}
.단추.준비{background:var(--선);color:var(--sub);cursor:default}.작은단추{padding:8px 14px;font-size:13.5px}
.관련자료{margin:30px 0 8px;padding:18px;border:1px solid var(--선);border-radius:18px;background:var(--면)}
.관련자료 h2{font-size:18px;margin:0 0 4px}.관련자료>p{margin:0 0 6px;font-size:14px;color:var(--sub)}.관련자료 .자료카드{background:var(--bg)}
.더자료{display:inline-block;margin-top:6px;font-size:14px;font-weight:700;color:var(--깊음)}
.가이드목록{display:grid;gap:12px;margin:16px 0}
.가이드카드{display:flex;flex-direction:column;gap:4px;background:var(--면);border:1px solid var(--선);border-radius:16px;padding:16px 18px;text-decoration:none;color:var(--ink)}
.가이드카드 b{font-size:17px;line-height:1.4}.가이드카드 span{font-size:14px;color:var(--sub);line-height:1.55}
/* 코치 노트·도구함 (2026-11-21) */
.게시판 h1{font-size:30px;line-height:1.3;margin:6px 0 4px;letter-spacing:-.03em}.게시판 .소개{margin:0 0 18px;color:var(--sub);font-size:15.5px;line-height:1.7}
.숨김{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.게시판바{display:flex;align-items:flex-end;justify-content:space-between;gap:14px 20px;flex-wrap:wrap;margin:6px 0 0}
.탭줄{display:flex;gap:22px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;max-width:100%}
.탭줄::-webkit-scrollbar{display:none}
.탭줄 button{font:inherit;font-size:15.5px;font-weight:700;color:var(--sub);background:none;border:0;border-bottom:3px solid transparent;padding:8px 0 9px;cursor:pointer;white-space:nowrap}
.탭줄 button[aria-pressed="true"]{color:var(--ink);border-bottom-color:var(--브랜드)}
.찾기줄{display:block;width:230px;max-width:100%}
.찾기줄 input{width:100%;box-sizing:border-box;height:40px;font:inherit;font-size:14.5px;padding:0 14px 0 38px;border:1px solid var(--선);border-radius:12px;background:var(--면) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.4' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") no-repeat 13px 50%;color:var(--ink)}
.찾기줄 input:focus{outline:none;border-color:var(--브랜드)}
.주제줄{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 0}
.주제줄 button{font:inherit;font-size:13px;padding:4px 12px;border-radius:999px;border:1px solid var(--선);background:var(--면);color:var(--sub);cursor:pointer}
.주제줄 button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:#fff}
.건수줄{margin:16px 0 8px;font-size:13.5px;color:var(--sub)}.건수줄 b{color:var(--ink)}
.게시판목록{border-top:2px solid var(--ink);margin:0 0 6px}
.행{display:grid;grid-template-columns:56px 104px minmax(0,1fr) 64px;align-items:center;gap:0 14px;padding:15px 10px;border-bottom:1px solid var(--선);text-decoration:none;color:var(--ink)}
.행.도구행{grid-template-columns:104px minmax(0,1fr) 64px}
.행[hidden]{display:none}
.행.머리줄{padding:10px 10px;font-size:12.5px;font-weight:700;color:var(--sub);background:color-mix(in srgb,var(--브랜드) 7%,#fff)}
.행.머리줄 .분류,.행.머리줄 .날짜,.행.머리줄 .번호{background:none;padding:0;color:var(--sub);font-size:12.5px}
a.행:hover{background:color-mix(in srgb,var(--브랜드) 7%,#fff)}
.행.공지행{background:color-mix(in srgb,var(--브랜드) 7%,#fff)}.행 .분류.공지분류{background:var(--브랜드);border-color:var(--브랜드);color:#fff}
.행 .번호{text-align:center;font-size:14px;color:var(--sub);font-variant-numeric:tabular-nums}
.행 .분류{justify-self:start;font-size:12px;font-weight:700;color:var(--깊음);background:color-mix(in srgb,var(--브랜드) 7%,#fff);border:1px solid color-mix(in srgb,var(--브랜드) 22%,#fff);padding:2px 10px;border-radius:999px;white-space:nowrap}
.행 .제목{display:flex;flex-direction:column;gap:3px;min-width:0}
.행 .제목 b{font-size:16.5px;font-weight:700;line-height:1.45;letter-spacing:-.01em}
.행 .제목 small{font-size:13.5px;color:var(--sub);line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.행 .날짜{text-align:center;font-size:13px;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.행.도구행 .날짜{color:var(--깊음);font-weight:700}
a.행:hover .제목 b{color:var(--깊음)}
.게시판목록.작게 .행:not(.도구행){grid-template-columns:104px minmax(0,1fr) 64px}.게시판목록.작게 .번호{display:none}.게시판목록.작게 .머리줄{display:none}
.쪽번호{display:flex;justify-content:center;gap:6px;margin:18px 0 4px}
.쪽번호 button{font:inherit;font-size:14px;min-width:36px;height:36px;border-radius:10px;border:1px solid var(--선);background:var(--면);color:var(--sub);cursor:pointer}
.쪽번호 button[aria-current="page"]{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700}
.없음글{text-align:center;padding:30px 0}
.글머리{margin:4px 0 16px;padding-bottom:14px;border-bottom:1px solid var(--선)}
.글머리 .분류표{display:inline-block;font-size:12.5px;font-weight:700;color:var(--깊음);background:color-mix(in srgb,var(--브랜드) 7%,#fff);border:1px solid color-mix(in srgb,var(--브랜드) 22%,#fff);padding:2px 11px;border-radius:999px}
.글머리 h1{font-size:28px;line-height:1.4;margin:10px 0 8px;letter-spacing:-.03em}
.글정보{display:flex;gap:0;font-size:13.5px;color:var(--sub)}
.글정보 span+span::before{content:"";display:inline-block;width:1px;height:11px;background:var(--선);margin:0 10px;vertical-align:-1px}
.처음이면{background:color-mix(in srgb,var(--브랜드) 7%,#fff);border:1px solid var(--선);border-radius:14px;padding:13px 16px;margin:0 0 6px}
.처음이면 b{display:block;margin-bottom:4px;color:var(--깊음);font-size:14.5px}
.처음이면 ol{margin:0;padding-left:20px;font-size:14.5px;line-height:1.85}.처음이면 a{color:var(--ink);font-weight:600}
.두칸{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 8px}
.두칸 .칸{display:flex;flex-direction:column;gap:4px;padding:16px;border-radius:14px;background:color-mix(in srgb,var(--브랜드) 7%,#fff);border:1.5px solid color-mix(in srgb,var(--브랜드) 22%,#fff);text-decoration:none;color:var(--ink)}
.두칸 .칸.도구칸{background:var(--면);border-color:var(--브랜드)}
.두칸 .칸 b{font-size:18px;color:var(--깊음)}.두칸 .칸 span{font-size:13px;color:var(--sub);line-height:1.5}
.노트구역{margin:24px 0 8px}.노트구역 h2{font-size:18px;margin:20px 0 0}
.노트글 .메타{font-size:13.5px;color:var(--sub);margin:0 0 14px}
.책배너{display:flex;gap:16px;align-items:center;border:1px solid var(--선);border-radius:16px;padding:16px;margin:26px 0;background:var(--면)}
.책배너 img{flex:0 0 92px;width:92px;height:auto;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.16)}
.책배너 .책글{display:flex;flex-direction:column;gap:4px;min-width:0;align-items:flex-start}
.책배너 .책표{font-size:12px;font-weight:800;color:var(--깊음);background:color-mix(in srgb,var(--브랜드) 7%,#fff);border:1px solid color-mix(in srgb,var(--브랜드) 22%,#fff);padding:2px 10px;border-radius:999px}
.책배너 b{font-size:17px;line-height:1.4}.책배너 p{margin:0;font-size:14.5px;line-height:1.65;color:var(--sub)}.책배너 small{font-size:12.5px;color:var(--sub)}
.책배너 .단추{margin-top:6px}.책배너.작게{padding:12px 14px}.책배너.작게 img{flex-basis:64px;width:64px}
.포트폴리오틀{margin:20px 0}.포트화면{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:16px;overflow:hidden;border:1px solid var(--선)}.포트화면 iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.포트줄{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0 6px}.포트줄 .단추{flex:1 1 180px;text-align:center;text-decoration:none}.포트줄 .단추.주,.노트글 .포트줄 a.단추.주{color:#fff}
.노트글 .글그림{margin:20px 0}.노트글 .글그림 img{max-width:100%;width:100%;box-shadow:none;border-radius:16px;border:1px solid var(--선)}
.노트글 p,.노트글 li{font-size:17px;line-height:1.9}
.노트글 h2{font-size:21px;line-height:1.45;margin:34px 0 10px;scroll-margin-top:72px}
.한줄요약{background:var(--면);border:1px solid var(--선);border-left:4px solid var(--브랜드);border-radius:10px;padding:13px 16px;margin:0 0 16px;font-size:16.5px;line-height:1.75}
.한줄요약 b{display:block;font-size:12.5px;color:var(--깊음);margin-bottom:2px}
.노트목차{border-left:3px solid var(--연함);padding:2px 0 2px 14px;margin:0 0 18px;font-size:14.5px;line-height:1.95}
.노트목차 summary{cursor:pointer;font-weight:700;color:var(--ink);padding:2px 0;list-style:none}.노트목차 summary::-webkit-details-marker{display:none}.노트목차 summary::after{content:' ▾';color:var(--sub)}.노트목차[open] summary{margin-bottom:6px}
.노트목차 .목차이름{display:block;font-weight:700;color:var(--ink);margin-bottom:2px}
.노트목차 a{display:block;color:var(--sub);text-decoration:none}.노트목차 a:hover{color:var(--깊음)}
.이전다음{margin:30px 0 14px;border-top:1px solid var(--ink)}
.이전다음 a,.이전다음 span{display:flex;align-items:center;gap:16px;padding:14px 8px;border-bottom:1px solid var(--선);text-decoration:none;color:var(--ink);min-width:0}
.이전다음 a:hover{background:color-mix(in srgb,var(--브랜드) 7%,#fff)}
.이전다음 em{flex:0 0 64px;font-style:normal;font-size:12.5px;font-weight:700;color:var(--sub)}
.이전다음 b{font-size:15px;font-weight:600;line-height:1.45;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.이전다음 span b{color:var(--sub);font-weight:400}
.목록줄{text-align:center;margin:0 0 18px}.목록줄 .단추{min-width:120px}
@media (max-width:560px){
 .게시판 h1{font-size:26px}.찾기줄{width:100%}
 .행{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"제목 제목" "분류 날짜";gap:8px 10px;padding:15px 4px}
 .행 .번호{display:none}.행 .제목{grid-area:제목}.행 .분류{grid-area:분류}.행 .날짜{grid-area:날짜;text-align:right}
 .행.머리줄{display:none}.행 .제목 small{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
 .행.도구행{grid-template-columns:minmax(0,1fr) auto}
 .게시판목록.작게 .행:not(.도구행){grid-template-columns:minmax(0,1fr) auto}
 .글머리 h1{font-size:24px}.이전다음 em{flex-basis:56px}
}
@media (max-width:480px){.머리 .틀{flex-wrap:wrap;height:auto;padding-top:8px;padding-bottom:2px;gap:0 8px}.머리 nav{order:3;width:100%;justify-content:space-between;gap:0;padding:2px 0 8px}.머리 nav a{font-size:13.5px;padding:4px 2px;white-space:nowrap}.머리 nav .긴{display:none}.노트글 h2{scroll-margin-top:100px}}
@media (max-width:360px){.머리 .틀{padding:8px 12px 2px}.머리 nav a{font-size:12.5px;padding:4px 0;letter-spacing:-.03em}}
.글본문 h1{font-size:28px;line-height:1.35;margin:10px 0 6px}.글본문 .리드{font-size:17px;color:var(--sub);margin:0 0 8px}
.글본문 h2{font-size:20px;margin:30px 0 8px;letter-spacing:-.02em}.글본문 h3{font-size:17px;margin:20px 0 6px}
.글본문 p,.글본문 li{font-size:16px;line-height:1.85}.글본문 ul,.글본문 ol{padding-left:22px;margin:8px 0}
.글본문 blockquote{margin:12px 0;padding:12px 16px;background:var(--연함);border-left:4px solid var(--브랜드);border-radius:8px;font-size:16px;line-height:1.8}
.상품카드{display:flex;flex-direction:column;gap:4px;background:var(--면);border:1px solid var(--선);border-radius:16px;padding:16px 18px;text-decoration:none;color:var(--ink)}
.상품카드 img{width:120px;height:auto;border-radius:10px;margin-bottom:6px}
.상품이미지{display:block;width:min(320px,100%);height:auto;border-radius:14px;margin:12px 0 4px;box-shadow:0 2px 12px rgba(0,0,0,.12)}
.상품카드 b{font-size:18px}.상품카드 span{font-size:14px;color:var(--sub)}.상품카드 em{font-style:normal;font-weight:900;color:var(--깊음)}
.상품상세 .가격{font-size:26px;font-weight:900;margin:6px 0}.상품상세 .가격 small{font-size:12px;font-weight:400;color:var(--sub)}
.구매폼{display:grid;gap:12px;margin:12px 0}.구매폼 label{display:grid;gap:4px;font-size:14px;font-weight:700}
.구매폼 input:not([type=checkbox]){font:inherit;padding:11px 12px;border:1px solid var(--선);border-radius:10px;background:var(--면)}
.구매폼 .동의{display:flex;align-items:center;gap:8px;font-weight:400}
.구매폼 .결제알림{color:#b00020;font-size:14px;margin:0}
.바닥{margin-top:52px;border-top:1px solid var(--선);padding:26px 0 40px;font-size:13px;color:var(--sub);line-height:1.8}
.바닥 a{color:var(--sub)}
@media (max-width:820px){input:not([type=checkbox]):not([type=radio]),select,textarea{font-size:16px!important}}
.공유단추{display:inline-flex;align-items:center;min-height:42px;margin:12px 0 0;padding:8px 16px;font:inherit;font-size:14px;font-weight:700;border:1px solid var(--선);border-radius:999px;background:var(--면);color:inherit;cursor:pointer}
.모음{margin-top:22px}.모음 h1{margin:0 0 6px;font-size:clamp(24px,5vw,32px);letter-spacing:-.04em}.모음 h1 small,.모음 h2 small{font-size:14px;font-weight:700;color:var(--sub)}
.모음설명{margin:0 0 12px;color:var(--sub);font-size:14px}.모음 h2{margin:26px 0 6px;font-size:19px}
.모음이동{display:flex;flex-wrap:wrap;gap:6px}.모음이동 a{padding:7px 12px;border:1px solid var(--선);border-radius:999px;background:var(--면);font-size:13.5px;font-weight:700;text-decoration:none;color:inherit}
.모음이동 a[aria-current]{background:${brand};border-color:${brand};color:#fff}
.모음 ul{list-style:none;margin:10px 0 0;padding:0;border:1px solid var(--선);border-radius:16px;background:var(--면);overflow:hidden}
.모음 li+li{border-top:1px solid var(--선)}.모음 li a{display:grid;gap:3px;padding:13px 16px;color:inherit;text-decoration:none}
.모음 li b{font-size:15.5px;line-height:1.45}.모음 li span{font-size:13.5px;font-weight:700;color:${brand}}.모음 li small{font-size:12.5px;color:var(--sub)}
`;

// ───────── 공통 틀 ─────────
// 스타일 파일이 바뀌면 주소가 달라지게 해서, 예전 스타일이 브라우저에 남아 화면이 깨지는 일을 막는다
const 새스타일 = ['홈.css', '목록.css'].map((f) => fs.readFileSync(path.join(뿌리, '홈화면', f), 'utf8')).join('\n');
const 스타일버전 = require('crypto').createHash('sha1').update(스타일 + 새스타일).digest('hex').slice(0, 8);
const 틀 = ({ 제목, 설명, 경로, 본문, 현재 = '', 스크립트 = '', 색인 = true }) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${막기(제목)}</title>
<meta name="description" content="${막기(설명)}">
<meta name="theme-color" content="${brand}">
${구글확인 ? `<meta name="google-site-verification" content="${구글확인}">` : ''}
${네이버확인 ? `<meta name="naver-site-verification" content="${네이버확인}">` : ''}
${통계코드 ? `<script data-goatcounter="https://${통계코드}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : ''}
${색인 && !검수용 ? '' : '<meta name="robots" content="noindex, nofollow">'}
<link rel="canonical" href="${주소}${경로}">
${검수용 ? '' : `<link rel="alternate" type="application/rss+xml" title="아티스트 코치 새 공고" href="${길('/rss.xml')}">`}
<link rel="icon" href="${길('/favicon.ico')}" sizes="any">
<link rel="icon" href="${길('/logo.svg')}" type="image/svg+xml">
<link rel="icon" href="${길('/icon-192.png')}" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${길('/icon-180.png')}">
<link rel="manifest" href="${길('/manifest.webmanifest')}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="아티스트 코치">
<meta property="og:title" content="${막기(제목)}">
<meta property="og:description" content="${막기(설명)}">
<meta property="og:url" content="${주소}${경로}">
<meta property="og:image" content="${주소}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="아티스트 코치 로고">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<link rel="stylesheet" href="${길('/style.css')}?v=${스타일버전}">
${애드센스 ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${애드센스}" crossorigin="anonymous"></script>` : ''}
</head>
<body>
<header class="머리"><div class="틀">
  <a class="로고줄" href="${길('/')}"><img src="${길('/logo.svg')}" alt="" width="36" height="36"><span class="글자로고">아티스트<mark>코치</mark></span></a>
  <nav><a href="${길('/notices/')}"${현재 === '공고' ? ' aria-current="page"' : ''}>공고</a>${자료실켜짐 ? `<a href="${길('/notes/')}"${현재 === '코치 노트' ? ' aria-current="page"' : ''}>코치노트</a><a href="${길('/tools/')}"${현재 === '도구함' ? ' aria-current="page"' : ''}>도구함</a>` : ''}${커뮤니티 ? `<span class="메뉴묶음"><a href="${길('/community/')}"${현재 === '커뮤니티' ? ' aria-current="page"' : ''} aria-haspopup="true">커뮤니티</a><span class="드롭"><span class="드롭상자"><a href="${길('/community/#notice')}">📢 공지</a><a href="${길('/community/#free')}">💬 자유게시판</a><a href="${길('/community/#ask')}">🔒 문의하기 <small>비공개</small></a><a href="${길('/community/#review')}">🏆 합격·후기</a></span></span></span>` : ''}${멤버십켜짐 ? `<a href="${길('/membership/library/')}" style="color:var(--깊음)">🔒 <span class="긴">코치 </span>라운지</a>` : ''}${컨설팅켜짐 ? `<a href="${길('/mentoring/')}"${현재 === '멘토링' ? ' aria-current="page"' : ''}>멘토링</a>` : ''}${스토어켜짐 ? `<a href="${길('/products/')}">스토어</a>` : ''}${로그인 ? 로그인.메뉴 : ''}</nav>
</div></header>
${로그인 ? 로그인.스크립트태그 : ''}
<main class="틀">
${본문}
</main>
<footer class="틀 바닥">
  <div><b>아티스트 코치</b> · artistcoach.kr · <a href="${인스타}" target="_blank" rel="noopener">인스타그램 @artistcoach_0gam</a></div>
  <div>공고 정보는 각 기관의 원문을 기준으로 정리합니다. 지원 전에는 꼭 원문 공고에서 조건과 마감을 다시 확인해 주세요.</div>
  <div class="법링크"><a href="${길('/about/')}">소개</a><a href="${길('/terms/')}">이용약관</a><a href="${길('/privacy/')}">개인정보처리방침</a><a href="${길('/refund/')}">환불 규정</a>${스토어켜짐 ? `<a href="${길('/my/')}">내 구매·다시 받기</a>` : ''}</div>
  <div class="사업자">${법.바닥정보}</div>
</footer>
${스크립트}
${본문.includes('data-share') ? `<script>(function(){document.querySelectorAll('[data-share]').forEach(function(b){b.addEventListener('click',function(){var u=location.origin+location.pathname;if(navigator.share){navigator.share({title:document.title,url:u}).catch(function(){});return}var 끝=function(){b.textContent='주소를 복사했어요'};if(navigator.clipboard){navigator.clipboard.writeText(u).then(끝,function(){prompt('주소를 복사하세요',u)})}else{prompt('주소를 복사하세요',u)}})})})();</script>` : ''}
${광고스크립트}
</body>
</html>
`;

// ───────── 카드 · 미니 ─────────
const 곳글 = (x) => [x.org, x.region, x.target && x.target + ' 대상'].filter(Boolean).map(막기).join(' · ');
const 혜택줄 = (x) => (x.benefit ? `<div class="혜택"><span class="라벨">지원</span>${막기(x.benefit)}</div>` : '');
const 카드 = (x) => `<a class="카드" href="${길(`/notice/${x.id}/`)}" data-cat="${막기(x.cat)}" data-region="${막기(x.region)}" data-target="${막기(x.target)}" data-deadline="${x.deadline}" data-text="${막기((x.title + ' ' + x.org + ' ' + (x.benefit || '')).toLowerCase())}">
  <div class="위"><span class="디${급함(x.deadline) ? ' 급' : ''}" data-d="${x.deadline}">${딱지글(x.deadline)}</span>${x.deadline === '상시' ? '' : `<span class="마감일">${마감글(x.deadline)}</span>`}</div>
  <div class="본"><h3>${막기(x.title)}</h3><div class="곳">${곳글(x)}</div>${혜택줄(x)}</div>
</a>`;
const 미니 = (x) => `<a class="미니" href="${길(`/notice/${x.id}/`)}" data-deadline="${x.deadline}"><span class="디${급함(x.deadline) ? ' 급' : ''}" style="align-self:flex-start" data-d="${x.deadline}">${딱지글(x.deadline)}</span><b>${막기(x.title)}</b><small>${막기(x.org)}${x.region ? ' · ' + 막기(x.region) : ''}</small>${혜택줄(x)}</a>`;

// ───────── 첫 화면 ─────────
const 분류목록 = [...new Set(공고.map((x) => x.cat).filter(Boolean))];
const 기간목록 = [['', '전체'], ['0', '오늘 마감'], ['3', '3일 이내'], ['7', '7일 이내'], ['30', '30일 이내'], ['상시', '상시 접수']];

const 첫화면스크립트 = `<script>
(function(){
  var 오늘=new Date();오늘.setHours(0,0,0,0);
  var 남은=function(d){return Math.round((new Date(d+'T00:00:00')-오늘)/86400000)};
  var 칸=document.getElementById('목록'), 카드들=[].slice.call(칸.children);
  var 쪽=20, 상태={글:'',분류:'',권역:'',대상:'',기간:'',보임:쪽,보기:'간단'};
  try{상태.보기=localStorage.getItem('보기')==='카드'?'카드':'간단'}catch(e){}
  // 오래된 빌드여도 마감 지난 공고는 숨기고, 딱지는 오늘 기준으로 다시 쓴다
  function 딱지고치기(c){
    var d=c.dataset.deadline;
    if(d!=='상시'&&남은(d)<0){c.remove();return false}
    var b=c.querySelector('.디');
    if(d!=='상시'){var n=남은(d);b.textContent=n===0?'오늘 마감':'D-'+n;b.classList.toggle('급',n<=3)}
    return true;
  }
  카드들=카드들.filter(딱지고치기);
  [].slice.call(document.querySelectorAll('.미니')).forEach(딱지고치기);
  function 채우기(id,키,이름){
    var 값=[];카드들.forEach(function(c){var v=c.dataset[키];if(v&&값.indexOf(v)<0)값.push(v)});
    값.sort(function(a,b){return a==='전국'?-1:b==='전국'?1:a.localeCompare(b,'ko')});
    var el=document.getElementById(id);값.forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent=v;el.appendChild(o)});
    el.onchange=function(){상태[이름]=el.value;상태.보임=쪽;그리기()};
  }
  채우기('권역','region','권역');채우기('대상','target','대상');
  document.getElementById('검색').addEventListener('input',function(e){상태.글=e.target.value.trim().toLowerCase();상태.보임=쪽;그리기()});
  function 칩묶음(선택자,키){
    var 칩들=[].slice.call(document.querySelectorAll(선택자));
    칩들.forEach(function(b){b.onclick=function(){
      상태[키]=b.dataset.v;상태.보임=쪽;
      칩들.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});그리기()}});
    return 칩들;
  }
  var 기간칩=칩묶음('#기간줄 .칩','기간'); 칩묶음('#분류줄 .칩','분류');
  [].forEach.call(document.querySelectorAll('.보기바꿈 button'),function(b){b.onclick=function(){
    상태.보기=b.dataset.v;try{localStorage.setItem('보기',상태.보기)}catch(e){}그리기()}});
  var 곧전체=document.getElementById('곧전체');
  if(곧전체)곧전체.onclick=function(){
    기간칩.forEach(function(x){x.setAttribute('aria-pressed',x.dataset.v==='7'?'true':'false')});
    상태.기간='7';상태.보임=쪽;그리기();document.getElementById('개수줄').scrollIntoView({behavior:'smooth',block:'start'})};
  document.getElementById('더보기').onclick=function(){상태.보임+=쪽;그리기()};
  function 기간맞음(c){
    var v=상태.기간;if(!v)return true;
    var d=c.dataset.deadline;if(v==='상시')return d==='상시';if(d==='상시')return false;
    var n=남은(d);return v==='0'?n===0:n<=+v;
  }
  function 그리기(){
    var 맞음=카드들.filter(function(c){
      return (!상태.분류||c.dataset.cat===상태.분류)&&(!상태.권역||c.dataset.region===상태.권역)&&(!상태.대상||c.dataset.target===상태.대상)&&기간맞음(c)&&(!상태.글||c.dataset.text.indexOf(상태.글)>=0)});
    카드들.forEach(function(c){c.hidden=true});
    맞음.forEach(function(c,i){c.hidden=i>=상태.보임});
    칸.className='목록 '+상태.보기;
    [].forEach.call(document.querySelectorAll('.보기바꿈 button'),function(b){b.setAttribute('aria-pressed',b.dataset.v===상태.보기?'true':'false')});
    document.getElementById('개수').textContent='공고 '+맞음.length+'건';
    document.getElementById('없음').hidden=맞음.length>0;
    var 남음=맞음.length-상태.보임;
    document.getElementById('더보기').hidden=남음<=0;
    document.getElementById('더보기').textContent='더 보기 (남은 '+남음+'건)';
  }
  var 맨위=document.getElementById('맨위');
  addEventListener('scroll',function(){맨위.classList.toggle('보임',scrollY>700)},{passive:true});
  맨위.onclick=function(){scrollTo({top:0,behavior:'smooth'})};
  그리기();
})();
</script>`;

const 가이드결과 = 가이드켜짐 ? require('./가이드페이지.js')({ 뿌리, 틀, 길, 막기, 쓰기, 광고칸 }) : { 경로목록: [], 글수: 0, 목록: [] };
const 자료실 = require('./자료실페이지.js')({ 상품설정, 스토어켜짐, 설정: 자료실설정, 검수용, 뿌리, 결과, 틀, 길, 막기, 쓰기, 광고칸, 가이드: 가이드결과.목록 });
const 새화면 = require('./새홈.js')({ 공고, 처음본날, 오늘글, 길, 막기, 쓰기, 뿌리, 멤버십켜짐, 서버: String(로그인설정.서버 || '').replace(/\/+$/, '') });
const 미니딱지스크립트 = `<script>(function(){var 오늘=new Date();오늘.setHours(0,0,0,0);[].slice.call(document.querySelectorAll('.미니')).forEach(function(c){var d=c.dataset.deadline;if(!d||d==='상시')return;var n=Math.round((new Date(d+'T00:00:00')-오늘)/86400000);if(n<0){c.remove();return}var b=c.querySelector('.디');if(b){b.textContent=n===0?'오늘 마감':'D-'+n;b.classList.toggle('급',n<=3)}})})();</script>`;
const 첫화면본문 = `
${새화면.홈스테이지}
${새화면.라운지구역}
${자료실.띠}
${광고칸('첫화면')}
${스토어켜짐 ? `<section class="추천" aria-label="스토어"><div class="제목줄"><h2>스토어</h2></div><div class="상품목록">${(상품설정.상품 || []).filter((p) => Number(p.가격) > 0 && !p.목록숨김).map((p) => `<a class="상품카드" href="${길(`/products/${p.id}/`)}">${p.이미지 ? `<img src="${길('/products/img/' + encodeURI(p.이미지))}" alt="${막기(p.이름)} 표지" width="800" height="1000">` : ''}<b>${막기(p.이름)}</b><span>${막기(p.한줄)}</span><em>${Number(p.가격).toLocaleString('ko-KR')}원</em></a>`).join('')}</div></section>` : ''}
</div></div>`;

쓰기('index.html', 틀({
  제목: '아티스트 코치 · 예술인을 위한 지원사업 공고',
  설명: `전국 예술 공고 ${공고.length}건을 오디션·단원, 강사 자리, 지원금·공모, 직원 채용으로 나눠 보여 드려요. 원문 링크와 함께 확인하세요.`,
  경로: '/', 본문: 첫화면본문, 현재: '공고', 스크립트: 새화면.홈스크립트 + 미니딱지스크립트,
}));

쓰기('notices/index.html', 틀({
  제목: '공고 목록 · 아티스트 코치',
  설명: `전국 예술 지원사업 공고 ${공고.length}건을 기관 순서(중앙·광역·시군구·민간)로 모았어요. 장르·지역·마감으로 좁혀 보세요.`,
  경로: '/notices/', 본문: 새화면.목록본문, 현재: '공고', 스크립트: 새화면.목록스크립트,
}));

// ───────── 공고 한 건마다 한 페이지 ─────────
// 공고 상세에 덧붙이는 자세한 안내글: 자료/공고추가글/<공고 번호>.md 가 있으면 요약 아래에 붙인다(예: 접수 방법·서류가 복잡한 큰 사업). 조사 봇이 매일 내보내는 공고.json 은 건드리지 않는다.
const 추가글 = (() => {
  const 폴더 = path.join(뿌리, '자료', '공고추가글');
  const { 변환: 추가변환 } = require('./마크다운.js')({ 막기, 길 });
  const 공개목록 = (() => { try { return JSON.parse(fs.readFileSync(path.join(폴더, '공개.json'), 'utf8')); } catch (e) { return []; } })();
  return (id) => {
    const p = path.join(폴더, `${id}.md`);
    if (!/^[A-Za-z0-9_-]+$/.test(id) || !fs.existsSync(p)) return '';
    if (!검수용 && !공개목록.includes(id)) return '';   // 정식 사이트에는 공개.json 에 번호를 적은 것만 나온다(검수 사이트에서는 모두 보임)
    const r = 추가변환(fs.readFileSync(p, 'utf8'), {});
    return r && r.본문 ? `<section class="일반글 글본문 공고추가글">${r.본문}</section>` : '';
  };
})();
// 요약이 한 줄이라도 있는 공고만 '충실한 페이지'로 본다. 요약이 없는 페이지는 사이트 안에서는 보이지만 검색 노출(색인)과 사이트맵에서는 뺀다.
const 충실한가 = (x) => !!(x.summary && x.summary.trim());
const 해날짜 = (d) => `${d.slice(0, 4)}년 ${날짜짧게(d)}`;
const 접수중목록 = (x) => {
  const 열림 = 공고.filter((y) => y.deadline === '상시' || 남은날(y.deadline) >= 3);
  const 고른 = [...열림.filter((y) => y.cat === x.cat), ...열림.filter((y) => y.cat !== x.cat)].slice(0, 5);
  if (!고른.length) return '';
  return `<section class="일반글 접수중"><h2>지금 접수 중인 공고</h2><ul>${고른.map((y) => `<li><a href="${길(`/notice/${y.id}/`)}">${막기(y.title)}</a><small>${막기(y.org)} · ${y.deadline === '상시' ? '상시 접수' : 날짜짧게(y.deadline) + ' 마감'}</small></li>`).join('')}</ul></section>`;
};
// 참가비·응모비를 내야 하는 공고는 글에 알려 준다. 금액이 같이 적혀 있을 때만(잘못 붙이지 않으려고).
const 돈드는가 = (x) => {
  const 글 = `${x.summary || ''} / ${x.benefit || ''}`;
  if (/(참가비|출품료|응모료|응모비|접수비|심사비)[은는이가]?\s*(전액\s*)?(없|무료|0원|지원)/.test(글)) return false;
  return /(참가비|출품료|응모료|응모비|접수비|심사비)[^./]{0,30}?\d[\d,]*\s*(만\s*)?(원|달러|유로|엔|파운드)/.test(글);
};
// "원문 공고에서 확인해 주세요" 같은 빈 문구는 칸에 넣지 않는다(첫 화면과 같은 기준, 2027-01-02)
const 빈말 = /원문|확인하지 못|확인해 주|공고에서 확인/;
const 알맹이 = (s) => String(s || '').split(', ').filter((p) => !빈말.test(p)).join(', ').replace(/^[ ,·]+|[ ,·]+$/g, '');
const 공고쪽 = (x, 끝) => {
  const 정보 = [
    알맹이(x.benefit) && ['지원 내용', 막기(알맹이(x.benefit)), '혜택행'],
    ['기관', 막기(x.org)],
    x.region && ['지역', 막기(x.region)],
    알맹이(x.target) && ['지원 대상', 막기(알맹이(x.target))],
    ['마감', x.deadline === '상시' ? '상시 접수' : 끝 ? 해날짜(x.deadline) : 날짜짧게(x.deadline)],
    x.posted && ['게시일', 날짜짧게(x.posted)],
  ].filter(Boolean);
  const 본문 = `<article class="상세">
  <a class="뒤로" href="${길('/notices/')}">← 공고 목록</a>
  <div class="위"><span class="디${끝 ? ' 끝' : 급함(x.deadline) ? ' 급' : ''}" data-d="${x.deadline}" id="딱지">${끝 ? '마감됨' : 딱지글(x.deadline)}</span></div>
  <h1>${막기(x.title)}</h1>
  ${끝 ? `<p class="마감안내"><b>${해날짜(x.deadline)}에 마감된 공고예요.</b>기록으로 남겨 둡니다. 같은 사업이 다시 열리는지는 기관 공지를 확인해 주세요. <a href="${길('/notices/')}">접수 중인 공고 보기 →</a></p>` : ''}
  <a class="단추 주 원문단추 위쪽" href="${막기(x.link)}" target="_blank" rel="noopener noreferrer">원문 보러 가기 <span aria-hidden="true">→</span></a>
  <dl class="정보">${정보.map(([이름, 값, 클래스]) => `<div${클래스 ? ` class="${클래스}"` : ''}><dt>${이름}</dt><dd>${값}</dd></div>`).join('')}</dl>
  <p class="출처줄"><span class="라벨">원문</span><b>${막기(x.org)}</b>의 공고 · ${막기(호스트(x.link))}${x.summary || x.benefit ? '<br>요약과 지원내용은 이 원문을 읽고 정리했어요.' : 끝 ? '' : '<br>이 공고의 요약은 원문을 읽고 정리하는 중이에요.'}</p>
  ${x.summary ? `<p class="요약">${막기(x.summary)}</p>` : 끝 ? '' : `<p class="요약 없음글">요약을 준비하고 있어요. 자세한 내용은 원문에서 확인해 주세요.</p>`}
  ${!끝 && 돈드는가(x) ? '<p class="안내"><b>참가비(응모비)를 내는 공고예요.</b> 금액과 환불 조건을 원문에서 확인한 뒤 신청하세요.</p>' : ''}
  ${추가글(x.id)}
  ${끝 ? '' : '<button type="button" class="공유단추" data-share>친구에게 보내기</button>'}
  ${로그인 && !끝 ? `<div style="margin-top:12px">${로그인.관심단추(x.id)}</div>` : ''}
  ${끝 ? '' : '<p class="안내">지원 조건, 금액, 마감 시각은 바뀔 수 있어요. 지원 전에 꼭 원문 공고에서 다시 확인해 주세요.</p>'}
</article>
${끝 ? 접수중목록(x) : ''}
${끝 ? '' : 자료실.관련(자료실설정['공고상세에_넣을_자료'] || [])}
${광고칸('공고상세')}
${끝 ? '' : `<script>(function(){var b=document.getElementById('딱지'),d=b.dataset.d;if(d==='상시')return;var o=new Date();o.setHours(0,0,0,0);var n=Math.round((new Date(d+'T00:00:00')-o)/86400000);b.textContent=n<0?'마감됨':n===0?'오늘 마감':'D-'+n;b.classList.toggle('급',n<=3)})();</script>`}`;
  쓰기(`notice/${x.id}/index.html`, 틀({
    // 학교 공고는 제목이 서로 같아서, 기관 이름이 제목에 없으면 뒤에 붙인다(검색 결과에서 구별되게, 2027-01-02)
    제목: `${끝 ? '[마감] ' : ''}${x.title}${x.title.replace(/\s/g, '').includes(String(x.org || '').replace(/\s/g, '').slice(0, 4)) ? '' : ` - ${x.org}`} · 아티스트 코치`,
    설명: `${x.org} · ${x.deadline === '상시' ? '상시 접수' : 끝 ? 해날짜(x.deadline) + ' 마감된 공고' : 날짜짧게(x.deadline) + ' 마감'} · ${알맹이(x.benefit) || x.summary || x.title}`.slice(0, 150),
    경로: `/notice/${x.id}/`, 본문,
    색인: 충실한가(x),   // 요약이 있어야 검색에 노출한다. 요약이 없으면 noindex
  }));
};
공고.forEach((x) => 공고쪽(x, false));
지난.forEach((x) => 공고쪽(x, true));

// ───────── 소개 · 404 ─────────
쓰기('about/index.html', 틀({
  제목: '소개 · 아티스트 코치', 설명: '아티스트 코치는 예술인을 위한 지원사업 공고를 기관 원문 기준으로 모아 정리합니다.', 경로: '/about/', 현재: '소개',
  본문: `<section class="일반글">
  <span class="윗글">아티스트 코치</span>
  <h1>예술인을 위한 지원사업,<br><mark>놓치지 않게</mark>.</h1>
  <p>전국 기관에 흩어진 지원사업 공고를 한곳에 모읍니다. 마감이 가까운 순서로 보여 드리고, 모든 공고에는 기관의 원문 링크를 함께 답니다.</p>
  <p>조건이나 금액은 바뀔 수 있어서, 지원하기 전에는 꼭 원문을 다시 확인해 주세요.</p>

  <h2>이 사이트가 하는 일</h2>
  <ul>
    <li>문화재단, 지자체, 문화예술 기관이 낸 지원사업·공모 공고를 모아 마감일 순서로 보여 드립니다.</li>
    <li>마감일과 기관 원문 링크가 확인된 공고만 올립니다. 마감이 지난 공고는 목록에서 빠지고, 공고 글은 '마감' 표시를 달고 남습니다.</li>
    <li>공고마다 기관 원문을 읽고 요약과 지원 내용을 정리합니다. 원문에서 확인한 사실만 적고, 확인하지 못한 금액은 비워 둡니다.</li>
    <li>다른 사이트의 요약을 옮기지 않으며, 링크는 항상 기관이 올린 원문으로 연결합니다.</li>
  </ul>

  <h2>누가 운영하나요</h2>
  <p>예술지원사업 정보를 전하는 <b>아티스트 코치</b>가 ${막기(사업자.상호)}의 이름으로 운영합니다. 인스타그램 <a href="${인스타}" target="_blank" rel="noopener">@artistcoach_0gam</a>에서도 매일 공고를 카드뉴스로 소개합니다.</p>

  <h2>정보가 틀렸다면</h2>
  <p>마감일이나 링크가 틀린 곳을 발견하시면 ${막기(사업자.이메일)}로 알려 주세요. 확인해서 고칩니다. 공고는 매일 아침 다시 정리됩니다.</p>

  <h2>이용 안내</h2>
  <p>사이트 이용에 관한 내용은 <a href="${길('/terms/')}">이용약관</a>과 <a href="${길('/privacy/')}">개인정보처리방침</a>을 참고해 주세요.</p>
  <a class="단추 주" href="${인스타}" target="_blank" rel="noopener">인스타그램에서 매일 소식 보기</a>
</section>`,
}));
const 고침 = (html) => html.replace(/href="\/(terms|privacy|refund)\/"/g, (m, k) => `href="${길('/' + k + '/')}"`);
[['terms', '이용약관', 법.약관], ['privacy', '개인정보처리방침', 법.방침], ['refund', '환불 규정', 법.환불]].forEach(([경로, 이름, 본문]) => {
  쓰기(`${경로}/index.html`, 틀({ 제목: `${이름} · 아티스트 코치`, 설명: `아티스트 코치 ${이름}`, 경로: `/${경로}/`, 본문: 고침(본문) }));
});
const 상품결과 = require('./상품페이지.js')({ 설정: 상품설정, 뿌리, 결과, 틀, 길, 막기, 쓰기, 사업자 });
const 모음결과 = require('./모음페이지.js')({ 공고, 처음본날, 오늘글, 길, 막기, 쓰기, 뿌리, 틀, 날짜짧게 });   // 짧은 주소 모음 /new/ /teach/ /incheon/ …
// 임시 공유 화면(암호로 잠근 것): 자료/임시공유/ 안의 폴더를 그대로 복사한다. 메뉴·사이트맵·robots 에는 넣지 않는다. 검수용에는 넣지 않는다.
// 만드는 법·내리는 법은 도구/임시공유올리기.js 맨 위 설명 참고. 폴더를 지우면 주소가 사라진다.
const 임시공유폴더 = path.join(뿌리, '자료', '임시공유');
if (!검수용 && fs.existsSync(임시공유폴더)) fs.cpSync(임시공유폴더, 결과, { recursive: true });
// 글에 끼워 넣는 정적 파일(예: 코치 노트의 움직이는 포트폴리오): 자료/정적/ 안의 폴더·파일이 결과 폴더에 같은 경로로 들어간다(검수용·정식 모두).
const 정적폴더 = path.join(뿌리, '자료', '정적');
if (fs.existsSync(정적폴더)) fs.cpSync(정적폴더, 결과, { recursive: true });
if (커뮤니티) 커뮤니티.만들기();
if (멤버십) 멤버십.만들기();
if (컨설팅) 컨설팅.만들기();
require('./서명페이지.js')({ 뿌리, 길, 쓰기, 막기 });   // 서명 받기 /sign/ (메뉴·사이트맵에 넣지 않는다)
require('./폼페이지.js')({ 뿌리, 길, 쓰기, 막기 });   // 공장 폼 /form/ (메뉴·사이트맵에 넣지 않는다)
require('./사진첩페이지.js')({ 뿌리, 길, 쓰기, 막기 });   // 사진첩 /album/ (메뉴·사이트맵에 넣지 않는다)
require('./알바페이지.js')({ 뿌리, 길, 쓰기, 막기 });   // 방청객 알바 /crew/ (메뉴·사이트맵에 넣지 않는다)
if (로그인) { 로그인.만들기(); console.log('  로그인 기능  켜짐 (' + 로그인.서버 + ')'); }
// 짧은 주소: artistcoach.kr/book/ → 전자책 판매 페이지 (카드뉴스 QR·프로필 링크용). 유입 표시(ref=card)가 붙어 방문 통계에서 구분된다.
if (스토어켜짐 && (상품설정.상품 || [])[0]) {
  const 첫상품 = 상품설정.상품.find((p) => Number(p.가격) > 0) || 상품설정.상품[0];
  const 가는곳 = 길(`/products/${첫상품.id}/`) + '?ref=card';
  쓰기('book/index.html', `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>아티스트 코치 전자책</title><meta http-equiv="refresh" content="0;url=${가는곳}"><link rel="canonical" href="${주소}${길(`/products/${첫상품.id}/`)}"></head><body><p><a href="${가는곳}">전자책 보러 가기</a></p><script>location.replace(${JSON.stringify(가는곳)}+(location.search?'&'+location.search.slice(1):''))</script></body></html>`);
}
쓰기('404.html', 틀({
  제목: '페이지를 찾을 수 없어요 · 아티스트 코치', 설명: '페이지를 찾을 수 없어요.', 경로: '/404.html', 색인: false,
  본문: `<section class="일반글"><h1>찾는 페이지가 없어요.</h1><p>공고가 내려갔거나 주소가 바뀌었을 수 있어요.</p><a class="단추 주" href="${길('/')}">공고 목록으로 가기</a></section>`,
}));

// ───────── 스타일 · 로고 · 아이콘 · 검색엔진용 파일 ─────────
쓰기('style.css', 스타일.trim() + '\n' + 새스타일 + '\n');
쓰기('logo.svg', 로고SVG());
쓰기('logo-mono.svg', 로고SVG(ink));
쓰기('manifest.webmanifest', JSON.stringify({
  name: '아티스트 코치', short_name: '아티스트 코치', lang: 'ko', start_url: 길('/') + (기준 ? '' : ''), display: 'standalone',
  background_color: bg, theme_color: brand,
  icons: [{ src: 길('/icon-192.png'), sizes: '192x192', type: 'image/png' }, { src: 길('/icon-512.png'), sizes: '512x512', type: 'image/png' }],
}, null, 2));
if (애드센스) 쓰기('ads.txt', `google.com, pub-${애드센스.replace('ca-pub-', '')}, DIRECT, f08c47fec0942fa0
`);
쓰기('robots.txt', 검수용 ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${주소}/sitemap.xml\n`);
if (검수용 && process.env.SITE_CNAME) 쓰기('CNAME', process.env.SITE_CNAME.trim() + '\n');
// 마감된 공고도 페이지가 남으므로 사이트맵에 넣는다(2026-12-24). 마감된 글의 고친 날짜는 마감일로 적는다.
쓰기('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  ['/', '/notices/', '/about/', '/terms/', '/privacy/', '/refund/', ...가이드결과.경로목록, ...자료실.경로목록, ...상품결과.경로목록, ...모음결과.경로목록,...공고.filter(충실한가).map((x) => `/notice/${x.id}/`)].map((u) => `  <url><loc>${주소}${u}</loc><lastmod>${오늘글}</lastmod></url>`)
    .concat(지난.filter(충실한가).map((x) => `  <url><loc>${주소}/notice/${x.id}/</loc><lastmod>${x.deadline}</lastmod></url>`)).join('\n') + `\n</urlset>\n`);

// 새 공고 알림 파일(RSS). 네이버 서치어드바이저에 등록하면 새 공고를 더 빨리 가져간다(2027-01-02).
if (!검수용) {
  const 새글 = 공고.filter(충실한가)
    .map((x) => ({ x, 날: 처음본날.get(x.id) || x.posted || 오늘글 }))
    .sort((a, b) => b.날.localeCompare(a.날)).slice(0, 60);
  쓰기('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n<title>아티스트 코치 새 공고</title>\n<link>${주소}/notices/</link>\n<description>예술인을 위한 지원사업·오디션·채용 공고</description>\n<language>ko</language>\n` +
    새글.map(({ x, 날 }) => `<item><title>${막기(`${x.title} - ${x.org}`)}</title><link>${주소}/notice/${x.id}/</link><guid>${주소}/notice/${x.id}/</guid><pubDate>${new Date(`${날}T09:00:00+09:00`).toUTCString()}</pubDate><description>${막기(`${x.deadline === '상시' ? '상시 접수' : 날짜짧게(x.deadline) + ' 마감'} · ${x.summary}`)}</description></item>`).join('\n') + `\n</channel></rss>\n`);
}

const 원본 = path.join(뿌리, '원본');
if (fs.existsSync(원본)) fs.readdirSync(원본).forEach((f) => fs.copyFileSync(path.join(원본, f), path.join(결과, f)));

// 스크립트·스타일 주소에 내용 꼬리표(?v=)를 붙인다. 정식 사이트(GitHub Pages)는 파일을 10분 동안 브라우저에 저장해 두라고 알려서,
// 꼬리표가 없으면 푸시 직후에도 폰·인앱 브라우저가 옛 .js 를 계속 쓴다(2026-12-17 영감 "홈페이지가 안 바뀐다"). 내용이 바뀌면 꼬리표가 바뀌어 새 html 을 받는 즉시 새 파일을 받는다.
{
  const 꼬리표캐시 = {};
  const 꼬리표 = (주소) => {
    if (주소 in 꼬리표캐시) return 꼬리표캐시[주소];
    const 상대 = 기준 && 주소.startsWith(기준 + '/') ? 주소.slice(기준.length) : 주소;
    let v = '';
    try { v = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(결과, decodeURIComponent(상대)))).digest('hex').slice(0, 8); } catch (e) { v = ''; }
    return (꼬리표캐시[주소] = v);
  };
  const 훑기 = (폴더) => fs.readdirSync(폴더, { withFileTypes: true }).forEach((d) => {
    const 경로 = path.join(폴더, d.name);
    if (d.isDirectory()) return 훑기(경로);
    if (!d.name.endsWith('.html')) return;
    const 원래 = fs.readFileSync(경로, 'utf8');
    const 바뀜 = 원래.replace(/(<script\b[^>]*\bsrc="|<link\b[^>]*\bhref=")(\/[^"?#]*\.(?:js|css))(")/g, (m, 앞, 주소, 뒤) => {
      const v = 꼬리표(주소);
      return v ? `${앞}${주소}?v=${v}${뒤}` : m;
    });
    if (바뀜 !== 원래) fs.writeFileSync(경로, 바뀜);
  });
  훑기(결과);
}

const 요약수 = 공고.filter((x) => x.summary).length, 혜택수 = 공고.filter((x) => x.benefit).length;
console.log(`\n  사이트를 만들었습니다 → ${결과}`);
console.log(`  색       ${색설정.이름}  (브랜드 ${brand}, 단추 글씨 ${브랜드글 === ink ? '갈색' : '흰색'} ${대비(브랜드글, brand).toFixed(1)}, 링크 ${깊음} ${대비(깊음, 흰).toFixed(1)})`);
console.log(`  원문이 아니라 뺀 공고  ${가림.length}건 (모음 사이트 링크·기관명). 원문 링크로 바뀌면 저절로 올라간다`);
console.log(`  마감된 공고 글  ${지난.length}건 (검색 노출 ${지난.filter(충실한가).length}건)`);
console.log(`  공고     ${공고.length}건 (상시 ${상시수}건, 7일 이내 ${곧마감.length}건)  ·  요약 ${요약수}건  ·  지원내용 ${혜택수}건  ·  기준일 ${오늘글}\n`);
