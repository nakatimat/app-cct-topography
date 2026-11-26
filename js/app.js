/* Interface: carregar arquivo, filtrar, agrupar por tipo, copiar e exportar. */
(function () {
  'use strict';

  var COLS = [
    { k: 'name', t: 'Ponto' },
    { k: 'key',  t: 'Ponto normalizado' },
    { k: 'role', t: 'Papel' },
    { k: 'n',    t: 'Norte (N)', num: 1 },
    { k: 'e',    t: 'Este (E)',  num: 1 },
    { k: 'z',    t: 'Cota (Z)',  num: 1 },
    { k: 'time', t: 'Data/hora' }
  ];
  var NUMERIC = { n: 1, e: 1, z: 1, num: 1 };

  var rows = [], sortKey = 'num', sortDir = 1, typeFilter = '', labels = {};
  try { labels = JSON.parse(localStorage.getItem('tipoLabels') || '{}'); } catch (e) {}

  var $ = function (id) { return document.getElementById(id); };
  var label = function (t) { return labels[t] || ''; };
  var uniq = function (a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }).sort(); };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };

  /* ---------- carregar arquivo ---------- */
  var drop = $('drop'), fileIn = $('file');
  drop.addEventListener('click', function () { fileIn.click(); });
  fileIn.addEventListener('change', function () { if (fileIn.files[0]) load(fileIn.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) { if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });

  function load(file) {
    $('msg').textContent = '';
    var r = new FileReader();
    r.onload = function () {
      try {
        var out = Topo.parse(r.result, file.name);
        rows = out.rows;
        $('meta').innerHTML = out.meta.map(function (m) {
          return '<div><span>' + esc(m[0]) + '</span><b>' + esc(m[1]) + '</b></div>';
        }).join('');
        $('role').innerHTML = '<option value="">Todos os papéis</option>' +
          uniq(rows.map(function (x) { return x.role; })).map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('');
        $('result').classList.remove('hidden');
        render();
      } catch (err) { $('msg').textContent = 'Erro: ' + err.message; }
    };
    r.readAsText(file);
  }

  /* ---------- filtro e ordenação ---------- */
  function sortVal(r, k) { return NUMERIC[k] ? parseFloat(r[k]) || 0 : r[k]; }

  function filtered() {
    var q = $('q').value.toLowerCase(), role = $('role').value;
    return rows.filter(function (r) {
      if (typeFilter && r.tipo !== typeFilter) return false;
      if (role && r.role !== role) return false;
      return !q || (r.name + ' ' + r.key + ' ' + r.role + ' ' + r.tipo + ' ' + label(r.tipo)).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) {
      var x = sortVal(a, sortKey), y = sortVal(b, sortKey);
      var c = (x < y ? -1 : x > y ? 1 : 0) * sortDir;
      if (c) return c;
      if (a.num !== b.num) return a.num - b.num;
      if (a.key !== b.key) return a.key < b.key ? -1 : 1;
      return a.time < b.time ? -1 : a.time > b.time ? 1 : 0;
    });
  }

  /* ---------- desenho ---------- */
  function tableHtml(list) {
    var head = '<tr>' + COLS.map(function (c) {
      var on = c.k === sortKey || (sortKey === 'num' && c.k === 'key');
      return '<th data-k="' + c.k + '" class="' + (c.num ? 'num ' : '') + (on ? 'sorted' : '') + '">' +
        c.t + (on ? (sortDir > 0 ? ' ▲' : ' ▼') : '') + '</th>';
    }).join('') + '<th></th></tr>';

    var prev = null;
    var body = list.map(function (r) {
      var cells = COLS.map(function (c) {
        var v = r[c.k];
        if (c.k === 'role') return '<td><span class="tag' + (v === 'control point' ? ' ctrl' : '') + '">' + esc(v) + '</span></td>';
        return '<td' + (c.num ? ' class="num"' : '') + '>' + esc(v) + '</td>';
      }).join('');
      var cls = (prev !== null && prev !== r.key) ? ' class="newkey"' : '';
      prev = r.key;
      return '<tr' + cls + '>' + cells + '<td><button class="copy" title="Copiar N E Z" data-c="' +
        esc(r.n + ' ' + r.e + ' ' + r.z) + '">⧉</button></td></tr>';
    }).join('');
    return '<div class="tablewrap"><table><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function render() {
    var types = uniq(rows.map(function (r) { return r.tipo; }));
    $('chips').innerHTML = '<div class="chip' + (typeFilter ? '' : ' on') + '" data-t=""><b>' + rows.length + '</b><span>Todos</span></div>' +
      types.map(function (t) {
        var rs = rows.filter(function (r) { return r.tipo === t; });
        var n = uniq(rs.map(function (r) { return r.key; })).length;
        return '<div class="chip' + (typeFilter === t ? ' on' : '') + '" data-t="' + esc(t) + '"><b>' + esc(t) + '</b><span>' +
          esc(label(t) || 'sem nome') + '<br>' + n + ' pontos · ' + rs.length + ' leituras</span></div>';
      }).join('');

    var list = filtered();
    if ($('view').value === 'flat') {
      $('groups').innerHTML = tableHtml(list);
    } else {
      $('groups').innerHTML = types.map(function (t) {
        var g = list.filter(function (r) { return r.tipo === t; });
        if (!g.length) return '';
        var n = uniq(g.map(function (r) { return r.key; })).length;
        return '<details class="grp" open><summary>' + esc(t) + (label(t) ? ' — ' + esc(label(t)) : '') +
          ' <small>' + n + ' pontos · ' + g.length + ' leituras</small>' +
          '<button class="rename" data-t="' + esc(t) + '">Nomear tipo</button></summary>' + tableHtml(g) + '</details>';
      }).join('');
    }
    $('count').textContent = list.length + ' de ' + rows.length + ' leituras';
  }

  /* ---------- eventos ---------- */
  $('groups').addEventListener('click', function (e) {
    var rn = e.target.closest('.rename');
    if (rn) {
      e.preventDefault();
      var t = rn.dataset.t, v = prompt('Nome do tipo ' + t + ':', label(t));
      if (v !== null) {
        labels[t] = v.trim();
        try { localStorage.setItem('tipoLabels', JSON.stringify(labels)); } catch (_) {}
        render();
      }
      return;
    }
    var th = e.target.closest('th');
    if (th && th.dataset.k) {
      var k = th.dataset.k === 'key' ? 'num' : th.dataset.k;
      if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = 1; }
      render();
      return;
    }
    var b = e.target.closest('.copy');
    if (b) navigator.clipboard.writeText(b.dataset.c).then(function () {
      b.textContent = '✓';
      setTimeout(function () { b.textContent = '⧉'; }, 900);
    });
  });

  $('chips').addEventListener('click', function (e) {
    var c = e.target.closest('.chip');
    if (!c) return;
    typeFilter = typeFilter === c.dataset.t ? '' : c.dataset.t;
    render();
  });

  ['q', 'role', 'view'].forEach(function (id) { $(id).addEventListener('input', render); });

  $('csv').addEventListener('click', function () {
    var head = ['Tipo'].concat(COLS.map(function (c) { return c.t; }));
    var lines = [head.join(';')].concat(filtered().map(function (r) {
      return ['"' + r.tipo + '"'].concat(COLS.map(function (c) {
        // texto original, sem reformatar: zeros e casas decimais preservados
        return c.num ? r[c.k] : '"' + String(r[c.k]).replace(/"/g, '""') + '"';
      })).join(';');
    }));
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pontos.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  });
})();
