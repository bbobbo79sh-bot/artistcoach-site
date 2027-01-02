// 첫 화면("무엇을 찾고 계세요?")과 공고 목록(/notices/)을 만든다. 만들기.js 가 불러 쓴다.
// 화면 조각은 홈화면/ 폴더(홈.css · 찾기.js · 목록.css · 목록.js · 분류.js)에 있다. 홈.js · kmap.js(점그림·지도)는 2026-12-31 에 뺐고 파일만 남겨 두었다.
const fs = require('fs');
const path = require('path');

module.exports = ({ 공고, 처음본날 = new Map(), 오늘글, 길, 막기, 쓰기, 뿌리, 멤버십켜짐, 서버 = '' }) => {
  const 읽기 = (f) => fs.readFileSync(path.join(뿌리, '홈화면', f), 'utf8');


  // 자바스크립트 파일은 assets/ 로 내보낸다
  ['분류.js', '찾기.js', '목록.js'].forEach((f) => 쓰기('assets/' + f, 읽기(f)));

  const 자료 = 공고.map((x) => ({ id: x.id, org: x.org, region: x.region || '', title: x.title, deadline: x.deadline, target: x.target || '', cat: x.cat || '' }));
  const 데이터 = `<script>window.NOTICES=${JSON.stringify(자료).replace(/</g, '\\u003c')};window.TODAY=${JSON.stringify(오늘글)};window.__BASE=${JSON.stringify(길(''))};</script>`;
  const 글꼴 = '<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">';

  // 첫 화면 자료: 받는 것·대상·분야·처음 올라온 날까지 담아 따로 내보낸다
  // '원문에서 확인해 주세요' 같은 빈 문구는 보여 주지 않는다
  const 빈말 = /원문|확인하지 못|확인해 주세요|확인해 주|공고에서 확인/;
  const 알맹이 = (s) => String(s || '').split(', ').filter((p) => !빈말.test(p)).join(', ').replace(/^[ ,·]+|[ ,·]+$/g, '');
  const 분야 = {
    '연극·뮤지컬': /연극|뮤지컬|배우(?![고는며기면려])|극단|희곡|연기(?![될됩되돼])/,
    '음악': /음악|클래식|오케스트라|교향|관현악|성악|합창|피아노|바이올린|첼로|연주|실용음악|밴드|재즈|가수|작곡|악기|우쿨렐레|기타\s*강사/,
    '국악·전통': /국악|판소리|민요|풍물|농악|사물놀이|난타|가야금|거문고|해금|아쟁|전통\s*(예술|음악|연희|공연|무용|춤)|연희|무형(유산|문화)/,
    '무용': /무용|발레|안무|댄스|현대춤|전통춤/,
    '미술·공예': /미술|전시|시각예술|회화|조각|공예|캘리|갤러리|디자인|사진(작가|전(?!송)|\s*촬영|예술)|도예/,
    '문학': /문학|소설|시인|수필|출판|신춘/,
    '영상': /영화|영상|애니메이션|다큐|웹툰|만화/,
  };
  const 홈자료 = 공고.map((x) => {
    const 요약 = String(x.summary || '');
    const 글 = [x.title, x.org, x.target || '', 요약].join(' ');
    let gain = 알맹이(x.benefit);
    if (!gain) { const m = /모집 분야에 (.+?) 등이 있어요/.exec(요약); if (m) gain = '모집 분야: ' + m[1]; }
    let who = 알맹이(x.target);
    if (who === '전체' || who === '개인') who = '';
    return { id: x.id, org: x.org, region: x.region || '', title: x.title, deadline: x.deadline, cat: x.cat || '', gain, who,
      genre: Object.keys(분야).filter((k) => 분야[k].test(글)), first: 처음본날.get(x.id) || '', find: 요약 };
  });
  쓰기('assets/홈자료.js', `window.NOTICES=${JSON.stringify(홈자료).replace(/</g, '\\u003c')};window.TODAY=${JSON.stringify(오늘글)};window.GENRES=${JSON.stringify(Object.keys(분야))};window.__BASE=${JSON.stringify(길(''))};`);

  const 홈스크립트 = `<script src="${길('/assets/홈자료.js')}"></script>
<script src="${길('/assets/분류.js')}"></script>
<script src="${길('/assets/찾기.js')}"></script>`;
  const 목록스크립트 = `${데이터}
<script src="${길('/assets/분류.js')}"></script>
<script src="${길('/assets/목록.js')}"></script>`;

  const 홈스테이지 = `<div class="새홈">${글꼴}
<div class="찾기">
<section id="찾기홈">
  <p class="찾-live" id="찾-live"></p>
  <h1>무엇을 찾고 계세요?</h1>
  <div class="찾-고르기">
    <div class="찾-내"><label>내 분야<select id="찾-분야"></select></label><label>내 지역<select id="찾-지역"></select></label></div>
    <form class="찾-검색" id="찾-폼" role="search"><input id="찾-q" type="search" placeholder="단어로 찾기 (합창, 방과후, 레지던시…)" aria-label="단어로 찾기"><button>찾기</button></form>
  </div>
  <div class="찾-문들" id="찾-문들"></div>
  <p class="찾-곁"><a href="${길('/notices/')}">전체 공고 목록 보기 →</a><a href="${길('/new/')}">이번 주 새 공고 →</a><button type="button" id="찾-기타" hidden></button></p>
  <noscript><p><a href="${길('/notices/')}">전체 공고 목록 보기</a></p></noscript>
  <div class="찾-상자"><h2><span id="찾-새제목">새로 올라온 공고</span><small id="찾-새곁"></small></h2><div class="찾-목록 찾-두줄" id="찾-새"></div><button type="button" class="찾-더" id="찾-새더" hidden></button></div>
</section>
<section id="찾기목록" hidden>
  <div class="찾-위"><button type="button" class="찾-뒤로" id="찾-뒤로">‹ 처음으로</button><span class="찾-live" id="찾-건수"></span></div>
  <h2 id="찾-제목"></h2>
  <nav class="찾-갈래" id="찾-갈래" aria-label="공고 종류"></nav>
  <div class="찾-내"><label>내 분야<select id="찾-분야2"></select></label><label>내 지역<select id="찾-지역2"></select></label></div>
  <div class="찾-순서" id="찾-순서"></div>
  <div class="찾-상자"><h2 id="찾-머리1" hidden></h2><div class="찾-목록" id="찾-1"></div><button type="button" class="찾-더" id="찾-1더" hidden></button></div>
  <div class="찾-상자" id="찾-상자2"><h2 id="찾-머리2"></h2><p>낼 수 있는지는 원문에서 확인해 주세요.</p><div class="찾-목록" id="찾-2"></div><button type="button" class="찾-더" id="찾-2더" hidden></button></div>
  <div class="찾-상자" id="찾-상자3"><h2 id="찾-머리3"></h2><p>지역이 적혀 있지 않아요. 원문에서 확인해 주세요.</p><div class="찾-목록" id="찾-3"></div><button type="button" class="찾-더" id="찾-3더" hidden></button></div>
</section>
</div>
<div class="찾-띠"><b>● 새로 올라옴</b><div class="찾-흐름칸"><div class="찾-흐름" id="찾-흐름"></div></div></div>
</div>
<div class="새홈"><div class="아래" id="아래">`;

  // 라운지에 실제로 올라간 글 제목만 서버에서 받아 보여 준다(없는 글을 미리 걸어 두지 않는다). 받지 못하면 구역을 숨긴다.
  const 라운지구역 = 멤버십켜짐 ? `<section class="라운지구역" id="라운지" hidden><h2>🔒 코치 라운지</h2><p class="d2">코치 크루가 되면 들어올 수 있는 전용 게시판이에요. 제목은 누구나 볼 수 있지만, 안에 든 이야기는 크루에게만 열려요.</p>
<div class="g4" id="라운지글"></div>
<a class="크루단추" href="${길('/membership/')}">코치 크루 되기 →</a></section>
<script>(function(){var S='${막기(서버)}',sec=document.getElementById('라운지'),g=document.getElementById('라운지글');if(!S||!sec)return;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
fetch(S+'/library/preview').then(function(r){return r.json()}).then(function(j){var a=(j&&j.글)||[];if(!a.length)return;g.innerHTML=a.slice(0,4).map(function(x){return'<div class="잠긴"><span class="lk">🔒</span><div class="t">'+esc(x.제목)+'</div><span class="m">크루 전용'+(x.날짜?' · '+esc(x.날짜):'')+'</span></div>'}).join('');sec.hidden=false}).catch(function(){})})();</script>` : '';

  const 목록본문 = `<div class="새목록">${글꼴}
<h1>공고 <small>NOTICES</small></h1><p class="d2">중앙 정부·공공기관 → 광역 → 시·군·구 → 민간 순서로 모았어요. 마감이 아니라 <b>기관 순서</b>가 먼저예요. 공고마다 기관의 원문 링크로 이어져요.</p>
<p class="d2">바로가기: <a href="${길('/new/')}">이번 주 새 공고</a> · <a href="${길('/incheon/')}">인천</a> · <a href="${길('/gyeonggi/')}">경기</a> · <a href="${길('/seoul/')}">서울</a> · <a href="${길('/gugak/')}">국악</a> · <a href="${길('/teach/')}">강사</a></p>
<div class="tools"><div class="fr fr-접"><b>장르</b><span id="fF"></span></div><div class="fr fr-접"><b>지역</b><span id="fR"></span></div><div class="fr fr-구분"><b>구분</b><span id="fK"></span></div><div class="fr fr-접"><b>마감</b><span id="fP"></span></div><div class="fr fr-접"><b>기관별</b><span id="fJ"></span></div><div class="fr fr-검색"><b>검색</b><input class="sr" id="q" placeholder="공고 이름이나 기관 이름" aria-label="공고 검색"></div><button type="button" class="고르기" id="고르기" aria-expanded="false">분야·지역·마감 고르기</button></div>
<div id="list"></div><div class="note" id="cn"></div></div>`;

  return { 홈스테이지, 홈스크립트, 라운지구역, 목록본문, 목록스크립트 };
};
