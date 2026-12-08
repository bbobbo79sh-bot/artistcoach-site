// 지원서 코칭 화면 (만들기.js 가 불러 쓴다). 안내 · 결제(페이앱) · 신청서 작성(파일 올리기) · 피드백 확인 · 수정본 제출.
// 멘토링(성장 방향 컨설팅, 컨설팅페이지.js)과는 완전히 별개 서비스다. 영감 결정 2026-12-07~08: 신청서 파일 → 3영업일 안에 피드백 → 수정본 → 재피드백, 5만원, 결제는 페이앱.
// 검수 사이트에서만 만든다(정식 사이트에는 이 화면이 없다). 사이트 메뉴·푸터에는 걸지 않는다(토스 심사를 받은 화면을 건드리지 않기 위해) — 주소로만 들어간다.
// 문구 원칙: 흰색 톤, 가격·숫자를 앞세우지 않는다(결제 화면에서만 금액을 분명히 알린다), "만나지 않아도" 같은 말 금지, 분량 제한 금지.
// 환불·약관 문구는 이 화면 안에 둔다. 정식 공개 전에 /refund/ · /terms/ 에 옮겨 적고 영감이 확정한다.
module.exports = ({ 틀, 길, 쓰기 }) => {
  const 스타일 = `
.ch-글{max-width:760px}
.ch-상자{border:1.5px solid var(--선);border-radius:18px;background:var(--면);padding:18px 20px;margin:16px 0}
.ch-상자 h2{font-size:18px;margin:0 0 10px}
.ch-단계{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.ch-단계 li{display:flex;gap:12px;align-items:flex-start}
.ch-단계 .번호{flex:none;width:28px;height:28px;border-radius:50%;background:var(--브랜드);color:var(--브랜드글,#fff);font-weight:800;display:grid;place-items:center;font-size:14px}
.ch-단계 small,.ch-작은{display:block;color:var(--sub);font-size:13.5px}
.ch-질문{border:1px solid var(--선);border-radius:16px;background:var(--면);padding:16px 18px;margin:12px 0}
.ch-질문 label.제목{display:block;font-weight:700;margin-bottom:4px;line-height:1.55}
.ch-질문 .힌트{display:block;color:var(--sub);font-size:13px;margin:0 0 8px}
.ch-질문 textarea,.ch-질문 input[type=text],.ch-질문 input[type=date],.ch-질문 input[type=email]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border:1px solid var(--선);border-radius:10px;background:var(--면);color:var(--ink)}
.ch-질문 textarea{min-height:110px;resize:vertical;line-height:1.6}
.ch-질문 textarea:focus,.ch-질문 input:focus{outline:2px solid var(--브랜드);outline-offset:1px}
.ch-큰단추{width:100%;font-size:17px;padding:14px 20px;display:block;text-align:center;text-decoration:none;box-sizing:border-box}
.ch-저장{color:var(--sub);font-size:13.5px}.ch-저장.됨{color:#1b7f4d;font-weight:700}.ch-저장.안됨{color:#b45309;font-weight:700}
.ch-오류{color:#c0392b;font-size:14px}
.ch-단계표{display:flex;gap:6px;margin:18px 0;flex-wrap:wrap}
.ch-단계표 div{flex:1;min-width:130px;border:1px solid var(--선);border-radius:12px;padding:10px 12px;font-size:14px;color:var(--sub)}
.ch-단계표 div b{display:block;font-size:12px}
.ch-단계표 div.끝{background:var(--아주연함);color:#1b7f4d;border-color:#1b7f4d}
.ch-단계표 div.지금{border-color:var(--브랜드);color:var(--깊음);font-weight:800}
.ch-피드백 h3{font-size:16px;margin:16px 0 4px;color:var(--깊음)}
.ch-피드백 p{white-space:pre-wrap;line-height:1.75;margin:0}
.ch-피드백 ol{margin:6px 0 0;padding-left:22px;line-height:1.85;white-space:pre-wrap}
.ch-올린{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:6px}
.ch-올린 li{display:flex;gap:8px;align-items:center;justify-content:space-between;border:1px solid var(--선);border-radius:10px;padding:8px 12px;background:var(--면);font-size:14px}
.ch-올린 li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-올린 button{border:0;background:none;color:var(--sub);cursor:pointer;font:inherit;font-size:13px;flex:none;text-decoration:underline}
.ch-파일단추{display:inline-block;border:1.5px solid var(--브랜드);color:var(--브랜드);border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer;font-size:14px}
.ch-파일단추.끔{opacity:.5;cursor:not-allowed}
.ch-대화창{display:grid;gap:10px;margin:8px 0 12px;max-height:420px;overflow-y:auto}
.ch-말{max-width:86%;border-radius:14px;padding:10px 14px;line-height:1.65;white-space:pre-wrap;word-break:break-word;font-size:15px}
.ch-말 small{display:block;color:var(--sub);font-size:12px;margin-top:4px}
.ch-말.영감{justify-self:start;background:var(--아주연함);border:1px solid var(--선)}
.ch-말.고객{justify-self:end;background:var(--브랜드);color:var(--브랜드글,#fff)}
.ch-말.고객 small{color:inherit;opacity:.8}
.ch-대화입력{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border:1px solid var(--선);border-radius:10px;background:var(--면);color:var(--ink);min-height:84px;resize:vertical;line-height:1.6}
.ch-대화입력:focus{outline:2px solid var(--브랜드);outline-offset:1px}
.ch-내려받기{display:inline-block;margin:4px 8px 4px 0;border:1px solid var(--선);border-radius:10px;padding:8px 14px;background:var(--면);cursor:pointer;font:inherit;font-size:14px}
@media print{header,nav,footer,#ch-인쇄{display:none!important}}
.ad-표{display:grid;gap:10px;margin:14px 0}
.ad-행{display:flex;flex-direction:column;gap:3px;border:1px solid var(--선);border-radius:14px;background:var(--면);padding:14px 16px;text-decoration:none;color:inherit}
.ad-행.차례{border:2px solid var(--브랜드);background:var(--아주연함)}
.ad-행 span{font-weight:700}.ad-행 small{color:var(--sub)}
.ad-라벨{display:block;font-weight:700;margin:14px 0 4px}
.ad-칸{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border:1px solid var(--선);border-radius:10px;background:var(--면);color:var(--ink);margin-bottom:6px;min-height:120px;resize:vertical;line-height:1.65}
`;

  // ── 공통 조각 ──
  const 진행방식 = `<div class="ch-상자"><h2>진행 방식</h2><ol class="ch-단계">
<li><span class="번호">1</span><div><b>지원서 파일을 올려 주세요</b><small>어느 지원사업에 내는 서류인지 적고, 한글·워드·pdf 같은 파일로 올려 주세요. 걱정되는 점이 있으면 함께 적어 주세요.</small></div></li>
<li><span class="번호">2</span><div><b>영감님의 피드백</b><small>제출하신 날부터 3영업일 이내에 피드백이 올라와요(토·일·공휴일 제외). 이 페이지에서 본인만 볼 수 있어요.</small></div></li>
<li><span class="번호">3</span><div><b>고친 파일을 다시 올려 주세요</b><small>피드백을 보고 고친 서류를 올려 주세요.</small></div></li>
<li><span class="번호">4</span><div><b>다시 한 번 피드백</b><small>수정본을 제출하신 날부터 3영업일 이내에 올라오고, 이것으로 코칭이 마무리돼요.</small></div></li></ol></div>`;

  // ── 안내 화면 (누구나 볼 수 있음) ──
  const 안내본문 = `<section class="일반글 ch-글">
  <span class="윗글">지원서 코칭</span>
  <h1>지원서 코칭</h1>
  <p>지원사업에 낼 신청서를 파일로 보내 주시면, 코치 영감이 읽고 서면으로 피드백을 드려요. 고친 서류를 다시 보내 주시면 한 번 더 봐 드려요.</p>
  ${진행방식}
  <div class="ch-상자"><h2>이런 분께 맞아요</h2><ul style="margin:0;padding-left:20px;line-height:1.85">
    <li>쓰고 있는 신청서가 심사위원에게 어떻게 읽힐지 궁금한 분</li>
    <li>사업 목적, 예산, 성과가 잘 이어지는지 점검받고 싶은 분</li>
    <li>어디를 고쳐야 할지 정리해서 알고 싶은 분</li></ul></div>
  <div class="ch-상자"><h2>알아 두세요</h2><ul style="margin:0;padding-left:20px;line-height:1.85">
    <li>선정을 보장하지는 않아요. 서류를 더 단단하게 만드는 일을 도와요.</li>
    <li>올려 주신 파일과 피드백은 본인과 코치만 볼 수 있고, 코칭 외 용도로 쓰지 않아요.</li>
    <li>멘토링(성장 방향 상담)과는 다른 서비스예요. 지원서 코칭은 이미 쓰고 있는 신청서를 다듬는 데 집중해요.</li></ul></div>
  <a class="단추 주 ch-큰단추" id="ch-시작" href="${길('/coaching/pay/')}">신청하기</a>
</section>
<script>(function(){var A=window.AC;if(!A||!A.tok())return;A.api('/coaching/me').then(function(j){if(j&&j.지금){var a=document.getElementById('ch-시작');a.href=A.base+'/coaching/me/';a.textContent='내 코칭으로 가기'}},function(){})})();</script>`;

  // ── 결제 화면 ──
  const 결제본문 = `<section class="일반글 ch-글" id="ch-결제화면">
  <span class="윗글">지원서 코칭</span>
  <h1>지원서 코칭 신청</h1>
  <p>결제하면 바로 신청서를 올릴 수 있어요.</p>
  <div class="ch-상자"><h2>지원서 코칭 (비대면 서면)</h2>
    <div style="display:flex;align-items:baseline;gap:8px;margin:4px 0 10px"><b style="font-size:28px;letter-spacing:-.03em" id="ch-금액">50,000원</b><span style="color:var(--sub)">1회 결제</span></div>
    <ul style="margin:0;padding-left:20px;line-height:1.85">
      <li>결제한 본인이 로그인해서 쓰는 이 사이트 안의 웹 페이지로 진행돼요.</li>
      <li>신청서를 제출한 날부터 <b>3영업일 이내</b> 피드백, 수정본을 제출한 날부터 <b>3영업일 이내</b> 재피드백을 드려요. (토·일·공휴일 제외)</li>
      <li>선정을 보장하지 않아요.</li>
    </ul></div>
  <div class="ch-상자"><h2>환불 안내</h2>
    <ul style="margin:0;padding-left:20px;line-height:1.85">
      <li>신청서를 제출하기 전, 결제일부터 7일 이내이면 <b>전액 환불</b>해요.</li>
      <li>신청서를 제출한 뒤 첫 피드백이 올라오기 전에는 결제 금액의 <b>50%</b>를 환불해요.</li>
      <li>첫 피드백이 올라온 뒤에는 이미 서비스가 제공되어 <b>환불이 어려워요.</b></li>
      <li>약속한 기한을 지키지 못하면 <b>전액 환불</b>해 드려요.</li>
      <li>환불은 결제하신 방법으로 해 드려요. 문의: 사이트의 문의하기</li>
    </ul></div>
  <div class="ch-상자">
    <label style="display:flex;gap:10px;align-items:flex-start;margin:4px 0"><input type="checkbox" id="ch-동의1" style="margin-top:6px;width:18px;height:18px;flex:none"><span><b>(필수)</b> 위 서비스 내용과 이용약관, 환불 안내를 확인했고 동의해요. <a href="${길('/terms/')}">이용약관</a> · <a href="${길('/refund/')}">환불 규정</a></span></label>
    <label style="display:flex;gap:10px;align-items:flex-start;margin:10px 0 4px"><input type="checkbox" id="ch-동의2" style="margin-top:6px;width:18px;height:18px;flex:none"><span><b>(필수)</b> 첫 피드백을 받은 뒤에는 환불이 어렵다는 것을 확인했어요.</span></label></div>
  <div class="ch-질문"><label class="제목" for="ch-전화">결제에 쓸 휴대폰 번호</label><span class="힌트">결제 확인을 위해 결제대행사(페이앱)에 전달돼요. 이 사이트에는 저장되지 않아요.</span><input type="tel" id="ch-전화" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="010-0000-0000"></div>
  <p class="ch-오류" id="ch-알림" hidden></p>
  <button type="button" class="단추 주 ch-큰단추" id="ch-결제하기">결제하기</button>
  <p class="ch-작은" style="margin-top:12px">카드 정보는 결제대행사(페이앱)가 처리하고 이 사이트에는 저장되지 않아요.</p>
</section>
<script src="https://lite.payapp.kr/public/api/v2/payapp-lite.js"></script>
<script>(function(){var A=window.AC;if(!A)return;
var 알림=document.getElementById('ch-알림'),버튼=document.getElementById('ch-결제하기');
function 알려(t){알림.textContent=t;알림.hidden=!t}
if(!A.tok()){try{sessionStorage.setItem('ac_next','/coaching/pay/')}catch(e){}location.replace(A.base+'/login/');return}
A.api('/coaching/me').then(function(j){if(j._s===401)return;
 if(j.지금){location.replace(A.base+'/coaching/me/');return}
 if(j.가격)document.getElementById('ch-금액').textContent=Number(j.가격).toLocaleString()+'원';
 if(!j.결제열림){버튼.disabled=true;버튼.textContent='결제 준비 중이에요'}});
버튼.addEventListener('click',async function(){
 알려('');
 if(!document.getElementById('ch-동의1').checked||!document.getElementById('ch-동의2').checked){알려('두 가지 동의에 모두 체크해 주세요.');return}
 if(typeof PayApp==='undefined'){알려('결제창을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.');return}
 var 전화=(document.getElementById('ch-전화').value||'').replace(/[^0-9]/g,'');
 if(!/^01[016789][0-9]{7,8}$/.test(전화)){알려('휴대폰 번호를 확인해 주세요. 예: 010-1234-5678');return}
 버튼.disabled=true;
 try{
  var 주문=await A.api('/coaching/pay/order',{method:'POST'});
  if(!주문||!주문.주문번호){버튼.disabled=false;if(주문&&주문._s===409){location.replace(A.base+'/coaching/me/');return}알려((주문&&주문.오류)||'주문을 만들지 못했어요.');return}
  // 페이앱 결제창 (항목 이름은 공식 문서 docs.payapp.kr 로 확인함. 가입 뒤 시험 결제로 최종 확인한다)
  PayApp.setDefault('userid',주문.페이앱.아이디);
  PayApp.setDefault('shopname','아티스트 코치');
  PayApp.setParam('goodname',주문.상품이름);
  PayApp.setParam('recvphone',전화);   // 번호가 미리 있어야 redirectpay=1 이 카드 결제 화면으로 바로 보낸다(공식 문서)
  PayApp.setParam('price',String(주문.금액));
  PayApp.setParam('feedbackurl',주문.페이앱.알림주소);
  PayApp.setParam('var1',주문.주문번호);
  PayApp.setParam('returnurl',location.origin+A.base+'/coaching/pay/done/?주문='+encodeURIComponent(주문.주문번호));
  PayApp.setParam('smsuse','n');
  PayApp.setParam('checkretry','y');   // 결제 알림에 SUCCESS 를 못 받으면 페이앱이 5분 간격으로 다시 보낸다(문서)
  PayApp.setParam('openpaytype','card');
  PayApp.setParam('redirectpay','1');   // 전화번호 다음에 문자 링크를 기다리지 않고 카드 결제 화면으로 바로 이동(공식 문서). 2026-12-08 시험에서 이게 없으면 전화번호만 받고 끝났다
  PayApp.call();
  setTimeout(function(){버튼.disabled=false},4000);
 }catch(e){버튼.disabled=false;알려('결제창을 열지 못했어요: '+(e&&e.message||''))}
});})();</script>`;

  // ── 결제 뒤 돌아오는 화면: 서버에 결제 완료 알림이 도착할 때까지 확인한다 ──
  const 완료본문 = `<section class="일반글 ch-글">
  <span class="윗글">지원서 코칭</span>
  <h1 id="ch-제목">결제를 확인하고 있어요…</h1>
  <p id="ch-말">잠시만 기다려 주세요. 이 화면을 닫지 마세요.</p>
  <div style="margin-top:18px"><a class="단추 주" id="ch-이동" href="${길('/coaching/me/')}" hidden>신청서 쓰러 가기</a></div>
</section>
<script>(function(){var A=window.AC;if(!A)return;
var 주문=new URLSearchParams(location.search).get('주문')||'',제목=document.getElementById('ch-제목'),말=document.getElementById('ch-말'),이동=document.getElementById('ch-이동'),횟수=0;
if(!A.tok()){try{sessionStorage.setItem('ac_next',location.pathname+location.search)}catch(e){}location.replace(A.base+'/login/');return}
if(!주문){제목.textContent='결제 정보가 없어요';말.textContent='결제를 하셨다면 잠시 뒤 내 코칭 화면에서 확인해 주세요.';이동.hidden=false;return}
function 확인(){횟수++;
 A.api('/coaching/pay/status?주문='+encodeURIComponent(주문)).then(function(r){
  if(r&&r.상태==='결제완료'){제목.textContent='결제가 완료됐어요';말.textContent='이제 신청서를 올릴 수 있어요.';이동.hidden=false;return}
  if(r&&r.상태==='취소'){제목.textContent='결제가 취소됐어요';말.textContent='금액은 청구되지 않거나 환불돼요. 문의가 필요하면 알려 주세요.';return}
  if(횟수>=40){제목.textContent='결제를 아직 확인하지 못했어요';말.textContent='결제하셨다면 몇 분 안에 반영돼요. 잠시 뒤 내 코칭 화면을 새로고침해 주세요. 반영되지 않으면 문의해 주세요.';이동.hidden=false;return}
  setTimeout(확인,3000)},function(){if(횟수<40)setTimeout(확인,4000);else{제목.textContent='연결하지 못했어요';말.textContent='잠시 뒤 이 화면을 새로고침해 주세요.'}})}
확인();})();</script>`;

  // ── 고객 화면: 지금 상태에 맞는 것을 보여 준다 ──
  const 고객본문 = `<section class="일반글 ch-글" id="ch-root">
  <span class="윗글">지원서 코칭</span>
  <h1>내 지원서 코칭</h1>
  <p>불러오는 중…</p>
</section>
<script>(function(){var A=window.AC;if(!A)return;
var root=document.getElementById('ch-root'),NL=String.fromCharCode(10),timer=null,dirty=false,현재=null;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function 시각(){var d=new Date();return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')}
function 날짜글(s){var p=String(s||'').slice(0,10).split('-');return p.length===3?p[0]+'년 '+Number(p[1])+'월 '+Number(p[2])+'일':(s||'')}
function 크기글(n){return n>=1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB'}
if(!A.tok()){try{sessionStorage.setItem('ac_next','/coaching/me/')}catch(e){}location.replace(A.base+'/login/');return}
var 머리='<span class="윗글">지원서 코칭</span><h1>내 지원서 코칭</h1>';
function 오류(t){root.innerHTML=머리+'<p>'+esc(t)+'</p>'}
var 형식='.hwp,.hwpx,.doc,.docx,.pdf,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.zip';
function 불러오기(){A.api('/coaching/me').then(function(j){if(j._s===401)return;
  if(j.지금){현재=j.지금;현재.첨부열림=j.첨부열림;그리기(현재);return}
  var 끝=(j.건들||[])[0];
  if(끝){A.api('/coaching/me/'+끝.건).then(function(r){현재=r;그리기(r)},function(){오류('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')});return}
  root.innerHTML=머리+'<p>아직 진행 중인 지원서 코칭이 없어요.</p><a class="단추 주 ch-큰단추" href="'+A.base+'/coaching/pay/">신청하기</a>'},function(){오류('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')})}
function 그리기(r){if(r.상태==='작성중')작성(r);else if(r.상태==='수정중')수정(r);else 지난(r)}
function 단계표(r){var s=r.상태,n=s==='작성중'?1:(s==='제출됨'?2:(s==='수정중'?3:(s==='수정제출됨'?4:5)));
 var 이름=['신청서 올리기','피드백','수정본 올리기','재피드백'];
 return'<div class="ch-단계표">'+이름.map(function(t,i){var c=(i+1)<n?'끝':((i+1)===n?'지금':'');return'<div'+(c?' class="'+c+'"':'')+'><b>'+(i+1)+'</b>'+t+'</div>'}).join('')+'</div>'}
function 상태말(t,종류){var s=document.getElementById('ch-저장');if(!s)return;s.textContent=t;s.className='ch-저장'+(종류?' '+종류:'')}
function 저장(){clearTimeout(timer);if(!dirty)return Promise.resolve(true);
 var 개요=현재.상태==='작성중'?{사업명:document.getElementById('ch-사업명').value,공고마감:document.getElementById('ch-마감').value,걱정:document.getElementById('ch-걱정').value}:{수정메모:document.getElementById('ch-메모').value};
 상태말('저장 중…','');
 return A.api('/coaching/me/'+현재.건+'/brief',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({개요:개요})}).then(function(r){
  if(r.저장){dirty=false;상태말('자동 저장됨 · '+시각(),'됨');return true}
  if(r._s===409){불러오기();return false}
  상태말('저장하지 못했어요. 잠시 뒤 다시 시도해요.','안됨');return false},function(){상태말('저장하지 못했어요. 연결을 확인해 주세요.','안됨');return false})}
function 예약(){dirty=true;상태말('저장 중…','');clearTimeout(timer);timer=setTimeout(저장,800)}
function 파일칸(r,역할,안내){var 목록=(r.첨부&&r.첨부[역할])||[];
 return'<div id="ch-파일-'+역할+'"><ul class="ch-올린">'+목록.map(function(f){return'<li><span>'+esc(f.이름)+' <small style="display:inline">('+크기글(f.크기||0)+')</small></span><button type="button" data-id="'+esc(f.id)+'">지우기</button></li>'}).join('')+'</ul>'
  +(목록.length>=5?'<small class="ch-작은">5개를 모두 올렸어요.</small>':'<label class="ch-파일단추'+(r.첨부열림?'':' 끔')+'"><input type="file" multiple hidden '+(r.첨부열림?'':'disabled ')+'accept="'+형식+'">파일 올리기</label><span class="ch-작은" id="ch-올림말-'+역할+'" style="display:inline;margin-left:8px"></span>')
  +'<small class="ch-작은" style="margin-top:6px">'+(r.첨부열림?안내:'파일 올리기는 준비 중이에요. 잠시 뒤 다시 와 주세요.')+'</small></div>'}
function 파일바인딩(r,역할){var 박스=document.getElementById('ch-파일-'+역할);if(!박스)return;
 박스.querySelectorAll('button[data-id]').forEach(function(b){b.addEventListener('click',function(){if(!confirm('이 파일을 지울까요?'))return;b.disabled=true;
  A.api('/coaching/me/'+r.건+'/upload/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({역할:역할,id:b.getAttribute('data-id')})}).then(function(x){if(x.지움){r.첨부=x.첨부||{};현재=r;그리기(r)}else{b.disabled=false;alert(x.오류||'지우지 못했어요')}},function(){b.disabled=false;alert('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')})})});
 var 입력=박스.querySelector('input[type=file]');if(!입력)return;
 입력.onchange=function(){var 고른=[].slice.call(입력.files||[]);입력.value='';if(!고른.length)return;
  var 남음=5-((r.첨부&&r.첨부[역할])||[]).length;if(고른.length>남음){alert('앞의 '+남음+'개만 올릴게요.');고른=고른.slice(0,남음)}
  var 말=document.getElementById('ch-올림말-'+역할),순서=Promise.resolve();
  고른.forEach(function(파일){순서=순서.then(function(){
   if(파일.size>10485760){alert('"'+파일.name+'" 파일이 10MB보다 커서 올리지 못했어요.');return}
   말.textContent='올리는 중… '+파일.name;
   return A.api('/coaching/me/'+r.건+'/upload?역할='+encodeURIComponent(역할)+'&이름='+encodeURIComponent(파일.name),{method:'POST',headers:{'Content-Type':파일.type||'application/octet-stream'},body:파일}).then(function(x){
    if(x.올림){r.첨부=x.첨부||{};말.textContent=''}else{말.textContent='';alert('"'+파일.name+'": '+(x.오류||'올리지 못했어요'))}},function(){말.textContent='';alert('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')})})});
  순서.then(function(){현재=r;var 지금값=저장값();그리기(r);복원(지금값)})}}
function 저장값(){var o={};['ch-사업명','ch-마감','ch-걱정','ch-메모','ch-메일'].forEach(function(id){var e=document.getElementById(id);if(e)o[id]=e.value});return o}
function 복원(o){Object.keys(o).forEach(function(id){var e=document.getElementById(id);if(e)e.value=o[id]})}
function 작성(r){var 아래=
  '<div class="ch-상자"><h2>작성 안내</h2><p style="margin:0">쓰고 계신 신청서 파일을 올려 주세요. 어떤 사업에 내는 서류인지, 걱정되는 부분이 있다면 함께 적어 주시면 그 부분을 더 살펴볼게요. 쓴 내용은 자동으로 저장돼요.</p></div>'
  +'<div class="ch-질문"><label class="제목" for="ch-사업명">어느 지원사업에 내는 신청서인가요?</label><span class="힌트">사업 이름과 기관을 적어 주세요. 예: 서울문화재단 2027 예술창작지원 B트랙</span><input type="text" id="ch-사업명" maxlength="200"></div>'
  +'<div class="ch-질문"><label class="제목" for="ch-마감">그 사업의 접수 마감일 (선택)</label><span class="힌트">모르시면 비워 두셔도 돼요.</span><input type="date" id="ch-마감"></div>'
  +'<div class="ch-질문"><label class="제목" for="ch-걱정">특히 봐 주셨으면 하는 부분이나 걱정되는 점 (선택)</label><span class="힌트">사업 구성, 예산, 성과, 문장 등 무엇이든 괜찮아요.</span><textarea id="ch-걱정" maxlength="3000" placeholder="여기에 적어 주세요"></textarea></div>'
  +'<div class="ch-질문"><label class="제목">신청서 파일</label><span class="힌트">한글(hwp·hwpx)·워드·pdf 같은 파일로 올려 주세요. 파일은 하나에 10MB까지, 5개까지 올릴 수 있어요. 붙임 서류가 있으면 함께 올려 주세요.</span>'+파일칸(r,'초안','사진·그림이 많아 크기가 크면 pdf로 줄여서 올려 주세요.')+'</div>'
  +'<div class="ch-상자"><h2>다 올리셨나요?</h2><label class="제목" for="ch-메일" style="display:block;font-weight:700;margin:6px 0 4px">피드백 알림을 받을 이메일 (선택)</label><div class="ch-질문" style="margin:0 0 12px;padding:0;border:0"><input type="email" id="ch-메일" maxlength="100" autocomplete="email" placeholder="name@example.com"></div><button type="button" class="단추 주 ch-큰단추" id="ch-제출">제출하기</button><p class="ch-작은" style="margin-top:10px">제출하시면 더 이상 고칠 수 없어요. 제출하신 날부터 3영업일 이내에 피드백이 올라오고, 이메일을 적으셨다면 메일로 알려 드려요.</p><p class="ch-저장" id="ch-저장" style="margin-top:6px">자동 저장 켜짐</p></div><div class="ch-상자" id="ch-대화"></div>';
 root.innerHTML=머리+'<p>결제해 주셔서 감사합니다.</p>'+단계표(r)+대화안내()+진행방식안내()+아래;대화그리기(r);
 document.getElementById('ch-사업명').value=r.사업명||'';document.getElementById('ch-마감').value=r.공고마감||'';document.getElementById('ch-걱정').value=r.걱정||'';
 ['ch-사업명','ch-마감','ch-걱정'].forEach(function(id){document.getElementById(id).addEventListener('input',예약)});
 파일바인딩(r,'초안');
 document.getElementById('ch-제출').addEventListener('click',function(){var b=this;
  if(!document.getElementById('ch-사업명').value.trim()){alert('어느 지원사업 신청서인지 적어 주세요.');return}
  if(!((r.첨부&&r.첨부.초안)||[]).length){alert('신청서 파일을 한 개 이상 올려 주세요.');return}
  if(!confirm('제출할까요? 제출하면 더 이상 고칠 수 없어요.'))return;
  b.disabled=true;저장().then(function(ok){if(!ok){b.disabled=false;alert('저장하지 못해서 제출하지 않았어요. 잠시 뒤 다시 해 주세요.');return}
   A.api('/coaching/me/'+r.건+'/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({이메일:(document.getElementById('ch-메일').value||'').trim()})}).then(function(x){if(x.있음){x.첨부열림=r.첨부열림;현재=x;그리기(x);window.scrollTo(0,0)}else{b.disabled=false;alert(x.오류||'제출하지 못했어요')}},function(){b.disabled=false;alert('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')})})})}
function 대화시각(t){var d=new Date(t);if(isNaN(d))return'';return(d.getMonth()+1)+'월 '+d.getDate()+'일 '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')}
function 대화안내(){return'<p class="ch-작은" style="margin:-6px 0 12px"><a href="#ch-대화">궁금한 점은 맨 아래 메시지 창으로 영감님께 남겨 주세요 ↓</a></p>'}
function 대화그리기(r){var 칸=document.getElementById('ch-대화');if(!칸)return;var 목록=r.대화||[],끝=r.상태==='완료';
 칸.innerHTML='<h2>영감님과 메시지</h2><p class="ch-작은" style="margin:0 0 8px">피드백과 별개로 궁금한 점을 남겨 주세요. 실시간 대화는 아니고, 영감님이 확인하는 대로 답해요.'+(끝?' 코칭이 마무리돼서 지금은 읽기만 할 수 있어요.':'')+'</p>'
  +'<div class="ch-대화창" id="ch-대화창">'+(목록.length?목록.map(function(x){return'<div class="ch-말 '+(x.누가==='고객'?'고객':'영감')+'">'+esc(x.글)+'<small>'+(x.누가==='고객'?'나':'영감님')+' · '+esc(대화시각(x.시각))+'</small></div>'}).join(''):'<p class="ch-작은" style="margin:0">아직 주고받은 메시지가 없어요.</p>')+'</div>'
  +(끝?'':'<textarea class="ch-대화입력" id="ch-대화입력" maxlength="2000" placeholder="영감님께 남길 메시지를 적어 주세요"></textarea><button type="button" class="단추 ch-큰단추" id="ch-대화보내기" style="margin-top:8px">메시지 보내기</button><p class="ch-저장" id="ch-대화상태" style="margin-top:6px"></p>');
 var 창=document.getElementById('ch-대화창');if(창)창.scrollTop=창.scrollHeight;
 var 버튼=document.getElementById('ch-대화보내기');if(!버튼)return;
 버튼.addEventListener('click',function(){var 입력=document.getElementById('ch-대화입력'),글=입력.value.trim(),상태=document.getElementById('ch-대화상태');if(!글){상태.textContent='메시지를 적어 주세요.';상태.className='ch-저장 안됨';return}
  버튼.disabled=true;상태.textContent='보내는 중…';상태.className='ch-저장';
  A.api('/coaching/me/'+r.건+'/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({글:글})}).then(function(x){
   if(x.보냄){r.대화=x.대화;대화그리기(r);var s2=document.getElementById('ch-대화상태');if(s2){s2.textContent='보냈어요 · '+시각();s2.className='ch-저장 됨'}}
   else{버튼.disabled=false;상태.textContent=x.오류||'보내지 못했어요';상태.className='ch-저장 안됨'}},function(){버튼.disabled=false;상태.textContent='연결하지 못했어요. 잠시 뒤 다시 해 주세요.';상태.className='ch-저장 안됨'})})}
function 진행방식안내(){return'<div class="ch-상자"><h2>진행 방식</h2><p style="margin:0">신청서를 제출하시면 3영업일 이내에 피드백이 올라오고, 고친 파일을 다시 올리시면 3영업일 이내에 한 번 더 봐 드려요.</p></div>'}
function 피드백상자(제목,f,r,역할){var 고칠=(f.고칠점||[]).map(function(x){return'<li>'+esc(x)+'</li>'}).join('');
 var 파일=((r.첨부&&r.첨부[역할])||[]).map(function(x){return'<button type="button" class="ch-내려받기" data-fid="'+esc(x.id)+'">📎 '+esc(x.이름)+'</button>'}).join('');
 return'<div class="ch-상자 ch-피드백"><h2>'+esc(제목)+'</h2><div class="ch-작은">'+esc(날짜글(f.올린시각))+' 올라옴</div>'
  +'<h3>총평</h3><p>'+esc(f.총평||'')+'</p><h3>잘하고 계신 점</h3><p>'+esc(f.잘한점||'')+'</p><h3>고치면 좋은 점</h3><ol>'+고칠+'</ol>'
  +(파일?'<h3>영감님이 고쳐 준 파일</h3><div>'+파일+'</div>':'')+'</div>'}
function 받기바인딩(r){root.querySelectorAll('.ch-내려받기').forEach(function(b){b.addEventListener('click',function(){var 이름=b.textContent;b.disabled=true;
  A.api('/coaching/me/'+r.건+'/file/'+encodeURIComponent(b.getAttribute('data-fid'))).then(function(x){b.disabled=false;
   if(!x||!x.데이터){alert((x&&x.오류)||'파일을 받지 못했어요');return}
   var 바이너리=atob(x.데이터),배열=new Uint8Array(바이너리.length);for(var i=0;i<바이너리.length;i++)배열[i]=바이너리.charCodeAt(i);
   var 링크=document.createElement('a');링크.href=URL.createObjectURL(new Blob([배열],{type:x.종류||'application/octet-stream'}));링크.download=x.이름||'피드백 파일';document.body.appendChild(링크);링크.click();setTimeout(function(){URL.revokeObjectURL(링크.href);링크.remove()},1000)},
  function(){b.disabled=false;alert('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')})})})}
function 내가보낸것(r){var 파일=((r.첨부&&r.첨부.초안)||[]).map(function(f){return'<li><span>'+esc(f.이름)+' <small style="display:inline">('+크기글(f.크기||0)+')</small></span></li>'}).join('');
 var 수정=((r.첨부&&r.첨부.수정본)||[]).map(function(f){return'<li><span>'+esc(f.이름)+' <small style="display:inline">('+크기글(f.크기||0)+')</small></span></li>'}).join('');
 return'<div class="ch-상자"><h2>내가 보낸 것</h2><p style="margin:0 0 6px"><b>'+esc(r.사업명||'')+'</b>'+(r.공고마감?' · 마감 '+esc(날짜글(r.공고마감)):'')+'</p>'
  +(r.걱정?'<p style="margin:0 0 8px;white-space:pre-wrap">'+esc(r.걱정)+'</p>':'')+'<ul class="ch-올린">'+파일+'</ul>'
  +(수정?'<p class="ch-작은" style="margin:8px 0 4px"><b>수정본</b>'+(r.수정메모?' · '+esc(r.수정메모):'')+'</p><ul class="ch-올린">'+수정+'</ul>':'')+'</div>'}
function 수정(r){
 root.innerHTML=머리+단계표(r)+피드백상자('영감님의 피드백',r.피드백1||{},r,'피드백1')
  +'<div class="ch-상자"><h2>고친 파일을 올려 주세요</h2><p style="margin:0 0 8px">피드백을 보고 고치신 신청서를 올려 주세요. 제출하시면 3영업일 이내에 한 번 더 봐 드려요. 이것이 마지막 피드백이에요.</p>'
  +파일칸(r,'수정본','파일은 하나에 10MB까지, 5개까지 올릴 수 있어요.')
  +'<label class="제목" for="ch-메모" style="display:block;font-weight:700;margin:14px 0 4px">특히 고친 부분이나 남기실 말씀 (선택)</label><div class="ch-질문" style="margin:0 0 12px;padding:0;border:0"><textarea id="ch-메모" maxlength="3000" placeholder="예: 예산 근거를 표로 보강했어요"></textarea></div>'
  +'<button type="button" class="단추 주 ch-큰단추" id="ch-제출">수정본 제출하기</button><p class="ch-작은" style="margin-top:10px">제출하시면 더 이상 고칠 수 없어요.</p><p class="ch-저장" id="ch-저장" style="margin-top:6px">자동 저장 켜짐</p></div>'
  +내가보낸것(r)+'<div class="ch-상자" id="ch-대화"></div>';
 대화그리기(r);document.getElementById('ch-메모').value=r.수정메모||'';document.getElementById('ch-메모').addEventListener('input',예약);
 파일바인딩(r,'수정본');받기바인딩(r);
 document.getElementById('ch-제출').addEventListener('click',function(){var b=this;
  if(!((r.첨부&&r.첨부.수정본)||[]).length){alert('고친 파일을 한 개 이상 올려 주세요.');return}
  if(!confirm('수정본을 제출할까요? 제출하면 더 이상 고칠 수 없어요.'))return;
  b.disabled=true;저장().then(function(ok){if(!ok){b.disabled=false;alert('저장하지 못해서 제출하지 않았어요. 잠시 뒤 다시 해 주세요.');return}
   A.api('/coaching/me/'+r.건+'/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(x){if(x.있음){x.첨부열림=r.첨부열림;현재=x;그리기(x);window.scrollTo(0,0)}else{b.disabled=false;alert(x.오류||'제출하지 못했어요')}},function(){b.disabled=false;alert('연결하지 못했어요. 잠시 뒤 다시 해 주세요.')})})})}
function 지난(r){var s=r.상태,본='';
 if(s==='제출됨')본='<div class="ch-상자"><h2>제출하셨어요</h2><p style="margin:0">'+(r.마감?esc(날짜글(r.마감))+'까지 ':'3영업일 이내에 ')+'영감님의 피드백이 올라와요. 올라오면 이메일로 알려 드려요(적어 주신 경우).</p></div>';
 else{
  if(r.피드백1)본+=피드백상자('영감님의 피드백',r.피드백1,r,'피드백1');
  if(s==='수정제출됨')본+='<div class="ch-상자"><h2>수정본을 제출하셨어요</h2><p style="margin:0">'+(r.마감2?esc(날짜글(r.마감2))+'까지 ':'3영업일 이내에 ')+'재피드백이 올라와요. 올라오면 이메일로 알려 드려요(적어 주신 경우).</p></div>';
  if(s==='완료'&&r.피드백2)본+=피드백상자('재피드백',r.피드백2,r,'피드백2')+'<div class="ch-상자"><h2>코칭이 마무리됐어요</h2><p style="margin:0">끝까지 함께해 주셔서 감사합니다. 이 페이지는 언제든 다시 보실 수 있어요.</p><p style="margin:10px 0 0"><button type="button" class="단추" id="ch-인쇄">피드백 PDF로 저장</button> <a class="단추" href="'+A.base+'/coaching/pay/">새 신청서로 코칭 받기</a></p></div>'}
 root.innerHTML=머리+단계표(r)+본+내가보낸것(r)+'<div class="ch-상자" id="ch-대화"></div>';대화그리기(r);
 받기바인딩(r);var 인쇄=document.getElementById('ch-인쇄');if(인쇄)인쇄.addEventListener('click',function(){window.print()})}
window.addEventListener('pagehide',function(){if(dirty)저장()});
document.addEventListener('visibilitychange',function(){if(document.hidden&&dirty)저장()});
불러오기();
})();</script>`;

  // ── 운영자 화면 껍데기: 누구에게나 '찾는 페이지가 없어요'로 보이고, 운영자 로그인일 때만 서버에서 화면 코드를 받아 그린다 ──
  const 운영자본문 = `<section class="일반글" id="ad-root"><h1>찾는 페이지가 없어요.</h1><p>공고가 마감돼 내려갔거나 주소가 바뀌었을 수 있어요.</p><a class="단추 주" href="${길('/')}">공고 보러 가기</a></section>
<script>(function(){var A=window.AC;if(!A||!A.tok())return;
A.api('/coaching/admin/ui').then(function(j){if(j&&j.스크립트)(0,eval)(j.스크립트)},function(){})})();</script>`;

  const 만들기 = () => {
    쓰기('coaching/index.html', 틀({ 제목: '지원서 코칭 · 아티스트 코치', 설명: '쓰고 있는 지원사업 신청서를 파일로 보내 주시면 서면으로 피드백을 드려요.', 경로: '/coaching/', 현재: '', 본문: 안내본문, 색인: false }));
    쓰기('coaching/pay/index.html', 틀({ 제목: '지원서 코칭 신청 · 아티스트 코치', 설명: '지원서 코칭 결제', 경로: '/coaching/pay/', 현재: '', 본문: 결제본문, 색인: false }));
    쓰기('coaching/pay/done/index.html', 틀({ 제목: '지원서 코칭 결제 확인 · 아티스트 코치', 설명: '지원서 코칭 결제 확인', 경로: '/coaching/pay/done/', 현재: '', 본문: 완료본문, 색인: false }));
    쓰기('coaching/me/index.html', 틀({ 제목: '내 지원서 코칭 · 아티스트 코치', 설명: '지원서 코칭 진행 화면', 경로: '/coaching/me/', 현재: '', 본문: 고객본문, 색인: false }));
    쓰기('coaching/admin/index.html', 틀({ 제목: '찾는 페이지가 없어요 · 아티스트 코치', 설명: '찾는 페이지가 없어요', 경로: '/coaching/admin/', 현재: '', 본문: 운영자본문, 색인: false }));
  };
  return { 스타일, 만들기 };
};
