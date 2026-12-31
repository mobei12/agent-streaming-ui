import { ApprovalCard } from '../widgets/ApprovalCard'
import { ChartCard } from '../widgets/ChartCard'
import { FormCard } from '../widgets/FormCard'
import { TextCard } from '../widgets/TextCard'
import type { WidgetManifest } from './types'

export const widgetManifests: WidgetManifest[] = [
  {
    id: 'stream-text',
    kind: 'text',
    title: '流式文本',
    description: '按 delta 追加 Markdown，生成中显示光标。',
    version: '1.0.0',
    settingsSchema: {
      type: 'object',
      properties: {
        showCursor: {
          type: 'boolean',
          title: '显示光标',
          description: '仅在生成中出现。',
          default: true,
        },
        density: {
          type: 'enum',
          title: '密度',
          enum: ['comfortable', 'compact'],
          default: 'comfortable',
        },
      },
    },
    defaultSettings: { showCursor: true, density: 'comfortable' },
    render: TextCard as WidgetManifest['render'],
  },
  {
    id: 'stream-form',
    kind: 'form',
    title: '增量字段',
    description: '先铺字段骨架，再写入建议值；完成后才可编辑。',
    version: '1.0.0',
    settingsSchema: {
      type: 'object',
      properties: {
        showHints: {
          type: 'boolean',
          title: '显示提示',
          default: true,
        },
      },
    },
    defaultSettings: { showHints: true },
    render: FormCard as WidgetManifest['render'],
  },
  {
    id: 'stream-chart',
    kind: 'chart',
    title: '生长图表',
    description: '每个 delta 追加一个数据点，柱长随最大值归一。',
    version: '1.0.0',
    settingsSchema: {
      type: 'object',
      properties: {
        showValues: {
          type: 'boolean',
          title: '显示数值',
          default: true,
        },
        scaleMax: {
          type: 'number',
          title: '刻度上限',
          description: '0 表示按当前最大值自动缩放。',
          min: 0,
          max: 200,
          default: 100,
        },
      },
    },
    defaultSettings: { showValues: true, scaleMax: 100 },
    render: ChartCard as WidgetManifest['render'],
  },
  {
    id: 'stream-approval',
    kind: 'approval',
    title: '人工审批',
    description: '卡片完成后暂停事件流，等待批准或拒绝。',
    version: '1.0.0',
    settingsSchema: {
      type: 'object',
      properties: {
        requireDetail: {
          type: 'boolean',
          title: '显示补充说明',
          default: true,
        },
      },
    },
    defaultSettings: { requireDetail: true },
    render: ApprovalCard as WidgetManifest['render'],
  },
]
