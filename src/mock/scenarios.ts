import type { ProtocolEvent, ProtocolEventInput } from '../protocol/types'
import { PROTOCOL_VERSION } from '../protocol/types'

export type ScenarioId = 'briefing' | 'itinerary' | 'reconnect' | 'approval'

export interface Scenario {
  id: ScenarioId
  title: string
  summary: string
  prompt: string
  simulateReconnect: boolean
  events: ProtocolEvent[]
  rejectTail: ProtocolEvent[]
}

function e(event: ProtocolEventInput): ProtocolEvent {
  return { v: PROTOCOL_VERSION, ...event } as ProtocolEvent
}

export const scenarios: Scenario[] = [
  {
    id: 'briefing',
    title: '季度简报',
    summary: '流式 Markdown 与逐步长出的柱状图。',
    prompt: '给我一份本季度产品简报，并画出关键指标。',
    simulateReconnect: false,
    rejectTail: [],
    events: [
      e({ seq: 1, op: 'session', phase: 'open', title: '季度简报' }),
      e({
        seq: 2,
        op: 'start',
        id: 'brief-text',
        kind: 'text',
        body: { title: '本季度观察' },
      }),
      e({ seq: 3, op: 'delta', id: 'brief-text', body: { append: '本季度把 **流式卡片** 作为主界面。' } }),
      e({
        seq: 4,
        op: 'delta',
        id: 'brief-text',
        body: { append: '\n\n- 文本按 token 追加\n- 图表按数据点生长\n' },
      }),
      e({
        seq: 5,
        op: 'delta',
        id: 'brief-text',
        body: { append: '- 未完成卡片保持只读\n\n结论：协议层负责顺序，渲染层只消费状态。' },
      }),
      e({ seq: 6, op: 'done', id: 'brief-text' }),
      e({
        seq: 7,
        op: 'start',
        id: 'brief-chart',
        kind: 'chart',
        body: { title: '关键指标', unit: '分' },
      }),
      e({ seq: 8, op: 'delta', id: 'brief-chart', body: { point: { label: '完成率', value: 86 } } }),
      e({ seq: 9, op: 'delta', id: 'brief-chart', body: { point: { label: '准时率', value: 73 } } }),
      e({ seq: 10, op: 'delta', id: 'brief-chart', body: { point: { label: '满意度', value: 91 } } }),
      e({ seq: 11, op: 'delta', id: 'brief-chart', body: { point: { label: '复访率', value: 64 } } }),
      e({ seq: 12, op: 'done', id: 'brief-chart' }),
      e({ seq: 13, op: 'session', phase: 'close' }),
    ],
  },
  {
    id: 'itinerary',
    title: '行程表单',
    summary: '表单字段随事件逐项填入，完成后才可编辑。',
    prompt: '帮我起草一份周末出行表单。',
    simulateReconnect: false,
    rejectTail: [],
    events: [
      e({ seq: 1, op: 'session', phase: 'open', title: '行程表单' }),
      e({
        seq: 2,
        op: 'start',
        id: 'trip-text',
        kind: 'text',
        body: { title: '起草说明' },
      }),
      e({
        seq: 3,
        op: 'delta',
        id: 'trip-text',
        body: { append: '我会先生成表单骨架，再把建议值写进去。生成过程中字段不可改。' },
      }),
      e({ seq: 4, op: 'done', id: 'trip-text' }),
      e({
        seq: 5,
        op: 'start',
        id: 'trip-form',
        kind: 'form',
        body: {
          title: '出行草案',
          fields: [
            { name: 'city', label: '目的地', type: 'text', placeholder: '城市' },
            {
              name: 'pace',
              label: '节奏',
              type: 'select',
              options: ['轻松', '适中', '紧凑'],
            },
            { name: 'mail', label: '联系邮箱', type: 'email', placeholder: 'name@example.com' },
            { name: 'note', label: '备注', type: 'textarea', placeholder: '偏好与限制' },
          ],
        },
      }),
      e({ seq: 6, op: 'delta', id: 'trip-form', body: { field: 'city', value: '杭州' } }),
      e({ seq: 7, op: 'delta', id: 'trip-form', body: { field: 'pace', value: '轻松' } }),
      e({ seq: 8, op: 'delta', id: 'trip-form', body: { field: 'mail', value: 'guest@example.com' } }),
      e({
        seq: 9,
        op: 'delta',
        id: 'trip-form',
        body: { field: 'note', value: '周六上午西湖，下午茶；周日回程。' },
      }),
      e({ seq: 10, op: 'done', id: 'trip-form' }),
      e({ seq: 11, op: 'session', phase: 'close' }),
    ],
  },
  {
    id: 'reconnect',
    title: '断线重连',
    summary: '中途断开，重放重复序号，并打乱后续事件顺序。',
    prompt: '演示一次不稳定连接下的卡片重建。',
    simulateReconnect: true,
    rejectTail: [],
    events: [
      e({ seq: 1, op: 'session', phase: 'open', title: '断线重连' }),
      e({
        seq: 2,
        op: 'start',
        id: 'net-text',
        kind: 'text',
        body: { title: '连接说明' },
      }),
      e({
        seq: 3,
        op: 'delta',
        id: 'net-text',
        body: { append: '事件带单调递增的 `seq`。客户端只按连续序号提交。' },
      }),
      e({
        seq: 4,
        op: 'delta',
        id: 'net-text',
        body: { append: '\n\n接下来会模拟掉线：重复帧会被丢弃，乱序帧会先进入缓冲区。' },
      }),
      e({ seq: 5, op: 'done', id: 'net-text' }),
      e({
        seq: 6,
        op: 'start',
        id: 'net-chart',
        kind: 'chart',
        body: { title: '恢复后的采样', unit: '次' },
      }),
      e({ seq: 7, op: 'delta', id: 'net-chart', body: { point: { label: '重放', value: 3 } } }),
      e({ seq: 8, op: 'delta', id: 'net-chart', body: { point: { label: '去重', value: 5 } } }),
      e({ seq: 9, op: 'delta', id: 'net-chart', body: { point: { label: '重排', value: 4 } } }),
      e({ seq: 10, op: 'done', id: 'net-chart' }),
      e({ seq: 11, op: 'session', phase: 'close' }),
    ],
  },
  {
    id: 'approval',
    title: '人工审批',
    summary: '审批卡片完成后暂停，批准或拒绝后再继续。',
    prompt: '准备发布说明，并在上线前征求确认。',
    simulateReconnect: false,
    events: [
      e({ seq: 1, op: 'session', phase: 'open', title: '人工审批' }),
      e({
        seq: 2,
        op: 'start',
        id: 'ship-text',
        kind: 'text',
        body: { title: '发布草案' },
      }),
      e({
        seq: 3,
        op: 'delta',
        id: 'ship-text',
        body: { append: '候选版本已通过本地检查。下一步需要人工确认窗口。' },
      }),
      e({ seq: 4, op: 'done', id: 'ship-text' }),
      e({
        seq: 5,
        op: 'start',
        id: 'ship-approval',
        kind: 'approval',
        body: {
          title: '确认发布窗口',
          summary: '是否在今晚 21:00 将演示站点标记为可分享？',
          detail: '批准后会继续生成核对清单；拒绝则停止后续卡片。',
        },
      }),
      e({ seq: 6, op: 'delta', id: 'ship-approval', body: { detail: '批准后会继续生成核对清单；拒绝则停止后续卡片。此操作只影响本次模拟会话。' } }),
      e({ seq: 7, op: 'done', id: 'ship-approval' }),
      e({
        seq: 8,
        op: 'start',
        id: 'ship-form',
        kind: 'form',
        body: {
          title: '发布核对',
          fields: [
            { name: 'owner', label: '值班人', type: 'text' },
            { name: 'channel', label: '公告渠道', type: 'select', options: ['站点横幅', '邮件摘要'] },
            { name: 'note', label: '备注', type: 'textarea' },
          ],
        },
      }),
      e({ seq: 9, op: 'delta', id: 'ship-form', body: { field: 'owner', value: '演示值班' } }),
      e({ seq: 10, op: 'delta', id: 'ship-form', body: { field: 'channel', value: '站点横幅' } }),
      e({ seq: 11, op: 'delta', id: 'ship-form', body: { field: 'note', value: '仅使用模拟数据。' } }),
      e({ seq: 12, op: 'done', id: 'ship-form' }),
      e({ seq: 13, op: 'session', phase: 'close' }),
    ],
    rejectTail: [
      e({
        seq: 8,
        op: 'start',
        id: 'ship-cancel',
        kind: 'text',
        body: { title: '已取消' },
      }),
      e({
        seq: 9,
        op: 'delta',
        id: 'ship-cancel',
        body: { append: '你拒绝了本次发布窗口，后续核对清单不会生成。' },
      }),
      e({ seq: 10, op: 'done', id: 'ship-cancel' }),
      e({ seq: 11, op: 'session', phase: 'close' }),
    ],
  },
]

export function getScenario(id: ScenarioId): Scenario {
  const found = scenarios.find((item) => item.id === id)
  if (!found) throw new Error(`Unknown scenario: ${id}`)
  return found
}
