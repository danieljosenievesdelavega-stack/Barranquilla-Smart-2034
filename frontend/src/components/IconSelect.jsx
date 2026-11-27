import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon'

/**
 * Selector con íconos animados (reemplaza al <select> nativo en los filtros).
 * Accesible: botón con aria-haspopup="listbox", lista con role="listbox",
 * flechas ↑ ↓, Inicio/Fin, Enter o Espacio para elegir, Escape para cerrar y búsqueda por letra.
 *
 * options: [{ value, label, icon, color }]
 */
export function IconSelect({ label, value, onChange, options, invalid = false, describedBy }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const listRef = useRef(null)
  const id = useId()
  const labelId = `${id}-label`
  const listId = `${id}-list`
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const selected = options[selectedIndex]

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // Al abrir, enfocar la lista y mostrar la opción activa
  useEffect(() => {
    if (!open) return
    listRef.current?.focus()
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function openList() {
    setActive(selectedIndex)
    setOpen(true)
  }

  function choose(index) {
    onChange(options[index].value)
    setOpen(false)
    buttonRef.current?.focus()
  }

  function onButtonKey(e) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      openList()
    }
  }

  function onListKey(e) {
    const last = options.length - 1
    const moves = {
      ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
      ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => {
        setOpen(false)
        buttonRef.current?.focus()
      },
      Tab: () => setOpen(false),
    }
    if (moves[e.key]) {
      if (e.key !== 'Tab') e.preventDefault()
      moves[e.key]()
      return
    }
    // Búsqueda por la primera letra
    if (e.key.length === 1) {
      const letter = e.key.toLowerCase()
      const found = options.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(letter))
      const wrap = options.findIndex((o) => o.label.toLowerCase().startsWith(letter))
      const next = found >= 0 ? found : wrap
      if (next >= 0) setActive(next)
    }
  }

  return (
    <div className={`icon-select ${open ? 'is-open' : ''}`} ref={rootRef}>
      <span id={labelId} className="icon-select-label">
        {label}
      </span>
      <button
        ref={buttonRef}
        type="button"
        className="icon-select-button anim-host"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-value`}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onButtonKey}
      >
        <span className="icon-select-ico" style={{ '--c': selected?.color || 'var(--blue)' }}>
          <Icon name={selected?.icon} size={20} />
        </span>
        <span id={`${id}-value`} className="icon-select-value">
          {selected?.label}
        </span>
        <span className="icon-select-caret" aria-hidden="true" />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={labelId}
          aria-activedescendant={`${id}-opt-${active}`}
          className="icon-select-list"
          onKeyDown={onListKey}
        >
          {options.map((o, i) => (
            <li
              key={o.value || 'todos'}
              id={`${id}-opt-${i}`}
              data-index={i}
              role="option"
              aria-selected={o.value === value}
              className={`icon-select-option anim-host ${i === active ? 'is-active' : ''}`}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              <span className="icon-select-ico" style={{ '--c': o.color || 'var(--blue)' }}>
                <Icon name={o.icon} size={20} />
              </span>
              <span>{o.label}</span>
              {o.value === value && (
                <span className="icon-select-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
