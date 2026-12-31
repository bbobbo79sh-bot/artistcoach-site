// 첫 화면: "무엇을 찾고 계세요?" → 내 분야·지역 → 새로 올라온 순 (2026-12-31 영감 지시, 시안 M)
// 자료는 assets/홈자료.js(window.NOTICES), 종류 나누기는 assets/분류.js(_k)를 쓴다.
(function(){
var AC=window.AC, BASE=window.__BASE||'';
var 오늘=new Date(Date.now()+324e5).toISOString().slice(0,10);   // 한국 날짜
var ALL=window.NOTICES.filter(function(x){return x.deadline==='상시'||x.deadline>=오늘});
var GENRES=window.GENRES, REGIONS=AC.METRO;
var KINDS=[
 ['audition','오디션','오디션·단원','배우, 연주자, 무용수, 합창단원을 뽑아요'],
 ['teach','강사','강사 자리','학교, 센터, 문화원에서 가르치는 일'],
 ['money','지원','지원금·공모','창작비, 상금, 발표 기회, 레지던시'],
 ['job','채용','직원 채용','재단, 공연장, 미술관 일자리']];
var NAMES={'오디션':'오디션·단원','강사':'강사','지원':'지원금·공모','채용':'직원 채용','기관':'단체·기관 대상','위원':'위원 모집'};
var 날짜있음=ALL.some(function(x){return x.first});
function $(i){return document.getElementById(i)}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d}catch(e){return d}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var F=load('ac_my',{g:'',r:''}), order=날짜있음?'new':'due', q='', view='home', lim;
function reset(){lim={f:6,a:15,b:5,c:5}}
if(GENRES.indexOf(F.g)<0)F.g='';
if(REGIONS.indexOf(F.r)<0)F.r='';
function days(a,b){return Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5)}
function key(x){return x.deadline==='상시'?'9999':x.deadline}
function byDue(a,b){var x=key(a),y=key(b);return x<y?-1:x>y?1:0}
function byNew(a,b){return a.first<b.first?1:a.first>b.first?-1:byDue(a,b)}
function sorter(){return order==='new'?byNew:byDue}
// 같은 날 올라온 것끼리는 종류를 번갈아 보여 준다
function mixed(list){
  var sorted=list.slice().sort(날짜있음?byNew:byDue), out=[], i=0;
  if(!날짜있음) return sorted;
  while(i<sorted.length){
    var day=sorted[i].first, box={}, keys=['지원','오디션','강사','채용'];
    for(;i<sorted.length&&sorted[i].first===day;i++){var k=sorted[i]._k;if(!box[k])box[k]=[];box[k].push(sorted[i]);if(keys.indexOf(k)<0)keys.push(k)}
    for(var more=true;more;){more=false;keys.forEach(function(k){if(box[k]&&box[k].length){out.push(box[k].shift());more=true}})}
  }
  return out;
}
function inRegion(x){return !F.r||x.region===F.r||x.region==='전국'}
function inGenre(x){return !F.g||x.genre.indexOf(F.g)>=0||!x.genre.length}
function mine(x){return inRegion(x)&&inGenre(x)}
function due(x){if(x.deadline==='상시')return '상시 접수';if(x.deadline===오늘)return '오늘까지';return AC.md(x.deadline)+'까지'}
function href(x){return BASE+'/notice/'+x.id+'/'}
function row(x,withKind){
  var a=el('a','찾-줄글'); a.href=href(x);
  var t=el('b'); if(x.first&&days(x.first,오늘)<=1) t.appendChild(el('span','찾-새것','NEW'));
  t.appendChild(document.createTextNode(AC.clean(x.title))); a.appendChild(t);
  if(x.gain) a.appendChild(el('span','찾-받는',x.gain));
  if(x.who) a.appendChild(el('span','찾-대상','대상: '+x.who));
  var m=el('span','찾-곳');
  if(withKind){m.appendChild(el('em',null,NAMES[x._k]));m.appendChild(document.createTextNode(' · '))}
  m.appendChild(document.createTextNode([x.org,x.region,due(x)].filter(Boolean).join(' · '))); a.appendChild(m);
  return a
}
function fill(box,list,limit,more,withKind,emptyText){
  box.textContent='';
  if(!list.length&&emptyText) box.appendChild(el('div','찾-없음',emptyText));
  list.slice(0,limit).forEach(function(x){box.appendChild(row(x,withKind))});
  more.hidden=list.length<=limit; more.textContent='더 보기 (남은 '+(list.length-limit)+'건)';
}
function option(sel,list,value){sel.textContent='';list.forEach(function(o){var p=el('option',null,o[1]);p.value=o[0];if(o[0]===value)p.selected=true;sel.appendChild(p)})}
function selects(g,r){
  option(g,[['','모든 분야']].concat(GENRES.map(function(k){return [k,k]})),F.g);
  option(r,[['','전국']].concat(REGIONS.map(function(k){return [k,k]})),F.r);
  g.onchange=function(){F.g=g.value;changed()}; r.onchange=function(){F.r=r.value;changed()};
}
function home(){
  $('찾-live').textContent='● LIVE '+오늘.replace(/-/g,'.')+' · 접수 중 '+ALL.length+'건';
  selects($('찾-분야'),$('찾-지역'));
  var box=$('찾-문들'); box.textContent='';
  KINDS.forEach(function(k){
    var n=ALL.filter(function(x){return x._k===k[1]&&mine(x)}).length;
    var a=el('a','찾-문'); a.href='#'+k[0];
    a.appendChild(el('b',null,k[2])); a.appendChild(el('span',null,k[3]));
    var c=el('em',null,String(n)); c.appendChild(el('small',null,'건 ›')); a.appendChild(c);
    box.appendChild(a)
  });
  var other=ALL.filter(function(x){return (x._k==='기관'||x._k==='위원')&&mine(x)}).length;
  $('찾-기타').hidden=!other; $('찾-기타').textContent='단체·기관 대상 모집 '+other+'건';
  var list=mixed(ALL.filter(function(x){return mine(x)&&x._k!=='기관'&&x._k!=='위원'}));
  $('찾-새제목').textContent=날짜있음?'새로 올라온 공고':'마감 가까운 공고';
  $('찾-새곁').textContent=(F.g||F.r)?'내 분야·지역':'전국';
  fill($('찾-새'),list,lim.f,$('찾-새더'),true,'고른 분야·지역에 맞는 공고가 아직 없어요.');
}
function listView(){
  var kind=null; KINDS.forEach(function(k){if(k[0]===view)kind=k});
  var base, title;
  if(kind){base=ALL.filter(function(x){return x._k===kind[1]});title=kind[2]}
  else if(view==='etc'){base=ALL.filter(function(x){return x._k==='기관'||x._k==='위원'});title='단체·기관 대상'}
  else {var words=q.toLowerCase().split(/\s+/).filter(Boolean);
    base=ALL.filter(function(x){var s=(x.title+' '+x.org+' '+x.find+' '+x.gain).toLowerCase();return words.every(function(w){return s.indexOf(w)>=0})});
    title='‘'+q+'’ 찾은 결과'}
  var filtered=base.filter(inRegion).sort(sorter());
  var a=filtered, b=[], c=[];
  if(F.g){a=filtered.filter(function(x){return x.genre.indexOf(F.g)>=0});b=filtered.filter(function(x){return !x.genre.length})}
  if(F.r) c=base.filter(function(x){return !x.region&&inGenre(x)}).sort(sorter());
  $('찾-제목').textContent=title; $('찾-건수').textContent=(a.length+b.length)+'건';
  var tabs=$('찾-갈래'); tabs.textContent=''; tabs.hidden=!kind;
  KINDS.forEach(function(k){var t=el('a',k[0]===view?'on':'',k[2]);t.href='#'+k[0];t.onclick=function(e){e.preventDefault();location.replace('#'+k[0])};tabs.appendChild(t)});
  selects($('찾-분야2'),$('찾-지역2'));
  var o=$('찾-순서'); o.textContent=''; o.hidden=!날짜있음;
  [['new','새로 올라온 순'],['due','마감 가까운 순']].forEach(function(p){var t=el('button',order===p[0]?'on':'',p[1]);t.type='button';t.onclick=function(){order=p[0];draw()};o.appendChild(t)});
  $('찾-머리1').hidden=!F.g; $('찾-머리1').textContent=F.g+' 공고 '+a.length+'건';
  fill($('찾-1'),a,lim.a,$('찾-1더'),!kind,F.g?'이 분야가 적힌 공고는 지금 없어요. 아래도 확인해 보세요.':'맞는 공고가 없어요. 지역을 넓혀 보세요.');
  $('찾-상자2').hidden=!b.length; $('찾-머리2').textContent='분야가 따로 안 적힌 공고 '+b.length+'건';
  fill($('찾-2'),b,lim.b,$('찾-2더'),!kind);
  $('찾-상자3').hidden=!c.length; $('찾-머리3').textContent='지역 확인이 필요한 공고 '+c.length+'건';
  fill($('찾-3'),c,lim.c,$('찾-3더'),!kind);
}
function draw(){
  var isHome=view==='home';
  $('찾기홈').hidden=!isHome; $('찾기목록').hidden=isHome;
  var 아래=$('아래'); if(아래) 아래.hidden=!isHome;   // 목록을 볼 때는 라운지·스토어 구역을 접는다
  if(isHome) home(); else listView();
}
function changed(){reset();store('ac_my',F);draw()}
// 주소의 # 뒷부분이 우리 것일 때만 화면을 바꾼다(#라운지 같은 다른 자리표는 건드리지 않는다)
function parse(){
  var h=''; try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}
  if(h.indexOf('find=')===0){q=h.slice(5);return 'find'}
  if(h===''||h==='home')return 'home';
  if(h==='etc'||KINDS.some(function(k){return k[0]===h}))return h;
  return null;
}
function route(first){
  var v=parse(); if(v===null){if(first!==true)return; v='home'}
  view=v; reset(); draw(); if(first!==true)window.scrollTo(0,0)
}
$('찾-폼').onsubmit=function(e){e.preventDefault();var v=$('찾-q').value.trim();if(v)location.hash='find='+encodeURIComponent(v)};
$('찾-뒤로').onclick=function(){location.hash='home'};
$('찾-기타').onclick=function(){location.hash='etc'};
$('찾-새더').onclick=function(){lim.f+=10;draw()};
$('찾-1더').onclick=function(){lim.a+=20;draw()};
$('찾-2더').onclick=function(){lim.b+=15;draw()};
$('찾-3더').onclick=function(){lim.c+=15;draw()};
(function(){var box=$('찾-흐름'), list=mixed(ALL).slice(0,20);
  list.concat(list).forEach(function(x){var a=el('a');a.href=href(x);
    a.appendChild(el('em',null,NAMES[x._k]));a.appendChild(document.createTextNode(x.org+' · '+AC.clean(x.title)));box.appendChild(a)})})();
window.addEventListener('hashchange',route);
route(true);
})();
