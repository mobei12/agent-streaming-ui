import type { CardKind } from '../protocol/types'
import { widgetManifests } from './manifests'
import type { WidgetManifest, WidgetSettings } from './types'

const byKind = new Map<CardKind, WidgetManifest>(widgetManifests.map((item) => [item.kind, item]))

export function listManifests(): WidgetManifest[] {
  return widgetManifests
}

export function getManifest(kind: CardKind): WidgetManifest {
  const manifest = byKind.get(kind)
  if (!manifest) {
    throw new Error(`No widget registered for kind: ${kind}`)
  }
  return manifest
}

export function createSettingsState(): Record<CardKind, WidgetSettings> {
  return Object.fromEntries(widgetManifests.map((item) => [item.kind, { ...item.defaultSettings }])) as Record<
    CardKind,
    WidgetSettings
  >
}
