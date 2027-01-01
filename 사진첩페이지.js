// 사진첩 페이지 /album/?id=<id> (2026-12-31 영감 지시, 설계는 '서명 받기 연결/0000_사진첩 연동 설명.md')
//
// 고객(60~70대가 많음)이 카카오톡에서 받은 링크를 눌러 폰으로 본다. 쉬운 것이 가장 중요하다.
// 사진에는 사람 얼굴이 있으므로 광고·방문 통계 같은 다른 스크립트를 하나도 넣지 않는다.
// 메뉴·사이트맵에 넣지 않고 검색에서 숨긴다(noindex).
// 웹 앱 주소는 자료/서명.json 의 '웹앱'. 시험: SITE_ALBUM=http://127.0.0.1:4323/exec (사진도 그 서버에서 받는다)
const fs = require('fs');
const path = require('path');

module.exports = ({ 뿌리, 길, 쓰기, 막기 }) => {
  let 설정 = {};
  try { 설정 = JSON.parse(fs.readFileSync(path.join(뿌리, '자료', '서명.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { 설정 = {}; }
  const 시험 = process.env.SITE_ALBUM || '';
  const 주소 = 시험 || (/^https:\/\/script\.google\.com\/(a\/)?macros\/[\w./-]+\/exec$/.test(설정.웹앱 || '') ? 설정.웹앱 : '');
  const 시험곳 = 시험 ? new URL(시험).origin : '';
  const 연결 = 시험 ? 시험곳 : 'https://script.google.com https://script.googleusercontent.com https://lh3.googleusercontent.com';
  const 그림곳 = 시험 ? 시험곳 : 'https://drive.google.com https://*.googleusercontent.com';
  const 틀곳 = 시험 ? 시험곳 : 'https://drive.google.com';   // 영상 미리보기(iframe)
  const 정책 = `default-src 'none'; frame-src ${틀곳}; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data: blob: ${그림곳}; connect-src ${주소 ? 연결 : "'none'"}; base-uri 'none'; form-action 'none'`;

  const 모양 = `
:root{--bg:#EEF1F8;--ink:#0B1B3B;--sub:#4A556E;--line:#C9D0E0;--brand:#1F4DFF}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:19px/1.6 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
.wrap{max-width:900px;margin:0 auto;padding:16px 10px 48px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 16px;margin-bottom:12px}
h1{font-size:25px;line-height:1.35;margin:0}
p{margin:10px 0 0;white-space:pre-wrap}
.sub{color:var(--sub);font-size:18px}
.btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:62px;margin-top:14px;padding:12px 16px;font:inherit;font-size:21px;font-weight:800;line-height:1.3;text-align:center;text-decoration:none;border-radius:14px;border:2px solid var(--brand);background:var(--brand);color:#fff;cursor:pointer}
.btn.line{background:#fff;color:var(--brand)}
.btn:disabled{opacity:.6;cursor:default}
.kakao{border:3px solid #E0B400;background:#FFF8D6}
.kakao b{display:block;font-size:21px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
@media(min-width:720px){.grid{grid-template-columns:repeat(4,1fr)}}
.grid .photo{display:block;position:relative;width:100%;aspect-ratio:1;padding:0;border:0;border-radius:10px;overflow:hidden;background:#D9DEEB;cursor:pointer;font:inherit;font-size:16px;color:var(--sub)}
.cell{display:flex;flex-direction:column;gap:5px;min-width:0;margin-bottom:6px}
.pick{width:100%;min-height:54px;padding:6px;font:inherit;font-size:20px;font-weight:800;line-height:1.2;border-radius:12px;border:2px solid var(--brand);background:#fff;color:var(--brand);cursor:pointer}
.pick.on{border-color:#C4124B;background:#C4124B;color:#fff}
.grid img{display:block;width:100%;height:100%;object-fit:cover}
.play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:66px;height:66px;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;font-size:28px;line-height:66px;padding-left:5px;pointer-events:none}
.view{position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;background:#000;color:#fff}
.top{display:flex;align-items:center;justify-content:space-between;padding:calc(8px + env(safe-area-inset-top)) 10px 8px}
.top button{min-width:96px;min-height:56px;font:inherit;font-size:21px;font-weight:800;border-radius:12px;border:2px solid #fff;background:transparent;color:#fff;cursor:pointer}
.stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;touch-action:pan-y pinch-zoom}
.stage img{max-width:100%;max-height:100%}
.stage iframe{width:100%;height:100%;border:0}
.bottom{padding:8px 10px calc(10px + env(safe-area-inset-bottom))}
.arrows{display:flex;gap:8px}
.arrows button{flex:1;min-height:56px;font:inherit;font-size:20px;font-weight:800;border-radius:12px;border:2px solid #777;background:transparent;color:#fff;cursor:pointer}
.arrows button:disabled{opacity:.3}
.bottom .btn{margin-top:8px}
.bottom .pick{margin-top:8px;font-size:21px;min-height:58px}
.pickbar{position:fixed;left:0;right:0;bottom:0;z-index:5;padding:2px 10px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:2px solid var(--line)}
.pickbar .btn{max-width:880px;margin:8px auto 0}
body.picked .wrap{padding-bottom:calc(110px + env(safe-area-inset-bottom))}
.field{display:block;width:100%;min-height:60px;margin-top:10px;padding:10px 14px;font:inherit;font-size:21px;color:var(--ink);border:2px solid var(--line);border-radius:12px}
.tip{margin:8px 0 0;text-align:center;font-size:18px;color:#FFE27A}
.tip a{color:#fff}
.sheet{position:fixed;inset:0;z-index:20;overflow:auto;background:rgba(11,27,59,.7);padding:24px 12px}
.sheet .card{max-width:520px;margin:0 auto}`;

  const 속 = 주소
    ? '<div class="card"><p>사진을 불러오는 중이에요…</p></div><noscript><div class="card"><p>이 화면은 자바스크립트를 켜야 볼 수 있어요.</p></div></noscript>'
    : '<div class="card"><h1>준비 중이에요</h1><p>사진첩을 준비하고 있어요. 링크를 보낸 분께 알려 주세요.</p></div>';

  쓰기('album/index.html', `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${막기(정책)}">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>사진첩 · 아티스트 코치</title>
<link rel="icon" href="${길('/favicon.ico')}">
<style>${모양}</style>
</head>
<body>
<div class="wrap">
<main id="app"${주소 ? ` data-api="${막기(주소)}"` : ''}${시험곳 ? ` data-pic="${막기(시험곳)}"` : ''}>${속}</main>
</div>
${주소 ? `<script src="${길('/album/album.js')}"></script>` : ''}
</body>
</html>`);
  if (주소) 쓰기('album/album.js', fs.readFileSync(path.join(뿌리, '사진첩.client.js'), 'utf8'));
  console.log(`  사진첩  /album/ ${주소 ? '켜짐' : '준비 중(자료/서명.json 의 웹앱 주소가 비어 있음)'}`);
};
