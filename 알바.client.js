// /crew/ 화면 동작. 받은 제목·안내·동의 글은 전부 textContent 로만 넣는다(HTML 로 해석하지 않는다).
// 계좌번호·연락처는 주소(URL)·저장소·콘솔 어디에도 남기지 않는다. 폰에 저장하는 것은 신청 id(m)와 열쇠(t)뿐이다.
(function () {
  'use strict';
  var app = document.getElementById('app');
  var API = app.getAttribute('data-api');
  var id = new URLSearchParams(location.search).get('id') || '';
  var 저장이름 = 'crew_' + id;
  var 표 = null;          // { m, t }
  var 적는중 = false;     // 나가기 전에 한 번 물어볼지
  var 카톡 = /KAKAOTALK/i.test(navigator.userAgent);
  var 찍는칸 = null;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (a) {
      if (a === 'text') n.textContent = attrs[a];
      else if (a === 'class') n.className = attrs[a];
      else n.setAttribute(a, attrs[a]);
    });
    (kids || []).forEach(function (k) { if (k) n.appendChild(k); });
    return n;
  }
  function show() {
    app.textContent = '';
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) app.appendChild(arguments[i]);
    window.scrollTo(0, 0);
  }
  function card() { return el('div', { class: 'card' }, Array.prototype.slice.call(arguments)); }
  function button(text, cls, act) {
    var b = el('button', { type: 'button', class: cls || 'btn', text: text });
    if (act) b.onclick = act;
    return b;
  }
  function message(title, text, retry) {
    show(card(el('h1', { text: title }), text ? el('p', { text: text }) : null, retry ? button('다시 불러오기', 'btn line', load) : null));
  }
  function call(url, options, 초) {
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, (초 || 40) * 1000);
    var o = { credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: stop.signal };
    Object.keys(options || {}).forEach(function (k) { o[k] = options[k]; });
    return fetch(url, o).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).finally(function () { clearTimeout(timer); });
  }
  function post(body, 초) {
    return call(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, 초);
  }
  function 상황() {
    var url = API + '?a=crew&id=' + encodeURIComponent(id);
    if (표) url += '&m=' + encodeURIComponent(표.m) + '&t=' + encodeURIComponent(표.t);
    return call(url + '&_=' + Date.now());
  }

  // ───── 폰에 저장 (저장이 막힌 브라우저에서는 이 화면을 닫을 때까지만 기억) ─────
  function 기억읽기() {
    try {
      var o = JSON.parse(localStorage.getItem(저장이름) || 'null');
      if (o && typeof o.m === 'string' && typeof o.t === 'string' && o.m && o.t) 표 = { m: o.m, t: o.t };
    } catch (e) { /* 없으면 처음 온 것 */ }
  }
  function 기억하기(m, t) {
    표 = { m: String(m), t: String(t) };
    try { localStorage.setItem(저장이름, JSON.stringify(표)); } catch (e) { /* 막혀 있으면 넘어간다 */ }
  }

  // ───── 때: 시트 글자 'yyyy-MM-dd HH:mm' 은 한국 시각. 서버처럼 UTC 인 것처럼 세어 비교한다 ─────
  function 때(글) {
    var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(글 || ''));
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : 0;
  }
  function 두자(n) { return (n < 10 ? '0' : '') + n; }
  function 시계(ms) { var d = new Date(ms); return 두자(d.getUTCHours()) + ':' + 두자(d.getUTCMinutes()); }
  function 날(ms) { var d = new Date(ms); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일(' + '일월화수목금토'.charAt(d.getUTCDay()) + ')'; }
  function 날시(ms) { return 날(ms) + ' ' + 시계(ms); }
  function 지금() { return Date.now() + 9 * 3600000; }
  function 일시글(d) {
    var a = 때(d['시작']), b = 때(d['끝']);
    if (!a) return String(d['시작'] || '');
    if (!(b > a)) return 날시(a);
    return 날시(a) + ' ~ ' + (날(a) === 날(b) ? 시계(b) : 날시(b));
  }
  function 돈(x) {
    var s = String(x || '').replace(/[,\s원₩]/g, '');
    return /^\d+$/.test(s) ? Number(s).toLocaleString('ko-KR') + '원' : String(x || '');
  }
  // 사진 올리는 때 (서버의 규칙과 같음. 단추를 켜는 것은 서버 답으로만 하고, 이 값은 안내 글에만 쓴다)
  function 구간(d, 종류) {
    var a = 때(d['시작']), b = 때(d['끝']);
    if (!a) return null;
    if (종류 === '출석') return [a - 3 * 3600000, a + 30 * 60000];
    return b > a ? [b - 20 * 60000, b + 6 * 3600000] : [a + 3600000, a + 12 * 3600000];
  }

  function 행사카드(d, 덧) {
    var dl = el('dl', {});
    [['일시', 일시글(d)], ['장소', String(d['장소'] || '')], ['알바비', 돈(d['알바비'])]].forEach(function (x) {
      if (!x[1]) return;
      dl.appendChild(el('dt', { text: x[0] }));
      dl.appendChild(el('dd', { text: x[1] }));
    });
    return card(el('h1', { text: d['제목'] || '방청객 알바' }), dl, 덧);
  }
  function 안내카드(d) {
    return d['안내'] ? card(el('h2', { text: '안내' }), el('p', { text: d['안내'] })) : null;
  }

  function load() {
    적는중 = false;
    if (!/^[A-Za-z0-9]{6,24}$/.test(id)) {
      message('행사를 찾을 수 없어요', '받은 링크를 처음부터 끝까지 그대로 열어 주세요.');
      return;
    }
    show(card(el('p', { text: '불러오는 중이에요…' })));
    상황().then(route).catch(function () {
      message('연결이 되지 않았어요', '인터넷 연결을 확인하고 다시 불러와 주세요.', true);
    });
  }
  function route(d, 알림) {
    if (d && d['상태']) {
      document.title = (d['제목'] || '방청객 알바') + ' · 문화공장';
      if (d['나']) 진행(d, 알림);
      else if (d['상태'] === '모집 중') 신청(d);
      else 마감(d);
    } else if (d && d['살아있음']) message('준비 중이에요', '신청 받기를 준비하고 있어요. 조금 뒤에 다시 열어 주세요.', true);
    else message('행사를 열 수 없어요', (d && d['오류']) || '잠시 뒤 다시 시도해 주세요.', true);
  }

  function 마감(d) {
    show(행사카드(d),
      card(el('h2', { text: d['상태'] === '끝' ? '끝난 행사예요' : '모집이 끝났어요' }),
        el('p', { text: '이미 신청하신 분은 아래 단추를 눌러 주세요.' }),
        button('신청한 적 있어요', 'btn', function () { 찾기(d); })));
  }

  // ───── 신청한 적 있어요 ─────
  function 찾기(d) {
    적는중 = false;
    var 이름 = el('input', { type: 'text', id: 'q-name', maxlength: '20', autocomplete: 'name' });
    var 번호 = el('input', { type: 'tel', id: 'q-tel', maxlength: '20', inputmode: 'numeric', autocomplete: 'tel' });
    var warn = el('p', { class: 'warn', role: 'alert' });
    var go = button('확인하기');
    go.onclick = function () {
      var n = 이름.value.trim(), p = 번호.value.replace(/[^0-9]/g, '');
      warn.textContent = '';
      if (n.length < 2) { warn.textContent = '성함을 적어 주세요.'; 이름.focus(); return; }
      if (p.length < 9) { warn.textContent = '연락처를 적어 주세요.'; 번호.focus(); return; }
      go.disabled = true; go.textContent = '확인하는 중…';
      var back = function (text) { go.disabled = false; go.textContent = '확인하기'; warn.textContent = text; };
      post({ a: 'crewfind', id: id, '성함': n, '연락처': p }).then(function (r) {
        if (r && r['완료'] && r.m && r.t) { 기억하기(r.m, r.t); load(); return; }
        back((r && r['오류']) || '확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
      }).catch(function () { back('연결이 되지 않았어요. 인터넷을 확인하고 다시 눌러 주세요.'); });
    };
    show(card(el('h1', { text: '신청한 적 있어요' }),
      el('p', { class: 'sub', text: '신청할 때 적은 성함과 연락처를 넣어 주세요.' }),
      el('div', { class: 'field', style: 'margin-top:18px' }, [el('label', { class: 'label', for: 'q-name', text: '성함' }), 이름]),
      el('div', { class: 'field' }, [el('label', { class: 'label', for: 'q-tel', text: '연락처' }), 번호]),
      warn, go,
      button('돌아가기', 'btn line', function () { route(d); })));
  }

  // ───── 서명 칸: 안쪽 크기를 고정해 두면 화면 크기가 바뀌어도 그린 것이 남는다 ─────
  function pad(changed) {
    var c = el('canvas', { width: '900', height: '300', 'aria-label': '서명하는 칸' });
    var g = c.getContext('2d');
    var drawing = null, ink = 0;
    function at(e) {
      var r = c.getBoundingClientRect();
      return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height];
    }
    function line(a, b) {
      g.strokeStyle = '#0B1B3B'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    c.addEventListener('pointerdown', function (e) {
      if (drawing) return;
      e.preventDefault();
      try { c.setPointerCapture(e.pointerId); } catch (x) { /* 없으면 그냥 그린다 */ }
      drawing = { pid: e.pointerId, p: at(e) };
      line(drawing.p, [drawing.p[0] + 0.1, drawing.p[1]]);
      changed();
    });
    c.addEventListener('pointermove', function (e) {
      if (!drawing || e.pointerId !== drawing.pid) return;
      e.preventDefault();
      var p = at(e);
      line(drawing.p, p);
      ink += Math.abs(p[0] - drawing.p[0]) + Math.abs(p[1] - drawing.p[1]);
      drawing.p = p;
    });
    function up(e) { if (drawing && e.pointerId === drawing.pid) drawing = null; }
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    var clear = el('button', { type: 'button', text: '지우기' });
    clear.onclick = function () { g.clearRect(0, 0, c.width, c.height); ink = 0; };
    return {
      node: el('div', {}, [c, el('div', { class: 'row' }, [el('span', { text: '손가락으로 서명해 주세요' }), clear])]),
      signed: function () { return ink > 120; },   // 점 하나·짧은 선은 서명으로 보지 않는다
      png: function () {   // 45,000자를 넘지 않게 점점 줄여 본다
        var sizes = [0.66, 0.5, 0.36];
        for (var i = 0; i < sizes.length; i++) {
          var s = document.createElement('canvas');
          s.width = Math.round(c.width * sizes[i]); s.height = Math.round(c.height * sizes[i]);
          s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
          var url = s.toDataURL('image/png');
          if (url.length <= 45000) return url;
        }
        return '';
      }
    };
  }

  // ───── 신청 ─────
  var 은행들 = ['국민은행', '신한은행', '우리은행', '하나은행', '농협', '기업은행', '카카오뱅크', '토스뱅크', '케이뱅크', '새마을금고', '신협', '우체국', 'SC제일은행', '씨티은행', '부산은행', 'iM뱅크(대구)', '경남은행', '광주은행', '전북은행', '제주은행', '수협', '산업은행'];
  var 직접 = '그 밖(직접 적기)';

  function 신청(d) {
    var 동의글 = d['동의'] || {};
    if (!String(동의글['개인정보'] || '').trim() || !String(동의글['비밀유지'] || '').trim()) {
      show(행사카드(d), card(el('h2', { text: '신청 준비 중이에요' }), el('p', { text: '조금 뒤에 다시 열어 주세요. 계속 이러면 링크를 보낸 분께 알려 주세요.' }), button('다시 불러오기', 'btn line', load)));
      return;
    }
    var warn = el('p', { class: 'warn', role: 'alert' });
    function 고침() { 적는중 = true; warn.textContent = ''; }
    function 칸(아이디, 이름표, input, 도움) {
      var wrap = el('div', { class: 'field' }, [el('label', { class: 'label', for: 아이디, text: 이름표 }), input, 도움 ? el('span', { class: 'hint', text: 도움 }) : null]);
      wrap.addEventListener('input', function () { wrap.classList.remove('bad'); 고침(); });
      return wrap;
    }
    var 성함 = el('input', { type: 'text', id: 'f-name', maxlength: '20', autocomplete: 'name' });
    var 연령 = el('input', { type: 'text', id: 'f-age', maxlength: '2', inputmode: 'numeric', autocomplete: 'off' });
    var 성별들 = ['남', '여', '밝히지 않음'].map(function (g, i) {
      var r = el('input', { type: 'radio', name: 'gender', id: 'f-g' + i, value: g });
      return { input: r, node: el('label', { class: 'one', for: 'f-g' + i }, [r, el('span', { text: g })]) };
    });
    var 지역 = el('input', { type: 'text', id: 'f-area', maxlength: '30', autocomplete: 'off', placeholder: '예: 인천 서구' });
    var 연락처 = el('input', { type: 'tel', id: 'f-tel', maxlength: '20', inputmode: 'numeric', autocomplete: 'tel' });
    var 은행 = el('select', { id: 'f-bank' }, [el('option', { value: '', text: '은행을 골라 주세요' })].concat(은행들.concat(직접).map(function (b) { return el('option', { value: b, text: b }); })));
    var 은행글 = el('input', { type: 'text', maxlength: '20', placeholder: '은행 이름', autocomplete: 'off', 'aria-label': '은행 이름' });
    은행글.hidden = true;
    var 계좌 = el('input', { type: 'text', id: 'f-account', maxlength: '30', inputmode: 'numeric', autocomplete: 'off' });
    var 예금주 = el('input', { type: 'text', id: 'f-holder', maxlength: '20', autocomplete: 'off' });
    은행.addEventListener('change', function () { 은행글.hidden = 은행.value !== 직접; 은행칸.classList.remove('bad'); 고침(); });

    var 성함칸 = 칸('f-name', '성함', 성함);
    var 연령칸 = 칸('f-age', '연령 (만 나이)', 연령, '만 19세 이상만 신청할 수 있어요.');
    var 성별칸 = el('div', { class: 'field', role: 'radiogroup', 'aria-label': '성별' }, [el('div', { class: 'label', text: '성별' }),
      el('div', { class: 'choose' }, 성별들.map(function (x) { return x.node; }))]);
    성별칸.addEventListener('change', function () { 성별칸.classList.remove('bad'); 고침(); });
    var 지역칸 = 칸('f-area', '사는 지역', 지역);
    var 연락처칸 = 칸('f-tel', '연락처', 연락처);
    var 은행칸 = 칸('f-bank', '은행', 은행);
    은행칸.appendChild(은행글);
    var 계좌칸 = 칸('f-account', '계좌번호', 계좌, '알바비를 받을 계좌예요.');
    var 예금주칸 = 칸('f-holder', '예금주', 예금주);

    function 동의칸(키, 제목, 이름표, 글) {
      var input = el('input', { type: 'checkbox', id: 'a-' + 키 });
      var wrap = el('div', { class: 'agree' }, [
        el('h2', { text: 제목, style: 'margin:0' }),
        el('details', {}, [el('summary', { text: '내용 읽기' }), el('p', { text: 글 })]),
        el('label', { class: 'check', for: 'a-' + 키 }, [input, el('span', { text: 이름표 })])
      ]);
      input.addEventListener('change', function () { wrap.classList.remove('bad'); 고침(); });
      return { input: input, wrap: wrap };
    }
    var 개인 = 동의칸('info', '개인정보 수집·이용', '동의해요 (필수)', 동의글['개인정보']);
    var 비밀 = 동의칸('secret', '비밀 유지 서약', '지킬게요 (필수)', 동의글['비밀유지']);
    var 연락 = String(동의글['연락'] || '').trim() ? 동의칸('news', '다음 알바 연락', '연락받을게요 (선택)', 동의글['연락']) : null;

    var sign = pad(function () { 서명칸.classList.remove('bad'); 고침(); });
    var 서명칸 = el('div', { class: 'card' }, [el('h2', { text: '서명' }), sign.node]);

    var hp = el('input', { type: 'text', name: 'hp', tabindex: '-1', autocomplete: 'off' });
    var trap = el('div', { class: 'trap', 'aria-hidden': 'true' }, [hp]);
    var 이미있음 = button('신청한 적 있어요', 'btn line', function () { 찾기(d); });
    var send = button('신청하기', 'btn big');

    function fail(wrap, text, input) {
      wrap.appendChild(warn);   // 막힌 칸 바로 밑에 보인다
      warn.textContent = text;
      wrap.classList.add('bad');
      if (input) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
      wrap.scrollIntoView({ block: 'center' });
    }
    send.onclick = function () {
      send.parentNode.insertBefore(warn, send);   // 서버가 돌려준 말은 단추 위에
      warn.textContent = '';
      var n = 성함.value.trim();
      var age = 연령.value.trim();
      var tel = 연락처.value.replace(/[^0-9]/g, '');
      var gender = 성별들.filter(function (x) { return x.input.checked; }).map(function (x) { return x.input.value; })[0] || '';
      var area = 지역.value.trim();
      var bank = (은행.value === 직접 ? 은행글.value : 은행.value).trim();
      var acc = 계좌.value.replace(/[^0-9\-]/g, '');
      var holder = 예금주.value.trim();
      if (n.length < 2) return fail(성함칸, '성함을 적어 주세요.', 성함);
      if (!/^\d{1,2}$/.test(age) || +age < 19) return fail(연령칸, '만 나이를 숫자로 적어 주세요. 만 19세 이상만 신청할 수 있어요.', 연령);
      if (!gender) return fail(성별칸, '성별을 골라 주세요.', 성별들[0].input);
      if (area.length < 2) return fail(지역칸, '사는 지역을 적어 주세요. (예: 인천 서구)', 지역);
      if (tel.length < 9 || tel.length > 11) return fail(연락처칸, '연락처를 숫자로 적어 주세요.', 연락처);
      if (!bank) return fail(은행칸, '은행을 골라 주세요.', 은행.value === 직접 ? 은행글 : 은행);
      if (acc.replace(/-/g, '').length < 6) return fail(계좌칸, '계좌번호를 적어 주세요.', 계좌);
      if (holder.length < 2) return fail(예금주칸, '예금주 이름을 적어 주세요.', 예금주);
      if (!개인.input.checked) return fail(개인.wrap, '개인정보 수집·이용에 동의해 주세요.');
      if (!비밀.input.checked) return fail(비밀.wrap, '비밀 유지 서약에 동의해 주세요.');
      if (!sign.signed()) return fail(서명칸, '서명을 해 주세요.');
      var png = sign.png();
      if (!png) return fail(서명칸, '서명을 지우고 조금 더 간단하게 해 주세요.');
      var body = { a: 'crewjoin', id: id, '성함': n, '연령': Number(age), '성별': gender, '지역': area, '연락처': tel, '은행': bank, '계좌': acc, '예금주': holder,
        '동의': { '개인정보': true, '비밀유지': true, '연락': !!(연락 && 연락.input.checked) }, '서명': png, '기기': navigator.userAgent.slice(0, 300), hp: hp.value };
      send.disabled = true; send.textContent = '보내는 중…';
      var back = function (text) { send.disabled = false; send.textContent = '신청하기'; warn.textContent = text; };
      var 끝남 = function (m, t, 알림) {
        적는중 = false;
        기억하기(m, t);
        show(card(el('p', { text: '불러오는 중이에요…' })));
        상황().then(function (now) { route(now, 알림); }).catch(function () {
          message('신청은 잘 됐어요', '화면을 불러오지 못했어요. 인터넷을 확인하고 다시 불러와 주세요.', true);
        });
      };
      post(body).then(function (r) {
        if (r && r['완료'] && r.m && r.t) return 끝남(r.m, r.t, '신청이 끝났어요');
        // 이미 신청된 연락처: 성함까지 맞으면 바로 이어 준다(앞선 신청의 답을 못 받았을 때)
        if (r && r['이미']) {
          return post({ a: 'crewfind', id: id, '성함': n, '연락처': tel }).then(function (f) {
            if (f && f['완료'] && f.m && f.t) 끝남(f.m, f.t, '이미 신청하셨어요');
            else back(r['오류']);
          });
        }
        back((r && r['오류']) || '신청하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
      }).catch(function () {
        back('신청된 것이 확인되지 않았어요. 인터넷을 확인하고 다시 눌러 주세요.');
      });
    };

    var 방법 = el('ol', { class: 'how' }, [
      '여기서 신청해요.',
      '공연 날, 현장에서 사진을 찍어 올려 출석 인증을 해요.',
      '공연이 끝나면 사진을 한 번 더 올려 관람 인증을 해요.',
      '관람 인증 뒤 1일 안에 알바비를 입금해요.'
    ].map(function (t) { return el('li', { text: t }); }));

    show(행사카드(d),
      이미있음,
      el('div', { style: 'height:12px' }),
      안내카드(d),
      card(el('h2', { text: '이렇게 진행돼요' }), 방법),
      card(el('h2', { text: '신청서' }), 성함칸, 연령칸, 성별칸, 지역칸, 연락처칸, 은행칸, 계좌칸, 예금주칸),
      card(개인.wrap, 비밀.wrap, 연락 ? 연락.wrap : null),
      서명칸, trap, warn, send,
      button('신청한 적 있어요', 'btn line', function () { 찾기(d); }));
  }

  // ───── 내 진행 상황 ─────
  function 진행(d, 알림) {
    적는중 = false;
    var 나 = d['나'];
    var 출석 = String(나['출석시각'] || ''), 관람 = String(나['관람시각'] || ''), 입금 = String(나['입금'] || '');
    var 입금됨 = /입금함|입금 ?완료|^완료$/.test(입금);
    var 이번 = !출석 ? 2 : !관람 ? 3 : 4;
    var 다함 = !!출석 && !!관람;   // 회사가 '사진 다시 요청'을 하면 한쪽 시각이 비어 다시 거짓이 된다
    function 시각글(s) { var t = 때(s); return t ? 날시(t) : s; }
    function 줄(n, 이름, 설명, 끝) {
      return el('li', { class: 끝 ? 'done' : n === 이번 ? 'now' : '' }, [
        el('span', { class: 'dot', 'aria-hidden': 'true', text: 끝 ? '✓' : String(n) }),
        el('div', {}, [el('b', { text: 이름 + (끝 ? ' 완료' : '') }), 설명 ? el('span', { class: 'when', text: 설명 }) : null])
      ]);
    }
    function 언제(종류) {
      var g = 구간(d, 종류);
      return g ? 날시(g[0]) + '부터 ' + (날(g[0]) === 날(g[1]) ? 시계(g[1]) : 날시(g[1])) + '까지' : '';
    }
    var steps = el('ol', { class: 'steps' }, [
      줄(1, '신청', '', true),
      줄(2, '출석 인증', 출석 ? 시각글(출석) : 언제('출석'), !!출석),
      줄(3, '관람 인증', 관람 ? 시각글(관람) : 언제('관람'), !!관람),
      줄(4, '입금', 입금됨 ? '' : '관람 인증 뒤 1일 안', 입금됨)
    ]);

    var 할일;
    if (다함) {
      할일 = el('div', { class: 'card good' }, [
        el('h2', { text: 입금됨 ? '알바비를 입금했어요' : '관람 인증이 끝났어요' }),
        el('p', { text: 입금됨 ? '통장을 확인해 주세요. 함께해 주셔서 고마워요.' : '알바비는 1일 안에 입금돼요.' })
      ]);
    } else {
      var 종류 = 출석 ? '관람' : '출석';
      var 가능 = !!나[종류 + '가능'];
      var go = button('📷 ' + 종류 + ' 인증 사진 찍기', 'btn big', function () { 찍기(d, 종류); });
      go.disabled = !가능;
      var g = 구간(d, 종류), 말 = '';
      if (!가능) {
        if (g && 지금() < g[0]) 말 = 날시(g[0]) + '부터 할 수 있어요.';
        else if (g && 지금() > g[1]) 말 = 종류 + ' 인증 시간이 지났어요. 담당자에게 알려 주세요.';
        else 말 = '아직 할 수 없어요. 아래 ‘다시 확인하기’를 눌러 주세요.';
      } else if ((종류 === '출석' && 관람) || (g && 지금() > g[1])) {
        // 인증 시간이 지났는데 켜져 있거나, 관람까지 했는데 출석이 비어 있으면 회사가 '사진 다시 요청'을 한 것
        말 = '사진을 다시 올려 달라는 요청이 있어요. 새로 찍어 올려 주세요.';
      } else {
        말 = 종류 === '출석' ? '공연장에 도착해서 현장 사진을 찍어 주세요.' : '공연이 끝난 뒤 현장 사진을 찍어 주세요.';
      }
      할일 = el('div', { class: 'card' }, [el('h2', { text: '지금 할 일: ' + 종류 + ' 인증' }), el('p', { text: 말, style: 'margin-top:0' }), go]);
    }

    var 밖으로 = null;
    if (카톡 && !다함) {
      밖으로 = el('div', { class: 'card kakao' }, [
        el('p', { style: 'margin-top:0', text: '사진 찍기가 안 되면 인터넷 앱에서 열어 주세요. 그때는 ‘신청한 적 있어요’로 들어오면 돼요.' }),
        el('a', { class: 'btn line', href: 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href), text: '인터넷 앱에서 열기' })
      ]);
    }

    show(
      card(el('h1', { text: 나['성함'] + '님' + (알림 ? ', ' + 알림 : '') }),
        el('p', { class: 'sub', text: 다함 ? '진행 상황이에요.' : 출석 ? '공연이 끝나면 이 링크를 다시 열어 주세요.' : '공연 날 이 링크를 다시 열어 주세요.' })),
      할일,
      card(el('h2', { text: '내 진행 상황' }), steps, button('다시 확인하기', 'btn line', load)),
      밖으로,
      행사카드(d),
      안내카드(d));
  }

  // ───── 사진: 카메라 열기 → 줄이기 → 미리 보기 → 올리기 ─────
  function 찍기(d, 종류) {
    if (찍는칸) 찍는칸.remove();
    var input = el('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'trap', tabindex: '-1', 'aria-hidden': 'true' });
    찍는칸 = input;
    document.body.appendChild(input);
    input.onchange = function () {
      var file = input.files && input.files[0];
      if (!file) return;
      show(card(el('p', { text: '사진을 준비하는 중이에요…' })));
      줄이기(file).then(function (사진) { 미리보기(d, 종류, 사진); }).catch(function () {
        show(card(el('h2', { text: '사진을 읽지 못했어요' }), el('p', { text: '다시 찍어 주세요.' }),
          button('📷 다시 찍기', 'btn big', function () { 찍기(d, 종류); }),
          button('돌아가기', 'btn line', function () { route(d); })));
      });
    };
    input.click();
  }
  // 큰 사진: 긴 변 1200px · jpeg 0.7, 600,000자까지. 작은 사진(회사가 한 화면에 깔아 보는 것): 240px · 0.6, 30,000자까지.
  function 줄이기(file) {
    return new Promise(function (ok, no) {
      var im = new Image();
      var src = URL.createObjectURL(file);
      im.onerror = function () { URL.revokeObjectURL(src); no(new Error('read')); };
      im.onload = function () {
        URL.revokeObjectURL(src);
        function 그리기(단계, 최대) {
          for (var i = 0; i < 단계.length; i++) {
            var k = Math.min(1, 단계[i][0] / Math.max(im.naturalWidth, im.naturalHeight));
            var c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(im.naturalWidth * k));
            c.height = Math.max(1, Math.round(im.naturalHeight * k));
            var g = c.getContext('2d');
            g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
            g.drawImage(im, 0, 0, c.width, c.height);
            var url = c.toDataURL('image/jpeg', 단계[i][1]);
            if (/^data:image\/jpeg;base64,/.test(url) && url.length <= 최대) return url;
          }
          return '';
        }
        try {
          var 큰 = 그리기([[1200, 0.7], [1200, 0.55], [1000, 0.55], [800, 0.5], [640, 0.45]], 600000);
          if (큰) return ok({ 큰: 큰, 작은: 그리기([[240, 0.6], [240, 0.45], [200, 0.4], [160, 0.35]], 30000) });
        } catch (e) { /* 너무 큰 사진 등 */ }
        no(new Error('big'));
      };
      im.src = src;
    });
  }
  function 미리보기(d, 종류, 사진) {
    적는중 = true;
    var warn = el('p', { class: 'warn', role: 'alert' });
    var 알림 = el('p', { class: 'sub', role: 'status' });
    var send = button('이 사진으로 인증', 'btn big');
    var again = button('📷 다시 찍기', 'btn line', function () { 찍기(d, 종류); });
    var cancel = button('취소', 'btn line', function () { load(); });
    function 잠그기(x) {
      send.disabled = again.disabled = cancel.disabled = x;
      if (x) send.textContent = '올리는 중…';
      알림.textContent = x ? '올리는 중이에요… 창을 닫지 마세요' : '';
    }
    function 됐다() {
      적는중 = false;
      show(card(el('p', { text: '불러오는 중이에요…' })));
      상황().then(function (now) { route(now, 종류 + ' 인증이 됐어요'); }).catch(function () {
        message(종류 + ' 인증이 됐어요', '화면을 불러오지 못했어요. 인터넷을 확인하고 다시 불러와 주세요.', true);
      });
    }
    function 실패(text) { 잠그기(false); send.textContent = '다시 보내기'; warn.textContent = text; }
    // 답을 못 받았어도 저장은 됐을 수 있어, 그만두기 전에 상태를 한 번 더 확인한다
    function 다시보기(text) {
      상황().then(function (now) {
        if (now && now['나'] && now['나'][종류 + '시각']) 됐다();
        else 실패(text);
      }).catch(function () { 실패(text); });
    }
    // 여럿이 한꺼번에 올려 서버가 바쁘거나 끊기면 3초·6초 뒤에 두 번 더 보낸다(몰리지 않게 1초 안에서 흩어서)
    function 보내기(몇번) {
      function 또(text) {
        if (몇번 >= 2) return 다시보기(text);
        setTimeout(function () { 보내기(몇번 + 1); }, (몇번 ? 6000 : 3000) + Math.random() * 1000);
      }
      var body = { a: 'crewphoto', id: id, m: 표.m, t: 표.t, '종류': 종류, '사진': 사진.큰 };
      if (사진.작은) body['작은사진'] = 사진.작은;
      post(body, 90).then(function (r) {
        var 말 = String((r && r['오류']) || '');
        if (r && (r['완료'] || /인증은 이미 끝났어요/.test(말))) 됐다();   // 앞에 보낸 것이 저장돼 있던 경우도 성공
        else if (/저장하지 못했/.test(말)) 또(말);
        else 다시보기(말 || '올리지 못했어요. 다시 눌러 주세요.');
      }).catch(function () {
        또('올라간 것이 확인되지 않았어요. 인터넷을 확인하고 다시 눌러 주세요.');
      });
    }
    send.onclick = function () {
      warn.textContent = '';
      잠그기(true);
      보내기(0);
    };
    show(card(el('h2', { text: 종류 + ' 인증 사진', style: 'margin:0' }),
      el('img', { class: 'shot', src: 사진.큰, alt: '방금 찍은 사진' }),
      warn, 알림, send, again, cancel));
  }

  window.addEventListener('beforeunload', function (e) { if (적는중) { e.preventDefault(); e.returnValue = ''; } });
  // 뒤로 가기로 예전 화면이 그대로 살아나면 서버 답을 다시 받는다
  window.addEventListener('pageshow', function (e) { if (e.persisted) load(); });
  기억읽기();
  load();
})();
