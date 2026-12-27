// 서명 받기 — 양식 글을 A4 문서 모양으로 그리는 공용 코드 (문화공장 앱과 artistcoach.kr/sign 이 똑같이 쓴다)
// 규칙은 같은 폴더 `0000_양식 글 규칙.md`. 받은 글은 모두 textContent 로만 넣는다(HTML 로 넣지 않는다).
//
//   var 결과 = 양식그리기(글, { 값: {birth:'1990-01-01', …}, 서명: 'data:image/png;base64,…', 라벨: {birth:'생년월일', …} });
//   부모.appendChild(결과.el);   // 결과.칸 = 글에 나온 [[k]] 목록(서명 제외, 나온 순서), 결과.남은값 = 안 채워진 {{…}} 목록
//   한 번만: document.head 에 <style> 로 양식CSS 를 넣는다.

var 양식표시 = '@양식2';

var 양식기본라벨 = {
  name: '이름', birth: '생년월일', addr: '주소', tel: '연락처', email: '이메일',
  bank: '은행', account: '계좌번호', holder: '예금주', bizno: '사업자번호', ceo: '대표자', date: '날짜'
};

var 양식CSS = [
  '.yg-doc{background:#fff;color:#111;box-sizing:border-box;width:210mm;max-width:100%;margin:0 auto 16px;padding:20mm 18mm;',
  ' font-family:"함초롬바탕","HCR Batang","Batang","바탕","Noto Serif KR","Nanum Myeongjo",serif;font-size:11pt;line-height:1.7;',
  ' box-shadow:0 1px 6px rgba(0,0,0,.18);word-break:keep-all;overflow-wrap:anywhere}',
  '.yg-doc p{margin:0;white-space:pre-wrap}',
  '.yg-doc .yg-gap{height:.7em}',
  '.yg-doc .yg-h1{font-size:19pt;font-weight:700;text-align:center;letter-spacing:.08em;margin:0 0 1.1em}',
  '.yg-doc .yg-h2{font-weight:700;margin:.5em 0 .1em}',
  '.yg-doc .yg-b{font-weight:700}',
  '.yg-doc .yg-c{text-align:center}',
  '.yg-doc .yg-r{text-align:right}',
  '.yg-doc table{width:100%;border-collapse:collapse;margin:.5em 0}',
  '.yg-doc td{border:1px solid #333;padding:6px 8px;vertical-align:middle;white-space:pre-wrap}',
  '.yg-doc td:first-child{background:#f1f1f1;text-align:center;font-weight:700;width:28%}',
  '.yg-doc tr.yg-th td{background:#e6e6e6;text-align:center;font-weight:700}',
  '.yg-doc .yg-slot{display:inline-block;min-width:5em;border-bottom:1px solid #555;padding:0 .3em;color:#888}',
  '.yg-doc .yg-slot.yg-filled{color:#111;border-bottom-color:transparent;min-width:0}',
  '.yg-doc .yg-left{background:#ffe9a8;color:#7a4b00;padding:0 .2em}',
  '.yg-doc .yg-sign{display:inline-block;vertical-align:middle;height:2.6em;margin:-.6em 0 -.6em .2em}',
  '.yg-doc .yg-signwait{color:#888}',
  '@media screen and (max-width:700px){.yg-doc{padding:9mm 6mm;font-size:10pt}.yg-doc .yg-h1{font-size:15pt}}',
  '@media print{.yg-doc{box-shadow:none;margin:0;width:auto;padding:0;page-break-after:always;break-after:page}',
  ' .yg-doc:last-child{page-break-after:auto;break-after:auto}.yg-doc .yg-h1,.yg-doc .yg-h2{break-after:avoid;page-break-after:avoid}.yg-doc tr{break-inside:avoid}@page{size:A4;margin:20mm 18mm}}'
].join('\n');

function 양식인가(글) { return String(글 || '').slice(0, 20).indexOf(양식표시) === 0; }

// 날짜 값(2026-11-06)은 문서 표기(2026. 11. 06.)로 바꿔 보여 준다.
function 양식값보기(v) {
  if (v === true) return '동의함';
  if (v === false || v == null) return '';
  var s = String(v);
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? m[1] + '. ' + m[2] + '. ' + m[3] + '.' : s;
}

