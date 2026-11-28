/**
 * 世界观 · 浏览器半边（2026-11-24 写）
 *
 * 设置里的「世界观」一页：列出 sex / 正常 两份，点节名看正文。
 * 数据面在 index.js 的 /worldview/list、/worldview/read。
 * 模块 id 必须等于包名 @local/worldview。
 */
;(function () {
  var ENDPOINT = '/worldview'
  var LINE = '1px solid rgba(127,127,127,0.18)'
  var MUTED = { fontSize: 12, opacity: 0.7 }
  var CHIP = {
    padding: '4px 10px',
    fontSize: 12.5,
    borderRadius: 999,
    cursor: 'pointer',
    border: LINE,
    background: 'transparent',
    color: 'inherit',
  }

  function settle(response) {
    return response.json().then(
      function (body) { return { response: response, body: body } },
      function () { return { response: response, body: null } },
    ).then(function (parsed) {
      if (!parsed.response.ok) {
        var error = new Error((parsed.body && parsed.body.error) || ('HTTP ' + parsed.response.status))
        error.status = parsed.response.status
        throw error
      }
      return parsed.body
    })
  }

  function getList() {
    return fetch(ENDPOINT + '/list', { cache: 'no-store' }).then(settle)
  }

  function readOne(file, section) {
    var q = '?file=' + encodeURIComponent(file || 'sex')
    if (section) q += '&section=' + encodeURIComponent(section)
    return fetch(ENDPOINT + '/read' + q, { cache: 'no-store' }).then(settle)
  }

  window.__ModuleLoader__.load({
    id: '@local/worldview',
    factory: function (require) {
      var react = require('react')
      var h = react.createElement
      var useState = react.useState
      var useEffect = react.useEffect

      function Panel() {
        var listState = useState(null)
        var list = listState[0]
        var setList = listState[1]
        var errorState = useState('')
        var error = errorState[0]
        var setError = errorState[1]
        var viewState = useState(null)
        var view = viewState[0]
        var setView = viewState[1]
        var busyState = useState(false)
        var busy = busyState[0]
        var setBusy = busyState[1]

        useEffect(function () {
          var alive = true
          getList().then(function (next) {
            if (alive) setList(next)
          }, function (err) {
            if (alive) setError(String((err && err.message) || err))
          })
          return function () { alive = false }
        }, [])

        function open(file, section) {
          setBusy(true)
          setError('')
          readOne(file, section).then(function (r) {
            setView(r)
          }, function (err) {
            setError(String((err && err.message) || err))
          }).then(function () { setBusy(false) })
        }

        if (!list) {
          return h('div', { style: { padding: '4px 0', display: 'grid', gap: 8 } },
            h('strong', { style: { fontSize: 15 } }, '世界观'),
            h('span', { style: MUTED }, error ? ('读不到：' + error) : '读取中…'))
        }

        var rows = (list.items || []).map(function (item) {
          return h('div', {
            key: item.file,
            style: { display: 'grid', gap: 8, padding: '10px 12px', border: LINE, borderRadius: 10 },
          },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' } },
            h('strong', null, item.file),
            h('span', { style: MUTED }, (item.category === 'sex' ? 'sex' : '正常') + ' · ' + item.lines + ' 行'),
            h('button', {
              type: 'button',
              style: CHIP,
              disabled: busy,
              onClick: function () { open(item.file, '') },
            }, '看整份')),
          h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
            (item.sections || []).map(function (s) {
              return h('button', {
                key: s,
                type: 'button',
                style: CHIP,
                disabled: busy,
                onClick: function () { open(item.file, s) },
              }, s)
            })))
        })

        var preview = null
        if (view) {
          preview = h('div', {
            style: { display: 'grid', gap: 6, padding: '10px 12px', border: LINE, borderRadius: 10 },
          },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' } },
            h('strong', null, view.file + (view.section ? ' · ' + view.section : '')),
            h('span', { style: MUTED }, view.text.length + ' 字' + (view.truncated ? '（截断）' : '')),
            h('button', {
              type: 'button',
              style: CHIP,
              onClick: function () { setView(null) },
            }, '收起')),
          h('pre', {
            style: {
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
              fontSize: 12.5,
              lineHeight: 1.55,
              margin: 0,
              maxHeight: 320,
              overflow: 'auto',
            },
          }, view.text))
        }

        return h('div', { style: { display: 'grid', gap: 12, padding: '4px 0' } },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' } },
            h('strong', { style: { fontSize: 15 } }, '世界观'),
            h('span', { style: MUTED }, '按 normal / sex 分；点节名看正文')),
          rows,
          preview,
          h('div', { style: { display: 'flex', gap: 12, alignItems: 'center', minHeight: 18 } },
            h('span', { style: MUTED }, '只读，不改文件。'),
            error
              ? h('span', { style: { fontSize: 12, color: '#c0392b' } }, error)
              : h('span', { style: { marginLeft: 'auto', fontSize: 12, opacity: 0.75 } }, busy ? '读取中…' : '')))
      }

      var exports = { inject: ['slots'] }
      Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
      exports.apply = function (ctx) {
        ctx.slots.inject('settings.section', function () {
          return ctx.slots.register(
            { name: 'settings.section', id: 'worldview', order: 34, label: '世界观' },
            function () { return h(Panel) },
          )
        })
      }
      return exports
    },
  })
})()
