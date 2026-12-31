import type {
  ApprovalCardState,
  CardEvent,
  CardKind,
  CardState,
  ApprovalBody,
  ChartBody,
  ChartCardState,
  ChartPoint,
  FormBody,
  FormCardState,
  FormField,
  ProtocolEvent,
  ProtocolState,
  SessionEvent,
  TextBody,
  TextCardState,
} from './types'
import { isCardEvent, isSessionEvent } from './types'

export function createInitialState(): ProtocolState {
  return {
    lastAppliedSeq: 0,
    buffer: {},
    seenSeqs: [],
    cards: [],
    session: 'idle',
    sessionTitle: '',
    pendingApprovalId: null,
    droppedDuplicates: 0,
    heldOutOfOrder: 0,
  }
}

function cloneState(state: ProtocolState): ProtocolState {
  return {
    ...state,
    buffer: { ...state.buffer },
    seenSeqs: [...state.seenSeqs],
    cards: state.cards.map((card) => ({ ...card })),
  }
}

function findCard(cards: CardState[], id: string): CardState | undefined {
  return cards.find((card) => card.id === id)
}

function replaceCard(cards: CardState[], next: CardState): CardState[] {
  return cards.map((card) => (card.id === next.id ? next : card))
}

function emptyCard(id: string, kind: CardKind): CardState {
  switch (kind) {
    case 'text':
      return { id, kind, status: 'generating', title: '', markdown: '' }
    case 'form':
      return { id, kind, status: 'generating', title: '', fields: [] }
    case 'chart':
      return { id, kind, status: 'generating', title: '', unit: '', series: [] }
    case 'approval':
      return {
        id,
        kind,
        status: 'generating',
        title: '',
        summary: '',
        detail: '',
        decision: null,
      }
  }
}

function mergeFields(current: FormField[], incoming: FormField[] | undefined): FormField[] {
  if (!incoming) return current
  const byName = new Map(current.map((field) => [field.name, field]))
  for (const field of incoming) {
    const prev = byName.get(field.name)
    byName.set(field.name, prev ? { ...prev, ...field } : field)
  }
  const order = [
    ...current.map((field) => field.name),
    ...incoming.map((field) => field.name).filter((name) => !current.some((field) => field.name === name)),
  ]
  return order.map((name) => byName.get(name)!).filter(Boolean)
}

function applyText(card: TextCardState, event: CardEvent): TextCardState {
  const body = (event.body ?? {}) as TextBody
  const title = typeof body.title === 'string' ? body.title : card.title
  let markdown = card.markdown
  if (typeof body.markdown === 'string') markdown = body.markdown
  if (typeof body.append === 'string') markdown += body.append
  return {
    ...card,
    title,
    markdown,
    status: event.op === 'done' ? 'complete' : 'generating',
  }
}

function applyForm(card: FormCardState, event: CardEvent): FormCardState {
  const body = (event.body ?? {}) as FormBody
  const title = typeof body.title === 'string' ? body.title : card.title
  let fields = mergeFields(card.fields, Array.isArray(body.fields) ? body.fields : undefined)
  if (typeof body.field === 'string' && typeof body.value === 'string') {
    fields = fields.map((field) => (field.name === body.field ? { ...field, value: body.value } : field))
  }
  return {
    ...card,
    title,
    fields,
    status: event.op === 'done' ? 'complete' : 'generating',
  }
}

function applyChart(card: ChartCardState, event: CardEvent): ChartCardState {
  const body = (event.body ?? {}) as ChartBody
  const title = typeof body.title === 'string' ? body.title : card.title
  const unit = typeof body.unit === 'string' ? body.unit : card.unit
  let series = Array.isArray(body.series) ? [...body.series] : [...card.series]
  if (body.point && typeof body.point.label === 'string' && typeof body.point.value === 'number') {
    series = upsertPoint(series, body.point)
  }
  return {
    ...card,
    title,
    unit,
    series,
    status: event.op === 'done' ? 'complete' : 'generating',
  }
}

function upsertPoint(series: ChartPoint[], point: ChartPoint): ChartPoint[] {
  const index = series.findIndex((item) => item.label === point.label)
  if (index === -1) return [...series, point]
  return series.map((item, i) => (i === index ? point : item))
}