// 한 줄 안의 [[k]] · [[서명]] · {{남은 값}} 을 조각으로 나눠 부모에 넣는다.
function 양식줄넣기(부모, 줄, 옵션, 모음) {
  var re = /\[\[([^\]\n]{1,30})\]\]|\{\{([^}\n]{1,40})\}\}/g, 끝 = 0, m;
  while ((m = re.exec(줄))) {
    if (m.index > 끝) 부모.appendChild(document.createTextNode(줄.slice(끝, m.index)));
    끝 = m.index + m[0].length;
    if (m[2] != null) {                       // {{…}} 가 남아 있으면 눈에 띄게
      var 남 = document.createElement('span'); 남.className = 'yg-left'; 남.textContent = '{{' + m[2] + '}}';
      부모.appendChild(남); if (모음.남은값.indexOf(m[2]) < 0) 모음.남은값.push(m[2]);
      continue;
    }
    var k = m[1].trim();
    if (k === '서명') {
      var 그림 = String(옵션.서명 || '');
      if (/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(그림)) {
        var img = document.createElement('img'); img.className = 'yg-sign'; img.alt = '서명'; img.src = 그림; 부모.appendChild(img);
      } else {
        var 대기 = document.createElement('span'); 대기.className = 'yg-signwait'; 대기.textContent = '(서명)'; 부모.appendChild(대기);
      }
      모음.서명있음 = true;
      continue;
    }
    if (모음.칸.indexOf(k) < 0) 모음.칸.push(k);
    var 값 = 양식값보기((옵션.값 || {})[k]);
    var 칸 = document.createElement('span'); 칸.className = 'yg-slot' + (값 ? ' yg-filled' : '');
    칸.textContent = 값 || ((옵션.라벨 || {})[k] || 양식기본라벨[k] || k);
    부모.appendChild(칸);
  }
  if (끝 < 줄.length) 부모.appendChild(document.createTextNode(줄.slice(끝)));
}

function 양식그리기(글, 옵션) {
  옵션 = 옵션 || {};
  var 모음 = { 칸: [], 남은값: [], 서명있음: false };
  var 줄들 = String(글 || '').replace(/\r/g, '').split('\n');
  if (줄들.length && 줄들[0].trim() === 양식표시) 줄들.shift();
  var 틀 = document.createElement('div'); 틀.className = 'yg-docs';
  var 쪽 = null, 표 = null;
  function 새쪽() { 쪽 = document.createElement('div'); 쪽.className = 'yg-doc'; 틀.appendChild(쪽); 표 = null; }
  새쪽();
  for (var i = 0; i < 줄들.length; i++) {
    var 줄 = 줄들[i], 다듬 = 줄.trim();
    if (다듬 === '===') { 새쪽(); continue; }
    if (/^\|.*\|$/.test(다듬)) {                                   // 표
      if (!표) { 표 = document.createElement('table'); 쪽.appendChild(표); }
      var tr = document.createElement('tr'), 셀 = 다듬.slice(1, -1).split('|');
      if (!표.rows.length && 셀.length === 2 && /구\s*분/.test(셀[0])) tr.className = 'yg-th';
      for (var c = 0; c < 셀.length; c++) { var td = document.createElement('td'); 양식줄넣기(td, 셀[c].trim(), 옵션, 모음); tr.appendChild(td); }
      표.appendChild(tr); continue;
    }
    표 = null;
    if (!다듬) { var 빈 = document.createElement('div'); 빈.className = 'yg-gap'; 쪽.appendChild(빈); continue; }
    var p = document.createElement('p'), 내용 = 줄;
    if (/^# /.test(다듬)) { p.className = 'yg-h1'; 내용 = 다듬.slice(2); }
    else if (/^## /.test(다듬)) { p.className = 'yg-h2'; 내용 = 다듬.slice(3); }
    else if (/^\^\^ /.test(다듬)) { p.className = 'yg-c'; 내용 = 다듬.slice(3); }
    else if (/^>> /.test(다듬)) { p.className = 'yg-r'; 내용 = 다듬.slice(3); }
    else if (/^\*\*.+\*\*$/.test(다듬)) { p.className = 'yg-b'; 내용 = 다듬.slice(2, -2); }
    양식줄넣기(p, 내용, 옵션, 모음);
    쪽.appendChild(p);
  }
  return { el: 틀, 칸: 모음.칸, 남은값: 모음.남은값, 서명있음: 모음.서명있음 };
}

// 글에서 {{…}} 이름을 나온 순서대로 뽑는다(사업 값 입력 화면용).
function 양식값이름(글) {
  var re = /\{\{([^}\n]{1,40})\}\}/g, m, 목록 = [];
  while ((m = re.exec(String(글 || '')))) { var k = m[1].trim(); if (목록.indexOf(k) < 0) 목록.push(k); }
  return 목록;
}

// {{이름}} 을 값으로 바꾼다. 값 안의 [[ ]] {{ }} 는 칸으로 읽히지 않게 괄호를 바꾼다.
function 양식값채우기(글, 값) {
  return String(글 || '').replace(/\{\{([^}\n]{1,40})\}\}/g, function (전체, k) {
    var v = (값 || {})[k.trim()];
    if (v == null || String(v).trim() === '') return 전체;
    return String(v).replace(/\[\[/g, '［［').replace(/\]\]/g, '］］').replace(/\{\{/g, '｛｛').replace(/\}\}/g, '｝｝').replace(/\n/g, ' ');
  });
}

if (typeof module !== 'undefined') module.exports = { 양식표시: 양식표시, 양식CSS: 양식CSS, 양식기본라벨: 양식기본라벨, 양식인가: 양식인가, 양식그리기: 양식그리기, 양식값이름: 양식값이름, 양식값채우기: 양식값채우기 };
