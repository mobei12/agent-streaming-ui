import { useState } from 'react'
import type { FormCardState, FormField } from '../protocol/types'
import type { CardRenderProps } from '../registry/types'

export function FormCard({ card, settings, interactive }: CardRenderProps<FormCardState>) {
  const [draft, setDraft] = useState<FormField[] | null>(null)
  const fields = interactive && draft ? draft : card.fields
  const showHints = settings.showHints !== false

  const update = (name: string, value: string) => {
    if (!interactive) return
    setDraft((current) =>
      (current ?? card.fields).map((field) => (field.name === name ? { ...field, value } : field)),
    )
  }

  return (
    <form
      className="form-card"
      aria-labelledby={`${card.id}-title`}
      onSubmit={(event) => event.preventDefault()}
    >
      <h3 id={`${card.id}-title`}>{card.title || '表单'}</h3>
      {showHints && !interactive ? <p className="card-hint">生成完成后可编辑这些字段。</p> : null}
      <fieldset disabled={!interactive}>
        <legend className="visually-hidden">{card.title || '表单字段'}</legend>
        {fields.map((field) => (
          <label key={field.name} className="field">
            <span>{field.label}</span>
            {field.type === 'textarea' ? (
              <textarea
                name={field.name}
                value={field.value ?? ''}
                placeholder={field.placeholder}
                onChange={(event) => update(field.name, event.target.value)}
                rows={3}
              />
            ) : field.type === 'select' ? (
              <select
                name={field.name}
                value={field.value ?? ''}
                onChange={(event) => update(field.name, event.target.value)}
              >
                <option value="">请选择</option>
                {(field.options ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type}
                name={field.name}
                value={field.value ?? ''}
                placeholder={field.placeholder}
                autoComplete={field.type === 'email' ? 'email' : 'off'}
                onChange={(event) => update(field.name, event.target.value)}
              />
            )}
          </label>
        ))}
      </fieldset>
    </form>
  )
}
