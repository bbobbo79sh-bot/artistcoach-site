// 코치 라운지 · 크루 수다방 화면 (브라우저에서 돈다). 실시간 채팅(웹소켓)은 로그인 서버의 /chat/crew 와 이야기한다.
// 사용자가 쓴 글은 항상 textContent 로만 넣는다. 로그인 토큰은 웹소켓 Sec-WebSocket-Protocol 로 보낸다(주소에 남지 않게).
(function () {
  var A = window.AC, root = document.getElementById('크루수다방');
  if (!A || !root) return;
  if (!A.tok()) { try { sessionStorage.setItem('ac_next', '/membership/chat/'); } catch (e) { } location.replace(A.base + '/login/'); return; }

  var ws = null, me = '', 관리자 = false, 글들 = [], 접속 = 0, 재시도 = 0, 하트 = null, 끝냄 = false, 안읽음 = 0, 정지 = null, 막힘 = '', 소리 = false;
  var 원래제목 = document.title, 칸 = {};

  function h(tag, attr, kids) {
    var e = document.createElement(tag);
    if (attr) for (var k in attr) { if (k === 'text') e.textContent = attr[k]; else if (k === 'class') e.className = attr[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attr[k]); else if (attr[k] !== false && attr[k] != null) e.setAttribute(k, attr[k]); }
    (kids || []).forEach(function (c) { if (c == null) return; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function 시각(s) { var d = new Date(s); if (isNaN(d)) return ''; var p = function (x) { return (x < 10 ? '0' : '') + x; }; return p(d.getHours()) + ':' + p(d.getMinutes()); }
  function 날짜글(s) { var d = new Date(s); if (isNaN(d)) return ''; return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(); }

  // ── 라운지 머리(탭) ─────────────────────────────────
  function 머리() {
    return h('div', {}, [
      h('span', { class: '윗글', text: '코치 라운지' }),
      h('h1', { text: '코치 라운지' }),
      h('div', { class: '탭줄', role: 'tablist' }, [
        h('button', { type: 'button', 'aria-pressed': 'false', text: '🗝 핵심 비법', onclick: function () { location.href = A.base + '/membership/library/'; } }),
        h('button', { type: 'button', 'aria-pressed': 'true', text: '💬 크루 수다방' })
      ])
    ]);
  }
  function 그리기(자식) { root.innerHTML = ''; root.appendChild(머리()); 자식.forEach(function (c) { root.appendChild(c); }); }

  // ── 입장 전: 상태 확인 → (크루 아님 / 별명 / 규칙 동의) → 접속 ──
  function 시작() {
    그리기([h('p', { class: '작은', text: '불러오는 중…' })]);
    A.api('/chat/status').then(function (s) {
      if (s._s === 401) return;
      if (!s.열림) return 그리기([h('div', { class: 'ms-상자', text: '수다방이 아직 준비 중이에요. 조금만 기다려 주세요.' })]);
      if (!s.이용권) return 그리기([h('div', { class: 'ms-상자' }, [h('b', { text: '코치 크루만 들어올 수 있어요.' }), h('br'), document.createTextNode('크루끼리 실시간으로 이야기하는 닫힌 공간이에요.')]), h('a', { class: '단추 주 ms-큰단추', href: A.base + '/membership/', text: '코치 크루 안내 보기' })]);
      if (!s.별명) return 별명화면();
      if (!s.동의) return 규칙화면(s);
      관리자 = !!s.관리자; 정지 = s.정지 ? s.정지.until : null;
      채팅화면(); 연결();
    }, function () { 그리기([h('p', { text: '연결하지 못했어요. 잠시 뒤 다시 해 주세요.' })]); });
  }

  function 별명화면() {
    var 입력 = h('input', { type: 'text', maxlength: '12', placeholder: '수다방에 보일 별명 (2~12자)', 'aria-label': '별명' });
    var 오류 = h('p', { class: 'cm-오류 작은', hidden: 'hidden' });
    function 저장() {
      A.api('/me/nick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 별명: 입력.value }) }).then(function (r) {
        if (r.별명) 시작(); else { 오류.textContent = r.오류 || '정하지 못했어요'; 오류.hidden = false; }
      });
    }
    그리기([h('div', { class: 'ms-상자' }, [h('b', { text: '먼저 별명을 정해 주세요' }), h('p', { class: '작은', text: '수다방에는 실명 대신 별명만 보여요. 구글·카카오 이름은 나가지 않아요.' }), 입력, 오류, h('button', { type: 'button', class: '단추 주', style: 'margin-top:10px', text: '이 별명으로 정하기', onclick: 저장 })])]);
  }

  function 규칙화면(s) {
    var 체크 = h('input', { type: 'checkbox', id: 'cc-동의' });
    var 단추 = h('button', { type: 'button', class: '단추 주 ms-큰단추', text: '동의하고 들어가기', disabled: 'disabled' });
    체크.addEventListener('change', function () { if (체크.checked) 단추.removeAttribute('disabled'); else 단추.setAttribute('disabled', 'disabled'); });
    단추.addEventListener('click', function () {
      단추.setAttribute('disabled', 'disabled');
      A.api('/chat/consent', { method: 'POST' }).then(function (r) { if (r.동의) 시작(); else { 단추.removeAttribute('disabled'); alert(r.오류 || '잠시 뒤 다시 해 주세요.'); } });
    });
    그리기([
      h('div', { class: 'ms-상자' }, [h('b', { text: '크루 수다방 이용 규칙' }), h('ul', { class: 'cc-규칙' }, (s.규칙 || []).map(function (x) { return h('li', { text: x }); }))]),
      h('label', { class: 'ms-동의', style: 'display:flex;gap:10px;align-items:flex-start;margin:14px 2px' }, [체크, h('span', { text: '규칙을 읽었고 지킬게요.' })]),
      단추
    ]);
  }

  // ── 채팅 화면 ───────────────────────────────────────
  function 채팅화면() {
    칸.상태 = h('span', { class: 'cc-상태', text: '연결하는 중…' });
    칸.접속 = h('span', { class: 'cc-접속', text: '' });
    칸.목록 = h('div', { class: 'cc-목록', 'aria-live': 'polite' });
    칸.새글 = h('button', { type: 'button', class: 'cc-새글', hidden: 'hidden', text: '새 글 ↓', onclick: function () { 아래로(true); } });
    칸.알림 = h('p', { class: 'cc-알림 작은', 'aria-live': 'polite' });
    칸.입력 = h('textarea', { rows: '1', maxlength: '200', placeholder: '크루에게 한마디…', 'aria-label': '메시지' });
    칸.세기 = h('small', { class: 'cc-세기', text: '0/200' });
    칸.보내기 = h('button', { type: 'button', class: '단추 주', text: '보내기', onclick: 보내기 });
    칸.입력.addEventListener('input', function () { 칸.세기.textContent = 칸.입력.value.length + '/200'; 칸.입력.style.height = 'auto'; 칸.입력.style.height = Math.min(110, 칸.입력.scrollHeight) + 'px'; });
    칸.입력.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); 보내기(); } });
    칸.목록.addEventListener('scroll', function () { if (가까이아래()) 칸.새글.hidden = true; });
    var 소리단추 = h('button', { type: 'button', class: 'cc-소리', text: '🔕 알림음 꺼짐', onclick: function () { 소리 = !소리; 소리단추.textContent = 소리 ? '🔔 알림음 켜짐' : '🔕 알림음 꺼짐'; if (소리) 삐(); } });
    var 규칙접기 = h('details', { class: 'cc-규칙접기' }, [h('summary', { text: '이용 규칙 · 별명이지만 운영자는 크루가 누구인지 알아요' }), h('ul', { class: 'cc-규칙', id: 'cc-규칙목록' })]);
    A.api('/chat/status').then(function (s) { var ul = document.getElementById('cc-규칙목록'); if (ul) (s.규칙 || []).forEach(function (x) { ul.appendChild(h('li', { text: x })); }); });
    그리기([
      h('div', { class: 'cc-상단' }, [h('span', {}, [칸.상태, document.createTextNode(' · '), 칸.접속]), 소리단추]),
      규칙접기,
      h('div', { class: 'cc-방' }, [칸.목록, 칸.새글]),
      칸.알림,
      h('div', { class: 'cc-쓰기' }, [칸.입력, h('div', { class: 'cc-쓰기줄' }, [칸.세기, 칸.보내기])])
    ]);
    입력상태();
  }

  function 입력상태() {
    var 닫힘 = !!(정지 && Date.parse(정지) > Date.now()) || !!막힘;
    칸.입력.disabled = 닫힘; 칸.보내기.disabled = 닫힘;
    칸.입력.placeholder = 막힘 ? 막힘 : (정지 && Date.parse(정지) > Date.now() ? (정지.indexOf('9999') === 0 ? '이용이 정지됐어요. 읽기만 할 수 있어요.' : '이용이 정지됐어요(' + 정지.slice(0, 10) + '까지). 읽기만 할 수 있어요.') : '크루에게 한마디…');
  }
  function 알리기(글, 종류) { 칸.알림.textContent = 글 || ''; 칸.알림.className = 'cc-알림 작은' + (종류 ? ' ' + 종류 : ''); if (글) { clearTimeout(알리기.t); 알리기.t = setTimeout(function () { 칸.알림.textContent = ''; 칸.알림.className = 'cc-알림 작은'; }, 5000); } }
  function 가까이아래() { var l = 칸.목록; return l.scrollHeight - l.scrollTop - l.clientHeight < 90; }
  function 아래로(강제) { var l = 칸.목록; if (강제 || 가까이아래()) { l.scrollTop = l.scrollHeight; 칸.새글.hidden = true; } else 칸.새글.hidden = false; }

  function 보내기() {
    var 글 = 칸.입력.value.trim();
    if (!글 || !ws || ws.readyState !== 1) { if (!글) return; 알리기('연결이 끊겨 있어요. 잠시 뒤 다시 보내 주세요.', '오류'); return; }
    ws.send(JSON.stringify({ t: 'send', 글: 글 }));
    칸.입력.value = ''; 칸.세기.textContent = '0/200'; 칸.입력.style.height = 'auto'; 칸.입력.focus();
  }

  // ── 말풍선 ──
  function 말풍선(m) {
    var 내것 = m.k === me;
    var 줄 = h('div', { class: 'cc-줄 ' + (내것 ? '나' : '남') + (m.숨김 ? ' 숨김' : ''), 'data-id': m.id });
    var 작업 = h('div', { class: 'cc-작업', hidden: 'hidden' });
    var 말 = h('div', { class: 'cc-말' + (m.운영 ? ' 운영' : '') + (내것 ? ' 내것' : ''), role: 'button', tabindex: '0' }, [
      내것 ? null : h('b', { class: 'cc-이름', text: m.n + (m.운영 ? ' · 운영자' : '') }),
      h('span', { class: 'cc-글', text: m.글 }),
      h('small', { class: 'cc-시각', text: 시각(m.시각) + (관리자 && m.신고 ? ' · 신고 ' + m.신고 + (m.숨김 ? ' · 숨김' : '') : '') })
    ]);
    function 펼치기() { 작업.hidden = !작업.hidden; }
    말.addEventListener('click', 펼치기);
    말.addEventListener('keydown', function (e) { if (e.key === 'Enter') 펼치기(); });
    var 단추들 = [];
    if (!내것 && !m.운영) 단추들.push(h('button', { type: 'button', class: 'cc-작은', text: '⚑ 신고', onclick: function () { if (confirm('이 글을 운영자에게 신고할까요? 신고가 쌓이면 확인할 때까지 숨겨져요.')) 전송({ t: 'report', id: m.id }); } }));
    if (내것 || 관리자) 단추들.push(h('button', { type: 'button', class: 'cc-작은', text: '삭제', onclick: function () { if (confirm('이 글을 지울까요?')) 전송({ t: 'del', id: m.id }); } }));
    if (관리자 && !m.운영) {
      var 기간 = h('select', { 'aria-label': '정지 기간' }, [['1', '1일 정지'], ['7', '7일 정지'], ['30', '30일 정지'], ['-1', '영구 정지'], ['0', '정지 해제']].map(function (x) { return h('option', { value: x[0], text: x[1] }); }));
      단추들.push(기간);
      단추들.push(h('button', { type: 'button', class: 'cc-작은', text: '적용', onclick: function () { if (confirm('이 글쓴이를 "' + 기간.options[기간.selectedIndex].text + '" 할까요?')) 전송({ t: 'ban', id: m.id, 일수: parseInt(기간.value, 10) }); } }));
      if (m.숨김) 단추들.push(h('button', { type: 'button', class: 'cc-작은', text: '숨김 풀기', onclick: function () { 전송({ t: 'restore', id: m.id }); } }));
    }
    단추들.forEach(function (b) { 작업.appendChild(b); });
    줄.appendChild(말); if (단추들.length) 줄.appendChild(작업);
    return 줄;
  }
  function 전송(값) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(값)); }

  function 전체그리기() {
    칸.목록.innerHTML = '';
    if (!글들.length) 칸.목록.appendChild(h('p', { class: 'cc-비었음', text: '아직 대화가 없어요. 첫 인사를 남겨 보세요 👋' }));
    var 앞날 = '';
    글들.forEach(function (m) { 앞날 = 날짜줄(m, 앞날); 칸.목록.appendChild(말풍선(m)); });
    아래로(true);
  }
  function 날짜줄(m, 앞날) { var d = 날짜글(m.시각); if (d !== 앞날) { 칸.목록.appendChild(h('div', { class: 'cc-날짜', text: d })); } return d; }
  function 줄찾기(id) { return 칸.목록.querySelector('[data-id="' + id + '"]'); }
  function 한줄넣기(m) {
    var 빈 = 칸.목록.querySelector('.cc-비었음'); if (빈) 빈.remove();
    if (줄찾기(m.id)) return;
    var 앞 = 글들.length ? 글들[글들.length - 1].시각 : '';
    if (!앞 || 날짜글(앞) !== 날짜글(m.시각)) 칸.목록.appendChild(h('div', { class: 'cc-날짜', text: 날짜글(m.시각) }));
    칸.목록.appendChild(말풍선(m));
  }

  // ── 소리·제목 알림 ──
  function 삐() { try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.04; o.connect(g); g.connect(c.destination); o.start(); setTimeout(function () { o.stop(); c.close(); }, 130); } catch (e) { } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { 안읽음 = 0; document.title = 원래제목; } });

  // ── 서버에서 온 것 ──
  function 받기(d) {
    if (d.t === 'hello') {
      me = d.나; 관리자 = !!d.관리자; 글들 = d.글들 || []; 접속 = d.접속 || 0; 막힘 = d.막힘 ? d.막힘.글 : '';
      칸.상태.textContent = '연결됨'; 칸.상태.className = 'cc-상태 켜짐'; 칸.접속.textContent = '지금 ' + 접속 + '명'; 전체그리기(); 입력상태();
    } else if (d.t === 'msg') {
      한줄넣기(d.m); 글들.push(d.m); if (글들.length > 100) 글들.shift();
      if (d.m.k === me) 아래로(true); else { 아래로(false); if (document.hidden) { 안읽음++; document.title = '(' + 안읽음 + ') 크루 수다방'; } if (소리) 삐(); }
    } else if (d.t === 'del') {
      글들 = 글들.filter(function (m) { return m.id !== d.id; }); var 줄 = 줄찾기(d.id); if (줄) 줄.remove();
    } else if (d.t === 'hide') {
      if (d.m) { 바꾸기(d.m); } else { 글들 = 글들.filter(function (m) { return m.id !== d.id; }); var z = 줄찾기(d.id); if (z) z.remove(); }
    } else if (d.t === 'show') {
      var 이미 = 줄찾기(d.m.id);
      if (이미) 바꾸기(d.m);
      else { 글들.push(d.m); 글들.sort(function (a, b) { return a.시각 < b.시각 ? -1 : 1; }); 전체그리기(); }
    } else if (d.t === 'flag') { 바꾸기(d.m);
    } else if (d.t === 'online') { 접속 = d.n; 칸.접속.textContent = '지금 ' + 접속 + '명';
    } else if (d.t === 'banned') { 정지 = d.until; 입력상태(); 알리기(d.until ? '이용이 정지됐어요. 읽기만 할 수 있어요.' : '정지가 풀렸어요. 이제 글을 쓸 수 있어요.', d.until ? '오류' : ''); }
    else if (d.t === 'err') {
      알리기(d.글 || '처리하지 못했어요', '오류');
      if (d.코드 === '이용권' || d.코드 === '정지') { 막힘 = d.코드 === '이용권' ? d.글 : ''; if (d.코드 === '정지') 정지 = d.글.indexOf('9999') >= 0 ? '9999-12-31T00:00:00Z' : (정지 || new Date(Date.now() + 86400e3).toISOString()); 입력상태(); }
    } else if (d.t === 'ok') { 알리기(d.글); }
  }
  function 바꾸기(m) {
    글들 = 글들.map(function (x) { return x.id === m.id ? m : x; });
    var 옛 = 줄찾기(m.id); if (옛) 옛.replaceWith(말풍선(m));
  }

  // ── 연결 ──
  function 연결() {
    끝냄 = false;
    var 주소 = String(A.server).replace(/^http/, 'ws').replace(/\/+$/, '') + '/chat/crew';
    try { ws = new WebSocket(주소, ['acchat', A.tok()]); } catch (e) { return 다시연결(); }
    ws.onopen = function () { 재시도 = 0; ws.send(JSON.stringify({ t: 'hi' })); clearInterval(하트); 하트 = setInterval(function () { 전송({ t: 'ping' }); }, 25000); };
    ws.onmessage = function (e) { var d; try { d = JSON.parse(e.data); } catch (x) { return; } 받기(d); };
    ws.onclose = function () { clearInterval(하트); if (!끝냄) { if (칸.상태) { 칸.상태.textContent = '연결이 끊겼어요. 다시 연결하는 중…'; 칸.상태.className = 'cc-상태'; } 다시연결(); } };
    ws.onerror = function () { };
  }
  function 다시연결() {
    var 기다림 = Math.min(15000, 1000 * Math.pow(2, 재시도++));
    setTimeout(function () {
      A.api('/chat/status').then(function (s) {   // 구독이 끝났거나 정지·동의가 바뀌었는지 보고, 들어갈 수 있을 때만 다시 연결한다
        if (s._s === 401) return;
        if (!s.이용권 || !s.동의 || !s.별명) { 끝냄 = true; 시작(); return; }
        정지 = s.정지 ? s.정지.until : null; if (칸.입력) 입력상태(); 연결();
      }, function () { 다시연결(); });
    }, 기다림);
  }
  window.addEventListener('pagehide', function () { 끝냄 = true; try { if (ws) ws.close(); } catch (e) { } });

  시작();
})();
