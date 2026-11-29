/**
 * Tips bag — Client half.
 *
 * One sidebar icon addresses the "dsh-tips-bag" main panel. The panel lists
 * prompt names only; opening a name shows its text for editing. Data is read
 * and written through the Host route /dsh-tips-bag/api/prompts.
 */
window.__ModuleLoader__.load({
  id: 'dsh-tips-bag',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useCallback } = React

    const NS = 'dsh-tips-bag'
    const API = '/dsh-tips-bag/api'

    const DICTS = {
      zh: {
        panelLabel: '提示词袋',
        title: '提示词袋',
        subtitle: '点名字打开，右上角可新建、搜索、导入导出',
        count: '{n} 条',
        new: '新建',
        search: '搜索',
        searchPlaceholder: '搜索名字或正文',
        import: '导入',
        export: '导出',
        refresh: '刷新',
        close: '关闭',
        copy: '复制',
        copied: '已复制到剪贴板',
        copyFailed: '复制失败，请打开后手动选择文本',
        back: '返回列表',
        editTitle: '编辑提示词',
        newTitle: '新建提示词',
        save: '保存',
        saving: '保存中…',
        saved: '已保存',
        namePlaceholder: '给这条提示词起个名字',
        bodyPlaceholder: '把提示词写在这里，保存后只显示名字',
        nameRequired: '名字不能为空',
        emptyTitle: '还没有提示词',
        emptyHint: '点右上角的 + 新建第一条',
        noMatch: '没有匹配的提示词',
        delete: '删除',
        confirmDelete: '再点一次删除',
        deleted: '已删除',
        loadFailed: '读取失败',
        retry: '重试',
        saveFailed: '保存失败：{msg}',
        importFailed: '导入失败：文件里没有可用的提示词',
        importNone: '没有可导入的新内容（跳过 {skipped} 条）',
        importDone: '导入完成：新增 {added} 条，更新 {updated} 条，跳过 {skipped} 条',
        exportDone: '已导出 {n} 条',
        dataPath: '数据文件',
        unsaved: '未保存',
        updatedAt: '更新于 {time}',
        emptyBody: '（还没有正文）',
        loading: '读取中…',
        shortcut: 'Ctrl+S 保存',
        draftRestored: '已恢复上次未保存的草稿',
        setupTitle: '先选一个存放位置',
        setupHint: '提示词会以明文 JSON 保存在你选择的文件夹里，方便自己备份，也能让其他 AI 读取。',
        setupPathLabel: '文件夹绝对路径',
        setupUse: '使用这个文件夹',
        setupDefault: '使用默认位置',
        setupDefaultHint: '默认位置：{path}（不存在会自动创建）',
      },
      en: {
        panelLabel: 'Tips bag',
        title: 'Tips bag',
        subtitle: 'Click a name to open it; the top-right icons create, search, import, and export',
        count: '{n} saved',
        new: 'New',
        search: 'Search',
        searchPlaceholder: 'Search names or text',
        import: 'Import',
        export: 'Export',
        refresh: 'Refresh',
        close: 'Close',
        copy: 'Copy',
        copied: 'Copied to clipboard',
        copyFailed: 'Copy failed; open the prompt and select the text',
        back: 'Back to list',
        editTitle: 'Edit prompt',
        newTitle: 'New prompt',
        save: 'Save',
        saving: 'Saving…',
        saved: 'Saved',
        namePlaceholder: 'Name this prompt',
        bodyPlaceholder: 'Write the prompt here; the list shows only its name',
        nameRequired: 'The name cannot be empty',
        emptyTitle: 'No prompts yet',
        emptyHint: 'Use + in the top-right corner to create the first one',
        noMatch: 'No matching prompts',
        delete: 'Delete',
        confirmDelete: 'Click again to delete',
        deleted: 'Deleted',
        loadFailed: 'Could not load',
        retry: 'Retry',
        saveFailed: 'Save failed: {msg}',
        importFailed: 'Import failed: no usable prompts in the file',
        importNone: 'Nothing new to import ({skipped} skipped)',
        importDone: 'Imported: {added} added, {updated} updated, {skipped} skipped',
        exportDone: 'Exported {n} prompts',
        dataPath: 'Data file',
        unsaved: 'Unsaved',
        updatedAt: 'Updated {time}',
        emptyBody: '(no text yet)',
        loading: 'Loading…',
        shortcut: 'Ctrl+S to save',
        draftRestored: 'Restored an unsaved draft',
        setupTitle: 'Choose a place to store your prompts',
        setupHint:
          'Prompts are saved as plain JSON in the folder you choose, so you can back them up and other AI tools can read them.',
        setupPathLabel: 'Absolute folder path',
        setupUse: 'Use this folder',
        setupDefault: 'Use the default location',
        setupDefaultHint: 'Default: {path} (created automatically)',
      },
    }

    const CSS = `
.tb-root { height: 100%; min-height: 0; display: flex; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.tb-page { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; position: relative; }
.tb-inner { width: 100%; max-width: 860px; margin: 0 auto; padding: 22px 28px 16px; display: flex; flex-direction: column; min-height: 0; flex: 1; box-sizing: border-box; }
.tb-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.tb-title { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 600; letter-spacing: .2px; }
.tb-sub { margin: 5px 0 0; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.tb-tools { display: flex; gap: 2px; flex: 0 0 auto; }
.tb-iconbtn { width: 32px; height: 32px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
.tb-iconbtn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.tb-iconbtn.is-active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
.tb-iconbtn:disabled { opacity: .4; cursor: default; }
.tb-iconbtn:focus-visible, .tb-rowmain:focus-visible, .tb-nameinput:focus-visible, .tb-area:focus-visible, .tb-primary:focus-visible, .tb-ghost:focus-visible, .tb-searchinput:focus-visible, .tb-searchclear:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.tb-search { margin-top: 14px; display: flex; align-items: center; gap: 8px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 0 10px; }
.tb-search > svg { color: var(--dsw-alias-label-secondary); flex: 0 0 auto; }
.tb-searchinput { flex: 1; min-width: 0; height: 36px; border: 0; outline: 0; background: transparent; color: inherit; font: inherit; font-size: 13.5px; }
.tb-searchinput::placeholder { color: var(--dsw-alias-label-secondary); }
.tb-searchclear { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; padding: 4px; display: inline-flex; border-radius: 6px; }
.tb-searchclear:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.tb-body { flex: 1; min-height: 0; display: flex; flex-direction: column; margin-top: 12px; }
.tb-list { flex: 1; min-height: 0; overflow: auto; border-top: 1px solid var(--dsw-alias-border-l1); }
.tb-row { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); padding: 2px 0; }
.tb-row:hover { background: var(--dsw-alias-bg-layer-1); }
.tb-rowmain { flex: 1; min-width: 0; text-align: left; background: transparent; border: 0; color: inherit; font: inherit; padding: 11px 8px; cursor: pointer; border-radius: 8px; }
.tb-name { font-size: 14px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tb-snippet { margin-top: 3px; font-size: 12.5px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tb-meta { margin-top: 5px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); opacity: .85; }
.tb-rowactions { display: flex; padding-right: 6px; flex: 0 0 auto; }
.tb-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; color: var(--dsw-alias-label-secondary); text-align: center; padding: 36px 16px; }
.tb-emptymark { width: 52px; height: 52px; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1); display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-brand-primary); margin-bottom: 4px; }
.tb-empty-title { font-size: 15px; color: var(--dsw-alias-label-primary); margin-top: 2px; }
.tb-empty-hint { font-size: 12.5px; }
.tb-loading { flex: 1; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); font-size: 13px; }
.tb-error { margin-top: 14px; padding: 9px 12px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 10px; color: var(--dsw-alias-state-error-primary); font-size: 12.5px; display: flex; align-items: center; gap: 10px; }
.tb-error span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.tb-footer { padding-top: 10px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tb-editor { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.tb-edhead { display: flex; align-items: center; gap: 8px; min-height: 32px; }
.tb-edtitle { font-size: 13px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tb-chip { flex: 0 0 auto; font-size: 11px; color: var(--dsw-alias-state-warn-primary); border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 999px; padding: 1px 8px; }
.tb-edhead .tb-tools { margin-left: auto; }
.tb-nameinput { margin-top: 14px; width: 100%; box-sizing: border-box; background: transparent; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l2); color: inherit; font: inherit; font-size: 19px; font-weight: 600; padding: 6px 2px 10px; outline: none; }
.tb-nameinput::placeholder { color: var(--dsw-alias-label-secondary); font-weight: 400; }
.tb-area { margin-top: 14px; flex: 1; min-height: 200px; width: 100%; box-sizing: border-box; resize: none; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; color: inherit; font: inherit; font-size: 14px; line-height: 1.65; padding: 14px 16px; outline: none; }
.tb-area::placeholder { color: var(--dsw-alias-label-secondary); }
.tb-actions { margin-top: 12px; display: flex; align-items: center; gap: 8px; }
.tb-primary { height: 34px; padding: 0 18px; border-radius: 9px; border: 1px solid var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); color: #fff; font: inherit; font-size: 13.5px; font-weight: 550; cursor: pointer; }
.tb-primary:disabled { opacity: .55; cursor: default; }
.tb-ghost { height: 34px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; cursor: pointer; }
.tb-ghost:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.tb-ghost:disabled { opacity: .5; cursor: default; }
.tb-danger { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.tb-danger:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-state-error-primary); }
.tb-shortcut { margin-left: auto; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.tb-toast { position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); max-width: min(560px, calc(100% - 48px)); background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); border-radius: 10px; padding: 9px 14px; font-size: 13px; color: var(--dsw-alias-label-primary); display: flex; align-items: center; gap: 8px; z-index: 10; }
.tb-toast.is-error { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.tb-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); flex: 0 0 auto; }
.tb-toast.is-error .tb-dot { background: var(--dsw-alias-state-error-primary); }
`

    // ---- icons -------------------------------------------------------------

    function Svg({ size = 18, strokeWidth = 1.8, children }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        children,
      )
    }

    const PlusIcon = () => h(Svg, null, h('path', { d: 'M12 5v14M5 12h14' }))
    const SearchIcon = () => h(Svg, null, h('circle', { cx: 11, cy: 11, r: 6.5 }), h('path', { d: 'M16 16l4.5 4.5' }))
    const UploadIcon = () =>
      h(Svg, null, h('path', { d: 'M12 15V4M7.5 8.5L12 4l4.5 4.5' }), h('path', { d: 'M5 20h14' }))
    const DownloadIcon = () =>
      h(Svg, null, h('path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }), h('path', { d: 'M5 20h14' }))
    const RefreshIcon = () =>
      h(
        Svg,
        null,
        h('path', { d: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3' }),
        h('path', { d: 'M19.5 4.5V9H15' }),
      )
    const CopyIcon = () =>
      h(
        Svg,
        null,
        h('rect', { x: 9, y: 9, width: 10.5, height: 10.5, rx: 2 }),
        h('path', { d: 'M5.5 15V6.5a2 2 0 0 1 2-2H15' }),
      )
    const BackIcon = () => h(Svg, null, h('path', { d: 'M15 18l-6-6 6-6' }))
    const CloseIcon = () => h(Svg, { size: 15 }, h('path', { d: 'M6 6l12 12M18 6L6 18' }))
    const NoteIcon = ({ size = 26 }) =>
      h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, focusable: false },
        h('rect', { x: 4.5, y: 3.5, width: 15, height: 17, rx: 2.6, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M8.5 9h7M8.5 12.5h5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      )

    function SidebarIcon(props) {
      const size = props && Number.isFinite(props.size) ? props.size : 22
      const active = Boolean(props && props.active)
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 36 36',
          fill: 'none',
          'aria-hidden': true,
          focusable: false,
          style: { display: 'block' },
        },
        h('rect', {
          x: 7.5,
          y: 6.5,
          width: 21,
          height: 24,
          rx: 3.4,
          stroke: 'currentColor',
          strokeWidth: 2,
          opacity: active ? 1 : 0.85,
        }),
        h('path', {
          d: 'M13 13.5h10M13 18h7',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          opacity: 0.9,
        }),
        h('path', {
          d: 'M20.5 6.5h6V16l-3-2.2L20.5 16z',
          fill: 'var(--dsw-alias-brand-primary)',
        }),
      )
    }

    function IconButton({ label, onClick, disabled, active, children }) {
      return h(
        'button',
        {
          type: 'button',
          className: 'tb-iconbtn' + (active ? ' is-active' : ''),
          title: label,
          'aria-label': label,
          onClick,
          disabled,
        },
        children,
      )
    }

    // ---- helpers -----------------------------------------------------------

    function fmt(template, vars) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) =>
        vars && Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
      )
    }

    function fmtTime(iso) {
      if (!iso) return '—'
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return '—'
      return date.toLocaleString(undefined, {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    }

    function newId() {
      return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
    }

    function snippetOf(text) {
      return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120)
    }

    function useTranslate(ctx) {
      React.useSyncExternalStore(
        (callback) => ctx.locale.subscribe(callback),
        () => ctx.locale.getSnapshot().revision,
      )
      return React.useMemo(() => ctx.locale.bind(NS), [])
    }

    function readDraft(key) {
      try {
        const raw = sessionStorage.getItem(key)
        return raw ? JSON.parse(raw) : null
      } catch {
        return null
      }
    }

    function writeDraft(key, value) {
      try {
        if (value) sessionStorage.setItem(key, JSON.stringify(value))
        else sessionStorage.removeItem(key)
      } catch {
        // Session storage can be unavailable; drafts are only a convenience.
      }
    }

    function draftKeyOf(isNew, id) {
      return 'tips-bag:draft:' + (isNew ? 'new' : id)
    }

    function mergeImport(current, incoming) {
      const list = current.slice()
      const byId = new Map(list.map((prompt) => [prompt.id, prompt]))
      const byName = new Map(list.map((prompt) => [prompt.name, prompt]))
      let added = 0
      let updated = 0
      let skipped = 0

      for (const raw of incoming) {
        if (!raw || typeof raw !== 'object') {
          skipped++
          continue
        }
        const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 200) : ''
        if (!name) {
          skipped++
          continue
        }
        const body = typeof raw.body === 'string' ? raw.body : ''
        const rawId = typeof raw.id === 'string' && /^[\w-]{1,100}$/.test(raw.id) ? raw.id : ''
        const existing = (rawId && byId.get(rawId)) || byName.get(name)

        if (existing) {
          const incomingTime = Date.parse(raw.updatedAt)
          const existingTime = Date.parse(existing.updatedAt)
          if (Number.isFinite(incomingTime) && (!Number.isFinite(existingTime) || incomingTime > existingTime)) {
            const next = { ...existing, name, body, updatedAt: new Date(incomingTime).toISOString() }
            const index = list.findIndex((prompt) => prompt.id === existing.id)
            list[index] = next
            byId.set(next.id, next)
            byName.set(next.name, next)
            updated++
          } else {
            skipped++
          }
          continue
        }

        let id = rawId
        while (id && byId.has(id)) id = newId()
        if (!id) id = newId()
        const createdTime = Date.parse(raw.createdAt)
        const updatedTime = Date.parse(raw.updatedAt)
        const createdAt = Number.isFinite(createdTime) ? new Date(createdTime).toISOString() : new Date().toISOString()
        const prompt = {
          id,
          name,
          body,
          createdAt,
          updatedAt: Number.isFinite(updatedTime) ? new Date(updatedTime).toISOString() : createdAt,
        }
        list.push(prompt)
        byId.set(id, prompt)
        byName.set(name, prompt)
        added++
      }

      return { list, added, updated, skipped }
    }

    // ---- editor ------------------------------------------------------------

    function Editor(props) {
      const { prompt, isNew, saving, t, notify, onBack, onSave, onDelete, onCopy } = props
      const key = draftKeyOf(isNew, prompt.id)
      const [restored] = useState(() => {
        const draft = readDraft(key)
        if (!draft || typeof draft.name !== 'string' || typeof draft.body !== 'string') return null
        if ((draft.base || '') !== (prompt.updatedAt || '')) return null
        return draft
      })
      const [name, setName] = useState(restored ? restored.name : prompt.name)
      const [body, setBody] = useState(restored ? restored.body : prompt.body)
      const [armed, setArmed] = useState(false)
      const nameRef = useRef(null)
      const timerRef = useRef(null)
      const submitRef = useRef(null)

      const dirty = name !== prompt.name || body !== prompt.body

      useEffect(() => {
        if (restored) notify(t('draftRestored'))
        if (isNew) nameRef.current?.focus()
      }, [])

      useEffect(() => {
        writeDraft(key, dirty ? { name, body, base: prompt.updatedAt || '' } : null)
      }, [name, body, dirty, key, prompt.updatedAt])

      useEffect(() => {
        return () => {
          if (timerRef.current) clearTimeout(timerRef.current)
        }
      }, [])

      const submit = useCallback(() => {
        const trimmed = name.trim()
        if (!trimmed) {
          notify(t('nameRequired'), 'error')
          nameRef.current?.focus()
          return
        }
        onSave({ ...prompt, name: trimmed, body, updatedAt: new Date().toISOString() })
      }, [name, body, prompt, onSave, notify, t])

      submitRef.current = submit

      useEffect(() => {
        const onKeyDown = (event) => {
          if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 's') {
            event.preventDefault()
            submitRef.current()
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [])

      const armDelete = () => {
        if (armed) {
          if (timerRef.current) clearTimeout(timerRef.current)
          onDelete(prompt.id)
          return
        }
        setArmed(true)
        timerRef.current = setTimeout(() => setArmed(false), 3000)
      }

      return h(
        'div',
        { className: 'tb-inner tb-editor' },
        h(
          'header',
          { className: 'tb-edhead' },
          IconButton({ label: t('back'), onClick: onBack, children: h(BackIcon) }),
          h('span', { className: 'tb-edtitle' }, isNew ? t('newTitle') : t('editTitle')),
          dirty ? h('span', { className: 'tb-chip' }, t('unsaved')) : null,
          h(
            'div',
            { className: 'tb-tools' },
            IconButton({ label: t('copy'), onClick: () => onCopy(body), children: h(CopyIcon) }),
          ),
        ),
        h('input', {
          ref: nameRef,
          className: 'tb-nameinput',
          value: name,
          placeholder: t('namePlaceholder'),
          spellCheck: false,
          onChange: (event) => setName(event.target.value),
        }),
        h('textarea', {
          className: 'tb-area',
          value: body,
          placeholder: t('bodyPlaceholder'),
          spellCheck: false,
          onChange: (event) => setBody(event.target.value),
        }),
        h(
          'div',
          { className: 'tb-actions' },
          isNew
            ? null
            : h(
                'button',
                {
                  type: 'button',
                  className: 'tb-ghost tb-danger',
                  onClick: armDelete,
                  disabled: saving,
                },
                armed ? t('confirmDelete') : t('delete'),
              ),
          h(
            'button',
            { type: 'button', className: 'tb-primary', onClick: submit, disabled: saving },
            saving ? t('saving') : t('save'),
          ),
          h('span', { className: 'tb-shortcut' }, t('shortcut')),
        ),
      )
    }

    // ---- page --------------------------------------------------------------

    function makePage(ctx) {
      return function TipsBagPage() {
        const t = useTranslate(ctx)
        const [state, setState] = useState({ loading: true, error: '', dataFile: '', prompts: [] })
        const [config, setConfig] = useState(null)
        const [setupPath, setSetupPath] = useState('')
        const [setupBusy, setSetupBusy] = useState(false)
        const [setupError, setSetupError] = useState('')
        const [editing, setEditing] = useState(null)
        const [saving, setSaving] = useState(false)
        const [searchOpen, setSearchOpen] = useState(false)
        const [query, setQuery] = useState('')
        const [toast, setToast] = useState(null)
        const fileRef = useRef(null)
        const searchRef = useRef(null)
        const toastTimer = useRef(null)
        const aliveRef = useRef(true)

        useEffect(() => {
          return () => {
            aliveRef.current = false
            if (toastTimer.current) clearTimeout(toastTimer.current)
          }
        }, [])

        const notify = useCallback((text, kind) => {
          if (toastTimer.current) clearTimeout(toastTimer.current)
          setToast({ text, kind: kind || 'ok' })
          toastTimer.current = setTimeout(() => setToast(null), 2800)
        }, [])

        const load = useCallback(async () => {
          setState((previous) => ({ ...previous, loading: true, error: '' }))
          try {
            const response = await fetch(API + '/prompts', {
              cache: 'no-store',
              credentials: 'same-origin',
            })
            const payload = await response.json().catch(() => null)
            if (!response.ok || !payload || !payload.ok) {
              throw new Error((payload && payload.error) || 'HTTP ' + response.status)
            }
            if (!aliveRef.current) return
            setState({
              loading: false,
              error: '',
              dataFile: payload.dataFile || '',
              prompts: (payload.data && payload.data.prompts) || [],
            })
          } catch (error) {
            if (!aliveRef.current) return
            setState((previous) => ({
              ...previous,
              loading: false,
              error: error && error.message ? error.message : String(error),
            }))
          }
        }, [])

        useEffect(() => {
          let cancelled = false
          const boot = async () => {
            try {
              const response = await fetch(API + '/config', {
                cache: 'no-store',
                credentials: 'same-origin',
              })
              const payload = await response.json().catch(() => null)
              if (!response.ok || !payload || !payload.ok) {
                throw new Error((payload && payload.error) || 'HTTP ' + response.status)
              }
              if (cancelled) return
              setConfig(payload)
              setSetupPath(payload.defaultDir || '')
              if (payload.configured) await load()
              else setState((previous) => ({ ...previous, loading: false }))
            } catch (error) {
              if (cancelled) return
              setConfig({ configured: true, defaultDir: '' })
              setState((previous) => ({
                ...previous,
                loading: false,
                error: error && error.message ? error.message : String(error),
              }))
            }
          }
          boot()
          return () => {
            cancelled = true
          }
        }, [load])

        const putPrompts = useCallback(async (prompts) => {
          const response = await fetch(API + '/prompts', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompts }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload || !payload.ok) {
            throw new Error((payload && payload.error) || 'HTTP ' + response.status)
          }
          return payload
        }, [])

        const copyText = useCallback(
          async (text) => {
            try {
              if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('no clipboard')
              await navigator.clipboard.writeText(text)
              notify(t('copied'))
            } catch {
              notify(t('copyFailed'), 'error')
            }
          },
          [notify, t],
        )

        const savePrompt = useCallback(
          async (next) => {
            const exists = state.prompts.some((prompt) => prompt.id === next.id)
            const list = exists
              ? state.prompts.map((prompt) => (prompt.id === next.id ? next : prompt))
              : [next, ...state.prompts]
            setSaving(true)
            try {
              const payload = await putPrompts(list)
              const prompts = (payload.data && payload.data.prompts) || list
              const saved = prompts.find((prompt) => prompt.id === next.id) || next
              setState((previous) => ({ ...previous, prompts, dataFile: payload.dataFile || previous.dataFile }))
              setEditing({ prompt: saved, isNew: false })
              writeDraft('tips-bag:draft:new', null)
              writeDraft('tips-bag:draft:' + saved.id, null)
              notify(t('saved'))
            } catch (error) {
              notify(fmt(t('saveFailed'), { msg: error && error.message ? error.message : String(error) }), 'error')
            } finally {
              setSaving(false)
            }
          },
          [state.prompts, putPrompts, notify, t],
        )

        const deletePrompt = useCallback(
          async (id) => {
            const list = state.prompts.filter((prompt) => prompt.id !== id)
            setSaving(true)
            try {
              const payload = await putPrompts(list)
              setState((previous) => ({
                ...previous,
                prompts: (payload.data && payload.data.prompts) || list,
                dataFile: payload.dataFile || previous.dataFile,
              }))
              writeDraft('tips-bag:draft:' + id, null)
              setEditing(null)
              notify(t('deleted'))
            } catch (error) {
              notify(fmt(t('saveFailed'), { msg: error && error.message ? error.message : String(error) }), 'error')
            } finally {
              setSaving(false)
            }
          },
          [state.prompts, putPrompts, notify, t],
        )

        const openNew = useCallback(() => {
          const stamp = new Date().toISOString()
          setEditing({
            isNew: true,
            prompt: { id: newId(), name: '', body: '', createdAt: stamp, updatedAt: stamp },
          })
        }, [])

        const exportAll = useCallback(() => {
          const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            prompts: state.prompts,
          }
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          const anchor = document.createElement('a')
          anchor.href = url
          anchor.download = 'tips-bag-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '') + '.json'
          anchor.click()
          setTimeout(() => URL.revokeObjectURL(url), 2000)
          notify(fmt(t('exportDone'), { n: state.prompts.length }))
        }, [state.prompts, notify, t])

        const importFile = useCallback(
          async (event) => {
            const file = event.target.files && event.target.files[0]
            event.target.value = ''
            if (!file) return
            try {
              const text = await file.text()
              const parsed = JSON.parse(text)
              const incoming = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.prompts) ? parsed.prompts : null
              if (!incoming) throw new Error('no prompts')
              const { list, added, updated, skipped } = mergeImport(state.prompts, incoming)
              if (added + updated === 0) {
                notify(fmt(t('importNone'), { skipped }))
                return
              }
              const payload = await putPrompts(list)
              setState((previous) => ({
                ...previous,
                prompts: (payload.data && payload.data.prompts) || list,
                dataFile: payload.dataFile || previous.dataFile,
              }))
              notify(fmt(t('importDone'), { added, updated, skipped }))
            } catch {
              notify(t('importFailed'), 'error')
            }
          },
          [state.prompts, putPrompts, notify, t],
        )

        useEffect(() => {
          if (searchOpen) searchRef.current?.focus()
        }, [searchOpen])

        const prompts = state.prompts

        const visible = useMemo(() => {
          const needle = query.trim().toLowerCase()
          if (!needle) return prompts
          return prompts.filter(
            (prompt) =>
              prompt.name.toLowerCase().includes(needle) || prompt.body.toLowerCase().includes(needle),
          )
        }, [prompts, query])

        const closeSearch = () => {
          setSearchOpen(false)
          setQuery('')
        }

        const renderRow = (prompt) => {
          const snippet = snippetOf(prompt.body)
          return h(
            'div',
            { className: 'tb-row', key: prompt.id },
            h(
              'button',
              { type: 'button', className: 'tb-rowmain', onClick: () => setEditing({ prompt, isNew: false }) },
              h('div', { className: 'tb-name' }, prompt.name),
              h('div', { className: 'tb-snippet' }, snippet || t('emptyBody')),
              h('div', { className: 'tb-meta' }, fmt(t('updatedAt'), { time: fmtTime(prompt.updatedAt) })),
            ),
            h(
              'div',
              { className: 'tb-rowactions' },
              IconButton({
                label: t('copy'),
                onClick: () => copyText(prompt.body),
                children: h(CopyIcon),
              }),
            ),
          )
        }

        if (!config) {
          return h(
            'div',
            { className: 'tb-root' },
            h('style', null, CSS),
            h('div', { className: 'tb-page' }, h('div', { className: 'tb-loading', style: { flex: 1 } }, t('loading'))),
          )
        }

        if (!config.configured) {
          const submit = async (dir) => {
            setSetupBusy(true)
            setSetupError('')
            try {
              const response = await fetch(API + '/config', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dir }),
              })
              const payload = await response.json().catch(() => null)
              if (!response.ok || !payload || !payload.ok) {
                throw new Error((payload && payload.error) || 'HTTP ' + response.status)
              }
              setConfig(payload)
              await load()
            } catch (error) {
              setSetupError(error && error.message ? error.message : String(error))
            } finally {
              setSetupBusy(false)
            }
          }
          const inputStyle = {
            width: '100%',
            boxSizing: 'border-box',
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid var(--dsw-alias-border-l2)',
            background: 'var(--dsw-alias-bg-base)',
            color: 'var(--dsw-alias-label-primary)',
            fontFamily: 'inherit',
            fontSize: 13,
          }
          const primaryStyle = {
            padding: '8px 14px',
            borderRadius: 8,
            border: 'none',
            background: 'var(--dsw-alias-brand-primary)',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 13,
          }
          const ghostStyle = {
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid var(--dsw-alias-border-l2)',
            background: 'transparent',
            color: 'var(--dsw-alias-label-primary)',
            cursor: 'pointer',
            fontSize: 13,
          }
          const card = h(
            'div',
            {
              style: {
                maxWidth: 560,
                margin: '48px auto',
                padding: 24,
                background: 'var(--dsw-alias-bg-layer-1)',
                border: '1px solid var(--dsw-alias-border-l1)',
                borderRadius: 12,
              },
            },
            h('div', { style: { fontSize: 18, fontWeight: 600, marginBottom: 8 } }, t('setupTitle')),
            h(
              'div',
              { style: { color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.6, marginBottom: 16 } },
              t('setupHint'),
            ),
            h(
              'div',
              { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginBottom: 6 } },
              t('setupPathLabel'),
            ),
            h('input', {
              value: setupPath,
              spellCheck: false,
              onChange: (event) => setSetupPath(event.target.value),
              style: inputStyle,
            }),
            h(
              'div',
              { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', margin: '8px 0 16px' } },
              t('setupDefaultHint').replace('{path}', config.defaultDir || ''),
            ),
            setupError
              ? h(
                  'div',
                  { style: { color: 'var(--dsw-alias-state-error-primary)', fontSize: 13, marginBottom: 12 } },
                  setupError,
                )
              : null,
            h(
              'div',
              { style: { display: 'flex', gap: 8 } },
              h(
                'button',
                {
                  type: 'button',
                  disabled: setupBusy,
                  onClick: () => submit(setupPath.trim()),
                  style: { ...primaryStyle, opacity: setupBusy ? 0.6 : 1 },
                },
                setupBusy ? t('saving') : t('setupUse'),
              ),
              config.defaultDir
                ? h(
                    'button',
                    {
                      type: 'button',
                      disabled: setupBusy,
                      onClick: () => submit(config.defaultDir),
                      style: ghostStyle,
                    },
                    t('setupDefault'),
                  )
                : null,
            ),
          )
          return h(
            'div',
            { className: 'tb-root' },
            h('style', null, CSS),
            h('div', { className: 'tb-page' }, h('div', { style: { overflow: 'auto', height: '100%' } }, card)),
          )
        }

        const page = editing
          ? h(Editor, {
              key: editing.isNew ? 'new' : editing.prompt.id + ':' + editing.prompt.updatedAt,
              prompt: editing.prompt,
              isNew: editing.isNew,
              saving,
              t,
              notify,
              onBack: () => setEditing(null),
              onSave: savePrompt,
              onDelete: deletePrompt,
              onCopy: copyText,
            })
          : h(
              'div',
              { className: 'tb-inner' },
              h(
                'header',
                { className: 'tb-header' },
                h(
                  'div',
                  null,
                  h('h1', { className: 'tb-title' }, t('title')),
                  h('p', { className: 'tb-sub' }, fmt(t('count'), { n: prompts.length }) + ' · ' + t('subtitle')),
                ),
                h(
                  'div',
                  { className: 'tb-tools' },
                  IconButton({ label: t('new'), onClick: openNew, children: h(PlusIcon) }),
                  IconButton({
                    label: t('search'),
                    onClick: () => (searchOpen ? closeSearch() : setSearchOpen(true)),
                    active: searchOpen,
                    children: h(SearchIcon),
                  }),
                  IconButton({
                    label: t('import'),
                    onClick: () => fileRef.current?.click(),
                    children: h(UploadIcon),
                  }),
                  IconButton({ label: t('export'), onClick: exportAll, children: h(DownloadIcon) }),
                  IconButton({
                    label: t('refresh'),
                    onClick: load,
                    disabled: state.loading,
                    children: h(RefreshIcon),
                  }),
                ),
              ),
              searchOpen
                ? h(
                    'div',
                    { className: 'tb-search' },
                    h(SearchIcon),
                    h('input', {
                      ref: searchRef,
                      className: 'tb-searchinput',
                      value: query,
                      placeholder: t('searchPlaceholder'),
                      spellCheck: false,
                      onChange: (event) => setQuery(event.target.value),
                      onKeyDown: (event) => {
                        if (event.key === 'Escape') closeSearch()
                      },
                    }),
                    query
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'tb-searchclear',
                            title: t('close'),
                            'aria-label': t('close'),
                            onClick: () => setQuery(''),
                          },
                          h(CloseIcon),
                        )
                      : null,
                  )
                : null,
              state.error
                ? h(
                    'div',
                    { className: 'tb-error' },
                    h('span', null, t('loadFailed') + '：' + state.error),
                    h('button', { type: 'button', className: 'tb-ghost', onClick: load }, t('retry')),
                  )
                : null,
              h(
                'main',
                { className: 'tb-body' },
                state.loading && prompts.length === 0
                  ? h('div', { className: 'tb-loading' }, t('loading'))
                  : visible.length === 0
                    ? h(
                        'div',
                        { className: 'tb-empty' },
                        h('div', { className: 'tb-emptymark' }, h(NoteIcon)),
                        h('div', { className: 'tb-empty-title' }, query ? t('noMatch') : t('emptyTitle')),
                        h('div', { className: 'tb-empty-hint' }, query ? t('searchPlaceholder') : t('emptyHint')),
                      )
                    : h('div', { className: 'tb-list' }, visible.map(renderRow)),
              ),
              state.dataFile
                ? h(
                    'div',
                    { className: 'tb-footer', title: state.dataFile },
                    t('dataPath') + '：' + state.dataFile,
                  )
                : null,
              h('input', {
                ref: fileRef,
                type: 'file',
                accept: '.json,application/json',
                style: { display: 'none' },
                onChange: importFile,
              }),
            )

        return h(
          'div',
          { className: 'tb-root' },
          h('style', null, CSS),
          h(
            'div',
            { className: 'tb-page' },
            page,
            toast
              ? h(
                  'div',
                  { className: 'tb-toast' + (toast.kind === 'error' ? ' is-error' : ''), role: 'status' },
                  h('span', { className: 'tb-dot' }),
                  toast.text,
                )
              : null,
          ),
        )
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh: DICTS.zh, en: DICTS.en }), 'dsh-tips-bag: dictionaries')
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            { name: 'sidebar.panellist', id: 'dsh-tips-bag', order: 20, label: () => t('panelLabel') },
            SidebarIcon,
          ),
        )
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: 'dsh-tips-bag' }, makePage(ctx)),
        )
      },
    }
  },
})
