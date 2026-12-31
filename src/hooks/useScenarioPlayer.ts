import { useCallback, useEffect, useRef, useState } from 'react'
import { playScenario } from '../mock/stream'
import { getScenario, type ScenarioId } from '../mock/scenarios'
import {
  applyEvent,
  createInitialState,
  markReconnecting,
  markStreaming,
  resolveApproval,
} from '../protocol/reducer'
import type { ProtocolEvent, ProtocolState } from '../protocol/types'

export interface LogLine {
  id: string
  label: string
  detail: string
}

export function useScenarioPlayer() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('briefing')
  const [state, setState] = useState<ProtocolState>(createInitialState)
  const [log, setLog] = useState<LogLine[]>([])
  const [running, setRunning] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const approvalWaiter = useRef<((decision: 'approved' | 'rejected') => void) | null>(null)
  const logSeq = useRef(0)

  const pushLog = useCallback((label: string, detail: string) => {
    logSeq.current += 1
    setLog((current) => [...current.slice(-80), { id: String(logSeq.current), label, detail }])
  }, [])

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    approvalWaiter.current = null
    setRunning(false)
  }, [])

  const reset = useCallback(() => {
    stop()
    setState(createInitialState())
    setLog([])
  }, [stop])

  const play = useCallback(
    async (id: ScenarioId = scenarioId) => {
      stop()
      const scenario = getScenario(id)
      const controller = new AbortController()
      abortRef.current = controller
      setScenarioId(id)
      setState(createInitialState())
      setLog([])
      setRunning(true)
      pushLog('play', scenario.title)

      try {
        for await (const signal of playScenario(scenario, {
          delayMs: 260,
          signal: controller.signal,
          waitForApproval: (cardId) =>
            new Promise((resolve) => {
              pushLog('pause', `等待审批 ${cardId}`)
              approvalWaiter.current = resolve
            }),
        })) {
          if (controller.signal.aborted) break
          if (signal.type === 'disconnect') {
            setState((current) => markReconnecting(current))
            pushLog('transport', '连接中断')
            continue
          }
          if (signal.type === 'reconnect') {
            setState((current) => markStreaming(current))
            pushLog('transport', '已重连，开始重放')
            continue
          }
          if (signal.type === 'await-approval') {
            pushLog('approval', signal.cardId)
            continue
          }
          const event: ProtocolEvent = signal.event
          setState((current) => applyEvent(current, event))
          pushLog(`seq ${event.seq}`, JSON.stringify(event))
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          pushLog('error', error instanceof Error ? error.message : 'unknown')
        }
      } finally {
        if (!controller.signal.aborted) setRunning(false)
      }
    },
    [pushLog, scenarioId, stop],
  )

  const decide = useCallback(
    (cardId: string, decision: 'approved' | 'rejected') => {
      setState((current) => resolveApproval(current, cardId, decision))
      pushLog('decision', `${cardId} → ${decision}`)
      approvalWaiter.current?.(decision)
      approvalWaiter.current = null
    },
    [pushLog],
  )

  useEffect(() => () => stop(), [stop])

  return {
    scenarioId,
    setScenarioId,
    state,
    log,
    running,
    play,
    reset,
    decide,
  }
}
