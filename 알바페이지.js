// 방청객 알바 페이지 /crew/?id=<행사 id> (2027-01-01 영감 지시, 설계는 '서명 받기 연결/0000_방청객 알바 연동 설명.md')
//
// 알바하는 사람이 폰으로 신청(계좌번호 포함)하고 출석·관람 사진을 올리는 화면이라 사이트 공통 틀(틀)을 쓰지 않는다.
// 광고·방문 통계 같은 다른 스크립트를 하나도 넣지 않고, CSP 로 우리 파일과 Apps Script 주소만 허용한다.
// 메뉴·사이트맵에 넣지 않고 검색에서 숨긴다(noindex).
// 웹 앱 주소는 자료/서명.json 의 '웹앱'. 시험: SITE_CREW=http://127.0.0.1:4323/exec
const fs = require('fs');
const path = require('path');

module.exports = ({ 뿌리, 길, 쓰기, 막기 }) => {
  let 설정 = {};
  try { 설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '서명.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { 설정 = {}; }
  const 시험 = process.env.SITE_CREW || '';
  const 주소 = 시험 || (/^https:\/\/script\.google\.com\/(a\/)?macros\/[\w./-]+\/exec$/.test(설정.웹앱 || '') ? 설정.웹앱 : '');
  const 연결 = 시험 ? new URL(시험).origin : 'https://script.google.com https://script.googleusercontent.com';
  const 정책 = `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src ${주소 ? 연결 : "'none'"}; base-uri 'none'; form-action 'none'`;

  const 모양 = `
:root{--bg:#EEF1F8;--ink:#0B1B3B;--sub:#4A556E;--line:#C9D0E0;--brand:#1F4DFF;--bad:#B4231F;--ok:#0F7A45}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:19px/1.6 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
.wrap{max-width:560px;margin:0 auto;padding:16px 12px 56px}
.head{display:flex;justify-content:space-between;color:var(--sub);font-size:15px;margin-bottom:12px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 16px;margin-bottom:12px}
h1{font-size:25px;line-height:1.35;margin:0}
h2{font-size:21px;line-height:1.35;margin:0 0 12px}
p{margin:10px 0 0;white-space:pre-wrap}
.sub{color:var(--sub);font-size:17px}
dl{margin:14px 0 0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px}
dt{color:var(--sub);white-space:nowrap}
dd{margin:0;font-weight:700}
ol.how{margin:0;padding-left:24px}
ol.how li+li{margin-top:6px}
.field+.field{margin-top:22px}
.label{display:block;font-weight:800;margin-bottom:8px}
.hint{display:block;color:var(--sub);font-size:16px;margin-top:6px}
input[type=text],input[type=tel],select{display:block;width:100%;min-height:60px;font:inherit;font-size:20px;padding:12px 14px;border:2px solid var(--line);border-radius:12px;background:#fff;color:var(--ink)}
select+input{margin-top:10px}
label.check{display:flex;gap:12px;align-items:center;font-weight:800;cursor:pointer;min-height:48px}
label.check input{width:30px;height:30px;flex:none;margin:0;accent-color:var(--brand)}
.agree+.agree{margin-top:18px;padding-top:18px;border-top:1px solid var(--line)}
.choose{display:flex;gap:8px}
.choose .one{flex:1;position:relative;display:flex;align-items:center;justify-content:center;min-height:60px;padding:8px 4px;text-align:center;line-height:1.3;font-weight:800;border:2px solid var(--line);border-radius:12px;cursor:pointer}
.choose input{position:absolute;opacity:0;width:1px;height:1px}
.choose .one:has(input:checked){border-color:var(--brand);background:var(--brand);color:#fff}
.choose input:checked+span{text-decoration:underline;text-underline-offset:5px}
.choose .one:last-of-type{flex:1.8;white-space:nowrap}
.bad .choose .one{border-color:var(--bad)}
details{margin:0 0 6px}
summary{cursor:pointer;font-weight:700;color:var(--brand);padding:8px 0;text-decoration:underline}
details p{margin:4px 0 0;padding:12px;background:var(--bg);border-radius:10px;font-size:17px}
canvas{display:block;width:100%;aspect-ratio:3/1;background:#fff;border:2px dashed var(--line);border-radius:12px;touch-action:none;cursor:crosshair}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px;color:var(--sub);font-size:16px}
.row button{white-space:nowrap;min-height:48px;padding:8px 18px;font:inherit;font-size:17px;font-weight:700;border-radius:12px;border:2px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}
.btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:62px;margin-top:14px;padding:12px 16px;font:inherit;font-size:21px;font-weight:800;line-height:1.3;text-align:center;text-decoration:none;border-radius:14px;border:2px solid var(--brand);background:var(--brand);color:#fff;cursor:pointer}
.btn.line{background:#fff;color:var(--brand)}
.btn.big{min-height:84px;font-size:24px}
.btn:disabled{background:#D9DEEB;border-color:#D9DEEB;color:#5B657C;cursor:default}
.btn.line:disabled{background:#fff}
.warn{color:var(--bad);font-weight:800;margin:10px 0 0}
.warn:empty{display:none}
.bad input,.bad select,.bad canvas{border-color:var(--bad)}
.bad .label,.bad label.check{color:var(--bad)}
.steps{list-style:none;margin:0;padding:0}
.steps li{display:flex;gap:12px;align-items:flex-start;padding:12px 0}
.steps li+li{border-top:1px solid var(--line)}
.dot{flex:none;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;border:2px solid var(--line);color:var(--sub)}
.steps li.done .dot{background:var(--ok);border-color:var(--ok);color:#fff}
.steps li.now .dot{background:var(--brand);border-color:var(--brand);color:#fff}
.steps b{display:block;line-height:1.4}
.steps span.when{display:block;color:var(--sub);font-size:16px}
.good{border:3px solid var(--ok)}
.kakao{border:3px solid #E0B400;background:#FFF8D6}
.shot{display:block;width:100%;max-height:60vh;object-fit:contain;border-radius:12px;background:#000;margin-top:12px}
.trap{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}`;

  const 속 = 주소
    ? '<div class="card"><p>불러오는 중이에요…</p></div><noscript><div class="card"><p>이 화면은 자바스크립트를 켜야 쓸 수 있어요.</p></div></noscript>'
    : '<div class="card"><h1>준비 중이에요</h1><p>신청 받기를 준비하고 있어요. 링크를 보낸 분께 알려 주세요.</p></div>';

  쓰기('crew/index.html', `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${막기(정책)}">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="telephone=no">
<title>방청객 알바 · 문화공장</title>
<link rel="icon" href="${길('/favicon.ico')}">
<style>${모양}</style>
</head>
<body>
<div class="wrap">
<div class="head"><b>방청객 알바</b><span>사회적협동조합 문화공장</span></div>
<main id="app"${주소 ? ` data-api="${막기(주소)}"` : ''}>${속}</main>
</div>
${주소 ? `<script src="${길('/crew/crew.js')}"></script>` : ''}
</body>
</html>`);
  if (주소) 쓰기('crew/crew.js', fs.readFileSync(path.join(뿌리, '알바.client.js'), 'utf8'));
  console.log(`  방청객 알바  /crew/ ${주소 ? '켜짐' : '준비 중(자료/서명.json 의 웹앱 주소가 비어 있음)'}`);
};