function applyApproval(card: ApprovalCardState, event: CardEvent): ApprovalCardState {
  const body = (event.body ?? {}) as ApprovalBody
  return {
    ...card,
    title: typeof body.title === 'string' ? body.title : card.title,
    summary: typeof body.summary === 'string' ? body.summary : card.summary,
    detail: typeof body.detail === 'string' ? body.detail : card.detail,
    status: event.op === 'done' ? 'complete' : 'generating',
  }
}

function applyCardEvent(state: ProtocolState, event: CardEvent): ProtocolState {
  if (event.op === 'start') {
    if (!event.kind) return state
    if (findCard(state.cards, event.id)) return state
    const created = emptyCard(event.id, event.kind)
    const filled = applyDeltaToCard(created, event)
    return { ...state, cards: [...state.cards, filled] }
  }

  const existing = findCard(state.cards, event.id)
  if (!existing) return state
  return { ...state, cards: replaceCard(state.cards, applyDeltaToCard(existing, event)) }
}

function applyDeltaToCard(card: CardState, event: CardEvent): CardState {
  switch (card.kind) {
    case 'text':
      return applyText(card, event)
    case 'form':
      return applyForm(card, event)
    case 'chart':
      return applyChart(card, event)
    case 'approval':
      return applyApproval(card, event)
  }
}

function applySessionEvent(state: ProtocolState, event: SessionEvent): ProtocolState {
  if (event.phase === 'open') {
    return {
      ...state,
      session: 'streaming',
      sessionTitle: event.title ?? state.sessionTitle,
    }
  }
  return {
    ...state,
    session: state.pendingApprovalId ? 'paused' : 'done',
  }
}

function applyOne(state: ProtocolState, event: ProtocolEvent): ProtocolState {
  let next = state
  if (isSessionEvent(event)) {
    next = applySessionEvent(state, event)
  } else if (isCardEvent(event)) {
    next = applyCardEvent(state, event)
    if (event.op === 'done') {
      const card = findCard(next.cards, event.id)
      if (card?.kind === 'approval' && card.decision === null) {
        next = { ...next, pendingApprovalId: card.id, session: 'paused' }
      }
    }
  }
  return {
    ...next,
    lastAppliedSeq: event.seq,
    seenSeqs: next.seenSeqs.includes(event.seq) ? next.seenSeqs : [...next.seenSeqs, event.seq],
  }
}

function drainBuffer(state: ProtocolState): ProtocolState {
  let next = state
  while (next.buffer[next.lastAppliedSeq + 1]) {
    const seq = next.lastAppliedSeq + 1
    const event = next.buffer[seq]
    const rest = { ...next.buffer }
    delete rest[seq]
    next = applyOne({ ...next, buffer: rest }, event)
  }
  return next
}

export function applyEvent(state: ProtocolState, event: ProtocolEvent): ProtocolState {
  if (!Number.isInteger(event.seq) || event.seq < 1) return state

  if (event.seq <= state.lastAppliedSeq || state.seenSeqs.includes(event.seq) || state.buffer[event.seq]) {
    return { ...state, droppedDuplicates: state.droppedDuplicates + 1 }
  }

  if (event.seq > state.lastAppliedSeq + 1) {
    return {
      ...state,
      buffer: { ...state.buffer, [event.seq]: event },
      heldOutOfOrder: state.heldOutOfOrder + 1,
    }
  }

  return drainBuffer(applyOne(cloneState(state), event))
}

export function applyEvents(state: ProtocolState, events: ProtocolEvent[]): ProtocolState {
  return events.reduce(applyEvent, state)
}

export function markReconnecting(state: ProtocolState): ProtocolState {
  if (state.session === 'done' || state.session === 'idle') return state
  return { ...state, session: 'reconnecting' }
}

export function markStreaming(state: ProtocolState): ProtocolState {
  if (state.session !== 'reconnecting') return state
  return { ...state, session: state.pendingApprovalId ? 'paused' : 'streaming' }
}

export function resolveApproval(
  state: ProtocolState,
  cardId: string,
  decision: 'approved' | 'rejected',
): ProtocolState {
  const card = findCard(state.cards, cardId)
  if (!card || card.kind !== 'approval' || card.status !== 'complete' || card.decision) {
    return state
  }
  return {
    ...state,
    pendingApprovalId: null,
    session: 'streaming',
    cards: replaceCard(state.cards, { ...card, decision }),
  }
}

export function isCardInteractive(card: CardState): boolean {
  return card.status === 'complete'
}
