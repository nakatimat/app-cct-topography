/*
 * Leitura do LandXML (Leica Captivate). Sem acesso ao DOM da página.
 * Regra: coordenadas ficam como TEXTO, exatamente como estão no arquivo
 * (nenhum zero à direita ou à esquerda é perdido).
 * Ordem no <CgPoint>: Norte Este Cota.
 */
(function (global) {
  'use strict';

  function byTag(doc, tag) {
    return Array.prototype.slice.call(doc.getElementsByTagName(tag));
  }

  // "MS-0006" -> tipo MS, num 6, key "MS-6". "NW-01@99" -> "NW-1". "EN01A@12" -> "EN-1A".
  // A chave só serve para agrupar; o nome original nunca é alterado.
  function classify(name) {
    var base = name.replace(/@.*$/, '');
    var m = /^([A-Za-z]+)[-_]?0*(\d+)(.*)$/.exec(base);
    if (!m) return { tipo: 'OUTROS', num: 0, key: base };
    var tipo = m[1].toUpperCase();
    return { tipo: tipo, num: parseInt(m[2], 10), key: tipo + '-' + m[2].replace(/^0+(?=\d)/, '') + m[3] };
  }

  function parse(text, fileName) {
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML inválido.');

    var rows = byTag(doc, 'CgPoint').map(function (p) {
      var c = p.textContent.trim().split(/\s+/);
      var name = p.getAttribute('name') || '';
      var k = classify(name);
      return {
        name: name,
        tipo: k.tipo, num: k.num, key: k.key,
        role: p.getAttribute('role') || 'calculado',
        n: c[0] || '', e: c[1] || '', z: c[2] || '',
        time: p.getAttribute('timeStamp') || ''
      };
    });
    if (!rows.length) throw new Error('Nenhum <CgPoint> encontrado.');

    var equip = byTag(doc, 'InstrumentDetails').map(function (d) {
      return (d.getAttribute('model') || '') + ' · S/N ' + (d.getAttribute('serialNumber') || '?');
    });
    var app = byTag(doc, 'Application')[0];
    var header = byTag(doc, 'SurveyHeader')[0];
    var units = byTag(doc, 'Metric')[0];

    return {
      rows: rows,
      meta: [
        ['Arquivo', fileName],
        ['Software', app ? (app.getAttribute('name') || '') + ' ' + (app.getAttribute('version') || '') : '—'],
        ['Projeto', header ? header.getAttribute('name') : '—'],
        ['Equipamento', equip.join(', ') || '—'],
        ['Unidade linear', units ? units.getAttribute('linearUnit') : '—'],
        ['Total de pontos', rows.length],
        ['Medidos', rows.filter(function (r) { return r.role === 'measured'; }).length],
        ['Pontos de controle', rows.filter(function (r) { return r.role === 'control point'; }).length]
      ]
    };
  }

  global.Topo = global.Topo || {};
  global.Topo.parse = parse;
})(window);
