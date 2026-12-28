// 서명 받기 페이지 /sign/?id=<id>#<열쇠> (2026-12-27 영감 지시, 설계는 '서명 받기 연결' 폴더의 연동 설명)
//
// 계약 내용·개인정보·열쇠(# 뒤)를 다루므로 사이트 공통 틀(틀)을 쓰지 않는다.
// 광고·방문 통계·로그인 같은 다른 스크립트를 하나도 넣지 않고, CSP 로 우리 파일과 Apps Script 주소만 허용한다.
// 메뉴·사이트맵에 넣지 않고 검색에서 숨긴다(noindex).
// 웹 앱 주소는 자료/서명.json 의 '웹앱' 한 곳. 비어 있으면 '준비 중' 화면만 만든다. 시험: SITE_SIGN=http://127.0.0.1:8125/exec
const fs = require('fs');
const path = require('path');
const 양식 = require('./서명.render.js');   // A4 양식 공용 코드 (원본: '서명 받기 연결/양식/render.js', 앱과 같은 것)
const 원본 = require('./서명.orig.js');     // 올린 계약서 '원본 그대로' 공용 코드 (원본: '서명 받기 연결/양식/orig.js')

module.exports = ({ 뿌리, 길, 쓰기, 막기 }) => {
  let 설정 = {};
  try { 설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '서명.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { 설정 = {}; }
  const 시험 = process.env.SITE_SIGN || '';
  const 주소 = 시험 || (/^https:\/\/script\.google\.com\/(a\/)?macros\/[\w./-]+\/exec$/.test(설정.웹앱 || '') ? 설정.웹앱 : '');
  if (!시험 && 설정.웹앱 && !주소) console.log('  ⚠ 자료/서명.json 의 웹앱 주소 모양이 달라 서명 페이지를 "준비 중"으로 만듭니다.');

  const 연결 = 시험 ? new URL(시험).origin : 'https://script.google.com https://script.googleusercontent.com';
  const 정책 = `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src ${주소 ? 연결 : "'none'"}; base-uri 'none'; form-action 'none'`;

  const 모양 = `
:root{--bg:#EEF1F8;--ink:#0B1B3B;--sub:#56617A;--line:#C9D0E0;--brand:#1F4DFF}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
.wrap{max-width:720px;margin:0 auto;padding:20px 16px 56px}
.head{display:flex;justify-content:space-between;align-items:center;color:var(--sub);font-size:14px;margin-bottom:12px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px;margin-bottom:14px}
h1{font-size:22px;line-height:1.35;margin:0 0 12px}
h2{font-size:17px;margin:0 0 12px}
.body{white-space:pre-wrap}
label.f{display:block;margin-bottom:14px;font-weight:700}
label.f span{display:block;margin-bottom:6px}
input[type=text],input[type=date],input[type=tel],textarea{width:100%;font:inherit;font-weight:400;padding:12px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)}
textarea{min-height:110px;resize:vertical}
label.c{display:flex;gap:10px;align-items:flex-start;margin-bottom:14px}
label.c input{width:22px;height:22px;flex:none;margin-top:2px}
canvas{display:block;width:100%;aspect-ratio:3/1;background:#fff;border:2px dashed var(--line);border-radius:12px;touch-action:none;cursor:crosshair}
button{white-space:nowrap;font:inherit;font-weight:700;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--ink);padding:10px 16px;cursor:pointer}
button.main{display:block;width:100%;background:var(--brand);border-color:var(--brand);color:#fff;padding:15px;font-size:17px}
button:disabled{opacity:.55;cursor:default}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px;color:var(--sub);font-size:14px}
label.stamp{display:block;margin-top:14px;padding-top:12px;border-top:1px solid var(--line);font-size:14px}
label.stamp span{display:block;margin-bottom:8px}
label.stamp input{max-width:100%;font:inherit}
.stamp+.warn{margin:6px 0 0;min-height:0}
.warn{color:#B4231F;font-weight:700;margin:0 0 10px;min-height:1.2em}
.note{color:var(--sub);font-size:14px;margin:10px 0 0}
dl{margin:0;display:grid;grid-template-columns:minmax(90px,30%) 1fr;gap:8px 12px}
dt{color:var(--sub)}
dd{margin:0;white-space:pre-wrap}
.sig{display:block;max-width:100%;width:300px;border:1px solid var(--line);border-radius:8px;background:#fff}
@media print{body{background:#fff}.wrap{max-width:none;padding:0}.card{border:0;padding:0;margin-bottom:18px}.noprint{display:none!important}}
.wrap.wide{max-width:826px}
.yg-docs{margin-bottom:14px}
button.sub{display:block;width:100%;margin-top:10px}
@media print{.wrap.wide{max-width:none}.wrap.wide .head,.wrap.wide .card{display:none!important}.yg-docs{margin:0}}
.og-doc{margin-bottom:14px}
@media screen{.wrap.wide{padding-bottom:110px}}
.jump{position:fixed;left:0;right:0;bottom:0;z-index:5;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:rgba(238,241,248,.94);border-top:1px solid var(--line)}
.jump button.main{max-width:794px;margin:0 auto;box-shadow:0 4px 14px rgba(31,77,255,.35)}
.dochead{margin:4px 2px 10px;font-weight:700;scroll-margin-top:12px}
.flash{outline:3px solid var(--brand);outline-offset:3px;border-radius:8px}
.tap .og-e{cursor:pointer;overflow:visible}
.tap .og-e::after{content:"";position:absolute;inset:-7px -4px}
.tap .yg-slot[data-k],.tap .yg-signwait{cursor:pointer}
.tap .yg-slot[data-k]:not(.yg-filled),.tap .yg-signwait{background:#fff3a6}
@media print{.jump,.dochead{display:none!important}.tap .yg-slot[data-k]:not(.yg-filled),.tap .yg-signwait{background:none}}
@media print{.og-doc{max-width:none;margin:0}.wrap .og-pg{margin:0 auto;width:min(100%,calc(99vh / var(--r,1.414)))}.wrap .og-pg:last-child{break-after:auto;page-break-after:auto}}`;

  const 속 = 주소
    ? '<div class="card"><p>문서를 불러오는 중이에요…</p></div><noscript><div class="card"><p>이 화면은 자바스크립트를 켜야 쓸 수 있어요.</p></div></noscript>'
    : '<div class="card"><h1>준비 중이에요</h1><p>서명 받기 기능을 준비하고 있어요. 링크를 보낸 분께 알려 주세요.</p></div>';

  쓰기('sign/index.html', `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${막기(정책)}">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>문서 서명 · 아티스트 코치</title>
<link rel="icon" href="${길('/favicon.ico')}">
<style>${원본.원본CSS}
${모양}
${양식.양식CSS}</style>
</head>
<body>
<div class="wrap">
<div class="head"><b>문서 서명</b><span>artistcoach.kr</span></div>
<main id="app"${주소 ? ` data-api="${막기(주소)}"` : ''}>${속}</main>
</div>
${주소 ? `<script src="${길('/sign/sign.js')}"></script>` : ''}
</body>
</html>`);
  if (주소) 쓰기('sign/sign.js', ['서명.render.js', '서명.orig.js', '서명.client.js'].map((f) => fs.readFileSync(path.join(뿌리, f), 'utf8')).join('\n'));
  console.log(`  서명 받기  /sign/ ${주소 ? '켜짐' : '준비 중(자료/서명.json 의 웹앱 주소가 비어 있음)'}`);
};
