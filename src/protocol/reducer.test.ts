import { describe, expect, it } from 'vitest'
import {
  applyEvent,
  applyEvents,
  createInitialState,
  isCardInteractive,
  markReconnecting,
  resolveApproval,
} from './reducer'
import type { ProtocolEvent, ProtocolEventInput } from './types'
import { PROTOCOL_VERSION } from './types'

function ev(partial: ProtocolEventInput): ProtocolEvent {
  return { v: PROTOCOL_VERSION, ...partial } as ProtocolEvent
}

describe('protocol reducer', () => {
  it('builds a text card from start / delta / done', () => {
    const state = applyEvents(createInitialState(), [
      ev({ seq: 1, op: 'session', phase: 'open', title: '简报' }),
      ev({ seq: 2, op: 'start', id: 't1', kind: 'text', body: { title: '摘要' } }),
      ev({ seq: 3, op: 'delta', id: 't1', body: { append: '你好' } }),
      ev({ seq: 4, op: 'delta', id: 't1', body: { append: '，世界' } }),
      ev({ seq: 5, op: 'done', id: 't1' }),
    ])

    expect(state.sessionTitle).toBe('简报')
    expect(state.cards).toHaveLength(1)
    expect(state.cards[0]).toMatchObject({
      kind: 'text',
      status: 'complete',
      markdown: '你好，世界',
    })
    expect(isCardInteractive(state.cards[0])).toBe(true)
  })

  it('keeps generating cards non-interactive', () => {
    const state = applyEvents(createInitialState(), [
      ev({ seq: 1, op: 'start', id: 't1', kind: 'text', body: { title: '草稿' } }),
      ev({ seq: 2, op: 'delta', id: 't1', body: { append: '仍在生成' } }),
    ])
    expect(state.cards[0].status).toBe('generating')
    expect(isCardInteractive(state.cards[0])).toBe(false)
  })

  it('drops duplicate sequence ids', () => {
    let state = applyEvents(createInitialState(), [
      ev({ seq: 1, op: 'start', id: 't1', kind: 'text', body: { append: 'A' } }),
      ev({ seq: 2, op: 'delta', id: 't1', body: { append: 'B' } }),
    ])
    state = applyEvent(state, ev({ seq: 2, op: 'delta', id: 't1', body: { append: 'B' } }))
    state = applyEvent(state, ev({ seq: 1, op: 'start', id: 't1', kind: 'text', body: { append: 'A' } }))

    expect(state.cards[0]).toMatchObject({ markdown: 'AB' })
    expect(state.droppedDuplicates).toBe(2)
    expect(state.lastAppliedSeq).toBe(2)
  })

  it('holds out-of-order events until the gap is filled', () => {
    let state = applyEvent(
      createInitialState(),
      ev({ seq: 1, op: 'start', id: 't1', kind: 'text', body: { title: '顺序' } }),
    )
    state = applyEvent(state, ev({ seq: 3, op: 'delta', id: 't1', body: { append: 'C' } }))
    expect(state.cards[0]).toMatchObject({ markdown: '' })
    expect(state.heldOutOfOrder).toBe(1)
    expect(state.lastAppliedSeq).toBe(1)

    state = applyEvent(state, ev({ seq: 2, op: 'delta', id: 't1', body: { append: 'B' } }))
    expect(state.cards[0]).toMatchObject({ markdown: 'BC' })
    expect(state.lastAppliedSeq).toBe(3)
    expect(state.buffer).toEqual({})
  })

  it('deduplicates overlapping replay after a simulated reconnect', () => {
    let state = applyEvents(createInitialState(), [
      ev({ seq: 1, op: 'session', phase: 'open' }),
      ev({ seq: 2, op: 'start', id: 'c1', kind: 'chart', body: { title: '流量', unit: 'k' } }),
      ev({ seq: 3, op: 'delta', id: 'c1', body: { point: { label: '一', value: 4 } } }),
    ])
    state = markReconnecting(state)
    expect(state.session).toBe('reconnecting')

    const replay: ProtocolEvent[] = [
      ev({ seq: 2, op: 'start', id: 'c1', kind: 'chart', body: { title: '流量', unit: 'k' } }),
      ev({ seq: 3, op: 'delta', id: 'c1', body: { point: { label: '一', value: 4 } } }),
      ev({ seq: 5, op: 'done', id: 'c1' }),
      ev({ seq: 4, op: 'delta', id: 'c1', body: { point: { label: '二', value: 7 } } }),
    ]
    state = applyEvents(state, replay)

    expect(state.droppedDuplicates).toBe(2)
    expect(state.cards[0]).toMatchObject({
      kind: 'chart',
      status: 'complete',
      series: [
        { label: '一', value: 4 },
        { label: '二', value: 7 },
      ],
    })
    expect(state.lastAppliedSeq).toBe(5)
  })

  it('pauses on a completed approval card until a decision is recorded', () => {
    let state = applyEvents(createInitialState(), [
      ev({ seq: 1, op: 'session', phase: 'open' }),
      ev({
        seq: 2,
        op: 'start',
        id: 'a1',
        kind: 'approval',
        body: { title: '发布', summary: '确认上线窗口' },
      }),
      ev({ seq: 3, op: 'done', id: 'a1' }),
    ])

    expect(state.session).toBe('paused')
    expect(state.pendingApprovalId).toBe('a1')
    expect(isCardInteractive(state.cards[0])).toBe(true)

    const blocked = resolveApproval(state, 'a1', 'approved')
    expect(blocked.cards[0]).toMatchObject({ decision: 'approved' })
    expect(blocked.pendingApprovalId).toBeNull()
    expect(blocked.session).toBe('streaming')

    state = resolveApproval(state, 'a1', 'approved')
    const again = resolveApproval(state, 'a1', 'rejected')
    expect(again.cards[0]).toMatchObject({ decision: 'approved' })
  })

  it('applies form field deltas incrementally', () => {
    const state = applyEvents(createInitialState(), [
      ev({
        seq: 1,
        op: 'start',
        id: 'f1',
        kind: 'form',
        body: {
          title: '行程',
          fields: [
            { name: 'city', label: '城市', type: 'text' },
            { name: 'note', label: '备注', type: 'textarea' },
          ],
        },
      }),
      ev({ seq: 2, op: 'delta', id: 'f1', body: { field: 'city', value: '杭州' } }),
      ev({ seq: 3, op: 'delta', id: 'f1', body: { field: 'note', value: '靠窗' } }),
      ev({ seq: 4, op: 'done', id: 'f1' }),
    ])

    expect(state.cards[0]).toMatchObject({
      kind: 'form',
      status: 'complete',
      fields: [
        { name: 'city', value: '杭州' },
        { name: 'note', value: '靠窗' },
      ],
    })
  })
})
