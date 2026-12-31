export const PROTOCOL_VERSION = 1 as const

export type CardKind = 'text' | 'form' | 'chart' | 'approval'

export type CardOp = 'start' | 'delta' | 'done'

export type SessionPhase = 'open' | 'close'

export type CardStatus = 'generating' | 'complete'

export type SessionStatus = 'idle' | 'streaming' | 'paused' | 'reconnecting' | 'done'

export type ApprovalDecision = 'approved' | 'rejected'

export interface TextBody {
  title?: string
  markdown?: string
  append?: string
}

export interface FormField {
  name: string
  label: string
  type: 'text' | 'email' | 'select' | 'textarea'
  value?: string
  options?: string[]
  placeholder?: string
}

export interface FormBody {
  title?: string
  fields?: FormField[]
  field?: string
  value?: string
}

export interface ChartPoint {
  label: string
  value: number
}

export interface ChartBody {
  title?: string
  unit?: string
  series?: ChartPoint[]
  point?: ChartPoint
}

export interface ApprovalBody {
  title?: string
  summary?: string
  detail?: string
}

export type CardBody = TextBody | FormBody | ChartBody | ApprovalBody

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

export type ProtocolEventInput = DistributiveOmit<ProtocolEvent, 'v'>

export interface CardEvent {
  v: typeof PROTOCOL_VERSION
  seq: number
  op: CardOp
  id: string
  kind?: CardKind
  body?: CardBody
}

export interface SessionEvent {
  v: typeof PROTOCOL_VERSION
  seq: number
  op: 'session'
  phase: SessionPhase
  title?: string
}

export type ProtocolEvent = CardEvent | SessionEvent

export interface TextCardState {
  id: string
  kind: 'text'
  status: CardStatus
  title: string
  markdown: string
}

export interface FormCardState {
  id: string
  kind: 'form'
  status: CardStatus
  title: string
  fields: FormField[]
}

export interface ChartCardState {
  id: string
  kind: 'chart'
  status: CardStatus
  title: string
  unit: string
  series: ChartPoint[]
}

export interface ApprovalCardState {
  id: string
  kind: 'approval'
  status: CardStatus
  title: string
  summary: string
  detail: string
  decision: ApprovalDecision | null
}

export type CardState = TextCardState | FormCardState | ChartCardState | ApprovalCardState

export interface ProtocolState {
  lastAppliedSeq: number
  buffer: Record<number, ProtocolEvent>
  seenSeqs: number[]
  cards: CardState[]
  session: SessionStatus
  sessionTitle: string
  pendingApprovalId: string | null
  droppedDuplicates: number
  heldOutOfOrder: number
}

export function isCardEvent(event: ProtocolEvent): event is CardEvent {
  return event.op === 'start' || event.op === 'delta' || event.op === 'done'
}

export function isSessionEvent(event: ProtocolEvent): event is SessionEvent {
  return event.op === 'session'
}
