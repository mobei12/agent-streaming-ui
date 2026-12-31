import type { SettingField, SettingsSchema, WidgetSettings } from '../registry/types'

interface PropsPanelProps {
  schema: SettingsSchema
  values: WidgetSettings
  onChange: (next: WidgetSettings) => void
}

function FieldControl({
  name,
  field,
  value,
  onChange,
}: {
  name: string
  field: SettingField
  value: string | number | boolean
  onChange: (value: string | number | boolean) => void
}) {
  if (field.type === 'boolean') {
    return (
      <label className="prop-row prop-check">
        <input
          type="checkbox"
          name={name}
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>
          {field.title}
          {field.description ? <small>{field.description}</small> : null}
        </span>
      </label>
    )
  }

  if (field.type === 'enum') {
    return (
      <label className="prop-row">
        <span>{field.title}</span>
        <select name={name} value={String(value)} onChange={(event) => onChange(event.target.value)}>
          {(field.enum ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    )
  }

  if (field.type === 'number') {
    return (
      <label className="prop-row">
        <span>{field.title}</span>
        <input
          type="number"
          name={name}
          min={field.min}
          max={field.max}
          value={Number(value)}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {field.description ? <small>{field.description}</small> : null}
      </label>
    )
  }

  return (
    <label className="prop-row">
      <span>{field.title}</span>
      <input type="text" name={name} value={String(value)} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

export function PropsPanel({ schema, values, onChange }: PropsPanelProps) {
  return (
    <form className="props-panel" onSubmit={(event) => event.preventDefault()}>
      {Object.entries(schema.properties).map(([name, field]) => (
        <FieldControl
          key={name}
          name={name}
          field={field}
          value={values[name] ?? field.default}
          onChange={(value) => onChange({ ...values, [name]: value })}
        />
      ))}
    </form>
  )
}
