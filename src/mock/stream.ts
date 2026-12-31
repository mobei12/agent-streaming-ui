import type { ProtocolEvent } from '../protocol/types'
import type { Scenario } from './scenarios'

export type TransportSignal =
  | { type: 'event'; event: ProtocolEvent }
  | { type: 'disconnect' }
  | { type: 'reconnect' }
  | { type: 'await-approval'; cardId: string }

export interface StreamOptions {
  delayMs?: number
  signal?: AbortSignal
  waitForApproval?: (cardId: string) => Promise<'approved' | 'rejected'>
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function approvalCardId(event: ProtocolEvent): string | null {
  if (event.op === 'done' && 'id' in event) {
    return event.id
  }
  return null
}

export async function* playScenario(
  scenario: Scenario,
  options: StreamOptions = {},
): AsyncGenerator<TransportSignal> {
  const delayMs = options.delayMs ?? 280
  let queue = [...scenario.events]
  let index = 0
  let disconnected = false

  while (index < queue.length) {
    if (options.signal?.aborted) return
    const event = queue[index]

    if (scenario.simulateReconnect && !disconnected && event.seq === 6) {
      yield { type: 'disconnect' }
      await sleep(Math.max(delayMs * 3, 700), options.signal)
      yield { type: 'reconnect' }
      disconnected = true

      const replayFrom = 4
      const replay = queue.filter((item) => item.seq >= replayFrom && item.seq <= 6)
      const rest = queue.filter((item) => item.seq > 6)
      const shuffled = [...rest]
      if (shuffled.length >= 3) {
        const [a, b, c, ...tail] = shuffled
        queue = [...replay, b, a, c, ...tail]
      } else {
        queue = [...replay, ...shuffled]
      }
      index = 0
      continue
    }

    yield { type: 'event', event }
    index += 1

    if (event.op === 'done') {
      const started = queue.find((item) => item.op === 'start' && 'id' in item && item.id === event.id)
      if (started && started.op === 'start' && started.kind === 'approval') {
        const cardId = approvalCardId(event)
        if (cardId && options.waitForApproval) {
          const decisionPromise = options.waitForApproval(cardId)
          yield { type: 'await-approval', cardId }
          const decision = await decisionPromise
          if (decision === 'rejected') {
            queue = [...queue.slice(0, index), ...scenario.rejectTail]
          }
        }
      }
    }

    await sleep(delayMs, options.signal)
  }
}
