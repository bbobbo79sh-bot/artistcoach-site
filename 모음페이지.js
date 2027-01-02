// 짧은 주소의 모음 화면: /new/(이번 주 새 공고) · /audition/ · /teach/ · /grant/ · /job/ · /gugak/ · /incheon/ · /gyeonggi/ · /seoul/
// 검색에서 "인천 강사 모집"처럼 찾는 사람이 바로 들어오고, 카톡·인스타에 주소 한 줄로 보낼 수 있게 한다(2027-01-02).
// 종류(오디션·강사·지원·채용)는 첫 화면과 같은 규칙(홈화면/분류.js)으로 가른다. 만들기.js 가 불러 쓴다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

module.exports = ({ 공고, 처음본날, 오늘글, 길, 막기, 쓰기, 뿌리, 틀, 날짜짧게 }) => {
  const 상자 = { window: { NOTICES: 공고.map((x) => ({ id: x.id, org: x.org, region: x.region || '', title: x.title, deadline: x.deadline, target: x.target || '', cat: x.cat || '' })), TODAY: 오늘글 } };
  vm.runInNewContext(fs.readFileSync(path.join(뿌리, '홈화면', '분류.js'), 'utf8'), 상자);
  const 종류 = new Map(상자.window.AC.ALL.map((x) => [x.id, x._k]));

  const 갈래 = [['오디션', '오디션·단원'], ['강사', '강사 자리'], ['지원', '지원금·공모'], ['채용', '직원 채용'], ['위원', '위원 모집'], ['기관', '단체·기관 대상']];
  const 본날 = (x) => 처음본날.get(x.id) || 오늘글;
  const 새순 = (a, b) => 본날(b).localeCompare(본날(a)) || (a.deadline === '상시') - (b.deadline === '상시') || a.deadline.localeCompare(b.deadline);
  const 일주일전 = new Date(Date.parse(오늘글) - 6 * 86400000).toISOString().slice(0, 10);
  const 국악 = /국악|판소리|민요|풍물|농악|사물놀이|난타|가야금|거문고|해금|아쟁|전통\s*(예술|음악|연희|공연|무용|춤)|연희|무형(유산|문화)/;

  const 화면 = [
    { 주소: 'new', 짧: '새 공고', 이름: '이번 주 새 공고', 설명: '최근 7일 동안 새로 올라온 예술인 공고예요.', 고름: (x) => 본날(x) >= 일주일전 },
    { 주소: 'audition', 짧: '오디션', 이름: '오디션·단원 모집', 설명: '배우·연주자·무용수·합창단원을 뽑는 공고예요.', 고름: (x) => 종류.get(x.id) === '오디션' },
    { 주소: 'teach', 짧: '강사', 이름: '예술 강사 모집', 설명: '학교·센터·문화원에서 예술을 가르치는 자리예요.', 고름: (x) => 종류.get(x.id) === '강사' },
    { 주소: 'grant', 짧: '지원금', 이름: '예술 지원금·공모', 설명: '창작비·상금·발표 기회·레지던시 공고예요.', 고름: (x) => 종류.get(x.id) === '지원' },
    { 주소: 'job', 짧: '채용', 이름: '문화예술 채용', 설명: '재단·공연장·미술관 일자리예요.', 고름: (x) => 종류.get(x.id) === '채용' },
    { 주소: 'gugak', 짧: '국악', 이름: '국악·전통 공고', 설명: '국악·전통예술 분야의 지원금·오디션·강사·채용 공고예요.', 고름: (x) => 국악.test([x.title, x.org, x.target, x.summary].join(' ')) },
    { 주소: 'incheon', 짧: '인천', 이름: '인천 예술인 공고', 설명: '인천에서 뜬 지원금·오디션·강사·채용 공고예요.', 고름: (x) => x.region === '인천' },
    { 주소: 'gyeonggi', 짧: '경기', 이름: '경기 예술인 공고', 설명: '경기에서 뜬 지원금·오디션·강사·채용 공고예요.', 고름: (x) => x.region === '경기' },
    { 주소: 'seoul', 짧: '서울', 이름: '서울 예술인 공고', 설명: '서울에서 뜬 지원금·오디션·강사·채용 공고예요.', 고름: (x) => x.region === '서울' },
  ];
  const 이동 = (지금) => `<nav class="모음이동">${화면.map((s) => `<a href="${길(`/${s.주소}/`)}"${s.주소 === 지금 ? ' aria-current="page"' : ''}>${s.짧}</a>`).join('')}<a href="${길('/notices/')}">전체</a></nav>`;
  const 한줄 = (x) => `<li><a href="${길(`/notice/${x.id}/`)}"><b>${막기(x.title)}</b>${x.benefit && !/원문|확인/.test(x.benefit) ? `<span>${막기(x.benefit)}</span>` : ''}<small>${막기(x.org)}${x.region ? ' · ' + 막기(x.region) : ''} · ${x.deadline === '상시' ? '상시 접수' : 날짜짧게(x.deadline) + ' 마감'}</small></a></li>`;

  const 경로목록 = [];
  for (const s of 화면) {
    const 목록 = 공고.filter(s.고름).sort(새순);
    const 묶음 = 갈래.map(([k, 이름]) => [이름, 목록.filter((x) => 종류.get(x.id) === k)]).filter(([, a]) => a.length);
    // 한 갈래뿐인 화면은 갈래 제목을 빼고 바로 늘어놓는다
    const 본문 = `<section class="모음">
<h1>${s.이름} <small>${목록.length}건</small></h1>
<p class="모음설명">${s.설명} 기관 원문 링크와 함께 보여 드려요. (${날짜짧게(오늘글)} 기준)</p>
${이동(s.주소)}
<button type="button" class="공유단추" data-share>이 목록 보내기</button>
${목록.length ? 묶음.map(([이름, a]) => `${묶음.length > 1 ? `<h2>${이름} <small>${a.length}건</small></h2>` : ''}<ul>${a.map(한줄).join('')}</ul>`).join('') : '<p class="모음설명">지금 접수 중인 공고가 없어요.</p>'}
</section>`;
    쓰기(`${s.주소}/index.html`, 틀({ 제목: `${s.이름} ${목록.length}건 · 아티스트 코치`, 설명: `${s.설명} 접수 중 ${목록.length}건.`, 경로: `/${s.주소}/`, 본문, 현재: '공고', 색인: 목록.length > 0 }));
    if (목록.length) 경로목록.push(`/${s.주소}/`);
  }
  return { 경로목록 };
};
