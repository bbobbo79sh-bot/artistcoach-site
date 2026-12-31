// /form/ 화면 동작. 받은 제목·안내·칸 이름은 전부 textContent 로만 넣는다(HTML 로 해석하지 않는다).
(function () {
  'use strict';
  var app = document.getElementById('app');
  var API = app.getAttribute('data-api');
  var id = new URLSearchParams(location.search).get('id') || '';
  var dirty = false;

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
  function message(title, text, retry) {
    var b = null;
    if (retry) { b = el('button', { type: 'button', text: '다시 불러오기' }); b.onclick = load; }
    show(card(el('h1', { text: title }), text ? el('p', { class: 'intro', text: text }) : null, b));
  }
  function call(url, options) {
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 40000);
    var o = { credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: stop.signal };
    Object.keys(options || {}).forEach(function (k) { o[k] = options[k]; });
    return fetch(url, o).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).finally(function () { clearTimeout(timer); });
  }

  function load() {
    if (!/^[A-Za-z0-9]{6,24}$/.test(id)) {
      message('양식을 찾을 수 없어요', '받은 링크를 처음부터 끝까지 그대로 열어 주세요.');
      return;
    }
    show(card(el('p', { text: '양식을 불러오는 중이에요…' })));
    call(API + '?a=form&id=' + encodeURIComponent(id) + '&_=' + Date.now()).then(function (d) {
      if (d && d['상태'] === '받는 중') form(d);
      else if (d && d['상태'] === '마감') {   // 마감 멘트를 정해 두었으면 그 글을 보여 준다
        if (d['멘트']) message(d['제목'] || '접수가 끝났어요', String(d['멘트']));
        else message('접수가 끝났어요', d['제목'] || '');
      }
      else if (d && d['살아있음']) message('준비 중이에요', '양식 받기를 준비하고 있어요. 조금 뒤에 다시 열어 주세요.', true);
      else if (d && /찾을 수 없/.test(d['오류'] || '')) message('양식을 찾을 수 없어요', '받은 링크를 다시 확인해 주세요.', true);
      else message('양식을 열 수 없어요', (d && d['오류']) || '잠시 뒤 다시 시도해 주세요.', true);
    }).catch(function () {
      message('연결이 되지 않았어요', '인터넷 연결을 확인하고 다시 불러와 주세요.', true);
    });
  }

  // 서명 칸: 안쪽 크기를 고정해 두면 화면 크기가 바뀌어도 그린 것이 남는다
  function pad() {
    var c = el('canvas', { width: '900', height: '300', 'aria-label': '서명하는 칸' });
    var g = c.getContext('2d');
    var drawing = null, ink = 0;
    function at(e) {
      var r = c.getBoundingClientRect();
      return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height];
    }
    function line(a, b) {
      g.strokeStyle = '#0B1B3B'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    c.addEventListener('pointerdown', function (e) {
      if (drawing) return;
      e.preventDefault();
      try { c.setPointerCapture(e.pointerId); } catch (x) { /* 없으면 그냥 그린다 */ }
      drawing = { pid: e.pointerId, p: at(e) };
      line(drawing.p, [drawing.p[0] + 0.1, drawing.p[1]]);
      ink += 1; dirty = true;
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
      node: el('div', {}, [c, el('div', { class: 'row' }, [el('span', { text: '손가락이나 마우스로 서명해 주세요' }), clear])]),
      signed: function () { return ink > 30; },
      png: function () {   // 45,000자를 넘지 않게 점점 줄여 본다
        var sizes = [1, 0.66, 0.5, 0.36];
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

  function form(d) {
    var fields = [], sign = null;
    var box = el('div', { class: 'card' });
    (Array.isArray(d['칸']) ? d['칸'] : []).forEach(function (c, n) {
      if (!c || !c.type) return;
      var wrap = el('div', { class: 'field' });
      if (c.type === 'note') { wrap.appendChild(el('p', { class: 'note', text: c.label || '' })); box.appendChild(wrap); return; }
      var name = 'f' + n, input;
      var must = c.required ? el('span', { class: 'must', text: '필수' }) : null;
      if (c.type === 'check') {
        input = el('input', { type: 'checkbox', id: name });
        var words = el('span', { text: c.label || '' });
        if (must) words.appendChild(must);
        wrap.appendChild(el('label', { class: 'check', for: name }, [input, words]));
      } else {
        var label = el(c.type === 'sign' ? 'div' : 'label', { class: 'label', text: c.label || (c.type === 'sign' ? '서명' : '') });
        if (c.type !== 'sign') label.setAttribute('for', name);
        if (must) label.appendChild(must);
        wrap.appendChild(label);
        if (c.type === 'sign') {
          if (sign) return;                       // 서명 칸은 폼에 하나만
          sign = pad(); wrap.appendChild(sign.node);
        } else if (c.type === 'textarea') {
          input = el('textarea', { id: name, maxlength: '4000' });
        } else if (c.type === 'select') {
          input = el('select', { id: name }, [el('option', { value: '', text: '골라 주세요' })].concat((c.opts || []).map(function (o) { return el('option', { value: o, text: o }); })));
        } else if (c.type === 'tel') {
          input = el('input', { type: 'tel', id: name, maxlength: '40', autocomplete: 'tel', inputmode: 'tel' });
        } else if (c.type === 'date') {
          input = el('input', { type: 'date', id: name });
        } else {
          input = el('input', { type: 'text', id: name, maxlength: '4000' });
        }
        if (input) wrap.appendChild(input);
      }
      var f = { c: c, input: input, wrap: wrap };
      fields.push(f);
      wrap.addEventListener('input', function () { dirty = true; wrap.classList.remove('bad'); warn.textContent = ''; });
      wrap.addEventListener('pointerdown', function () { if (c.type === 'sign') { wrap.classList.remove('bad'); warn.textContent = ''; } });
      box.appendChild(wrap);
    });

    // 사람 눈에 안 보이는 칸: 채워져 오면 기계로 본다
    var hp = el('input', { type: 'text', name: 'hp', tabindex: '-1', autocomplete: 'off' });
    var trap = el('div', { class: 'trap', 'aria-hidden': 'true' }, [hp]);
    var warn = el('p', { class: 'warn', role: 'alert' });
    var button = el('button', { type: 'button', class: 'main', text: '제출' });

    function fail(f, text) {
      warn.textContent = text;
      f.wrap.classList.add('bad');
      f.wrap.scrollIntoView({ block: 'center' });
    }
    button.onclick = function () {
      var values = {}, png = '';
      warn.textContent = '';
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i], c = f.c, k = String(c.k || '');
        f.wrap.classList.remove('bad');
        if (c.type === 'sign') {
          if (sign.signed()) {
            png = sign.png();
            if (!png) return fail(f, '서명을 지우고 조금 더 간단하게 해 주세요.');
          } else if (c.required) return fail(f, '서명을 해 주세요.');
          continue;
        }
        var v = c.type === 'check' ? f.input.checked : f.input.value.trim();
        if (c.required && !v) return fail(f, c.type === 'check' ? '동의 칸에 표시해 주세요.' : "'" + String(c.label || '').split('\n')[0] + "' 칸을 채워 주세요.");
        values[k] = v;
      }
      if (JSON.stringify(values).length > 20000) { warn.textContent = '적은 내용이 너무 길어요. 줄여 주세요.'; return; }
      var body = { a: 'form', id: id, '값': values, '기기': navigator.userAgent.slice(0, 300), hp: hp.value };
      if (png) body['서명'] = png;
      button.disabled = true; button.textContent = '보내는 중…';
      var back = function (text) { button.disabled = false; button.textContent = '제출'; warn.textContent = text; };
      call(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) {
        if (r && r['완료']) return done(d, r['받은시각']);
        back((r && r['오류']) || '보내지 못했어요. 잠시 뒤 다시 눌러 주세요.');
      }).catch(function () {
        back('보낸 것이 확인되지 않았어요. 인터넷을 확인해 주세요. 다시 누르면 두 번 접수될 수 있어요.');
      });
    };

    document.title = (d['제목'] || '작성 양식') + ' · 아티스트 코치';
    var intro = card(el('h1', { text: d['제목'] || '작성 양식' }), d['안내'] ? el('p', { class: 'intro', text: d['안내'] }) : null);
    show(intro, box, trap, warn, button);
  }

  function done(d, time) {
    dirty = false;
    show(card(el('h1', { text: '잘 받았어요' }),
      el('p', { class: 'intro', text: d['끝'] || '써 주셔서 고마워요.' }),
      el('p', { class: 'small', text: (d['제목'] || '') + (time ? ' · ' + String(time).slice(0, 16) + ' 접수' : '') })));
  }

  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  load();
})();
