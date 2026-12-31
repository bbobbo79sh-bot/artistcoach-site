// 공장 폼 페이지 /form/?id=<폼 id> (2026-12-31 영감 지시, 설계는 '서명 받기 연결/0000_공장 폼 연동 설명.md')
//
// 바깥 사람이 개인정보를 써내는 화면이라 사이트 공통 틀(틀)을 쓰지 않는다.
// 광고·방문 통계·로그인 같은 다른 스크립트를 하나도 넣지 않고, CSP 로 우리 파일과 Apps Script 주소만 허용한다.
// 메뉴·사이트맵에 넣지 않고 검색에서 숨긴다(noindex).
// 웹 앱 주소는 서명 받기와 같은 자료/서명.json 의 '웹앱'. 시험: SITE_FORM=http://127.0.0.1:4323/exec
const fs = require('fs');
const path = require('path');

module.exports = ({ 뿌리, 길, 쓰기, 막기 }) => {
  let 설정 = {};
  try { 설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '서명.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { 설정 = {}; }
  const 시험 = process.env.SITE_FORM || '';
  const 주소 = 시험 || (/^https:\/\/script\.google\.com\/(a\/)?macros\/[\w./-]+\/exec$/.test(설정.웹앱 || '') ? 설정.웹앱 : '');
  const 연결 = 시험 ? new URL(시험).origin : 'https://script.google.com https://script.googleusercontent.com';
  const 정책 = `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src ${주소 ? 연결 : "'none'"}; base-uri 'none'; form-action 'none'`;

  const 모양 = `
:root{--bg:#EEF1F8;--ink:#0B1B3B;--sub:#56617A;--line:#C9D0E0;--brand:#1F4DFF;--bad:#B4231F}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
.wrap{max-width:640px;margin:0 auto;padding:18px 14px 56px}
.head{display:flex;justify-content:space-between;color:var(--sub);font-size:14px;margin-bottom:12px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 18px;margin-bottom:14px}
h1{font-size:23px;line-height:1.35;margin:0}
.intro,.note{white-space:pre-wrap;margin:12px 0 0}
.note{margin:0;font-size:15.5px;color:var(--sub)}
.field+.field{margin-top:22px}
.label{display:block;font-weight:800;margin-bottom:8px;white-space:pre-wrap}
.must{color:var(--bad);font-size:13px;margin-left:6px}
input[type=text],input[type=tel],input[type=date],select,textarea{display:block;width:100%;font:inherit;font-size:17px;padding:14px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink)}
input[type=date]{min-height:56px}
textarea{min-height:140px;resize:vertical}
label.check{display:flex;gap:12px;align-items:flex-start;font-weight:700;cursor:pointer}
label.check input{width:26px;height:26px;flex:none;margin:1px 0 0;accent-color:var(--brand)}
label.check span{white-space:pre-wrap}
canvas{display:block;width:100%;aspect-ratio:3/1;background:#fff;border:2px dashed var(--line);border-radius:12px;touch-action:none;cursor:crosshair}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px;color:var(--sub);font-size:14px}
button{white-space:nowrap;font:inherit;font-weight:700;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--ink);padding:9px 16px;cursor:pointer}
.card>button{margin-top:16px}
button.main{display:block;width:100%;background:var(--brand);border-color:var(--brand);color:#fff;padding:17px;font-size:18px;font-weight:800}
button:disabled{opacity:.55;cursor:default}
.warn{color:var(--bad);font-weight:700;margin:0 0 10px;min-height:1.4em}
.bad input,.bad select,.bad textarea,.bad canvas{border-color:var(--bad);border-width:2px}
.bad .label,.bad label.check{color:var(--bad)}
.trap{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
.small{color:var(--sub);font-size:14px;margin:10px 0 0}`;

  const 속 = 주소
    ? '<div class="card"><p>양식을 불러오는 중이에요…</p></div><noscript><div class="card"><p>이 화면은 자바스크립트를 켜야 쓸 수 있어요.</p></div></noscript>'
    : '<div class="card"><h1>준비 중이에요</h1><p>양식 받기를 준비하고 있어요. 링크를 보낸 분께 알려 주세요.</p></div>';

  쓰기('form/index.html', `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${막기(정책)}">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>작성 양식 · 아티스트 코치</title>
<link rel="icon" href="${길('/favicon.ico')}">
<style>${모양}</style>
</head>
<body>
<div class="wrap">
<div class="head"><b>작성 양식</b><span>artistcoach.kr</span></div>
<main id="app"${주소 ? ` data-api="${막기(주소)}"` : ''}>${속}</main>
</div>
${주소 ? `<script src="${길('/form/form.js')}"></script>` : ''}
</body>
</html>`);
  if (주소) 쓰기('form/form.js', fs.readFileSync(path.join(뿌리, '폼.client.js'), 'utf8'));
  console.log(`  공장 폼  /form/ ${주소 ? '켜짐' : '준비 중(자료/서명.json 의 웹앱 주소가 비어 있음)'}`);
};
