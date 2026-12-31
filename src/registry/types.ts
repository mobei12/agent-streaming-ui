import type { ComponentType } from 'react'
import type { CardKind, CardState } from '../protocol/types'

export type SettingValue = string | number | boolean

export interface SettingField {
  type: 'boolean' | 'number' | 'string' | 'enum'
  title: string
  description?: string
  enum?: string[]
  min?: number
  max?: number
  default: SettingValue
}

export interface SettingsSchema {
  type: 'object'
  properties: Record<string, SettingField>
}

export type WidgetSettings = Record<string, SettingValue>

export interface CardRenderProps<TCard extends CardState = CardState> {
  card: TCard
  settings: WidgetSettings
  interactive: boolean
  onApproval?: (decision: 'approved' | 'rejected') => void
}

export interface WidgetManifest<TCard extends CardState = CardState> {
  id: string
  kind: CardKind
  title: string
  description: string
  version: string
  settingsSchema: SettingsSchema
  defaultSettings: WidgetSettings
  render: ComponentType<CardRenderProps<TCard>>
}

export function defaultsFromSchema(schema: SettingsSchema): WidgetSettings {
  return Object.fromEntries(
    Object.entries(schema.properties).map(([key, field]) => [key, field.default]),
  )
}
