(function(){
  var 단추들=[].slice.call(document.querySelectorAll('.증분야 .고르기 button')),판들=[].slice.call(document.querySelectorAll('.증분야 .판'));
  function 고르기(n){단추들.forEach(function(b,i){b.setAttribute('aria-pressed',i===n)});판들.forEach(function(p,i){p.hidden=i!==n})}
  if(단추들.length&&단추들.length===판들.length){단추들[0].parentNode.hidden=false;단추들.forEach(function(b,i){b.addEventListener('click',function(){고르기(i)})});고르기(0)}
  var 상자=document.querySelector('.증확인');
  if(상자){var 칸=[].slice.call(상자.querySelectorAll('input')),글=상자.querySelector('.세기');
    var 세기=function(){var n=칸.filter(function(c){return c.checked}).length;글.textContent=n===칸.length?'모두 확인했어요':칸.length+'개 중 '+n+'개'};
    상자.addEventListener('change',세기);세기()}
})();
