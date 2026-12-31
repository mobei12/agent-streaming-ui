import { useMemo, useState } from 'react'
import { PropsPanel } from './components/PropsPanel'
import { ThemeControl } from './components/ThemeControl'
import { useScenarioPlayer } from './hooks/useScenarioPlayer'
import { scenarios, type ScenarioId } from './mock/scenarios'
import { isCardInteractive } from './protocol/reducer'
import type { CardKind, CardState } from './protocol/types'
import { createSettingsState, getManifest, listManifests } from './registry/registry'
import type { WidgetSettings } from './registry/types'

type MobilePane = 'stage' | 'protocol' | 'widgets'

function CardView({
  card,
  settings,
  onApproval,
}: {
  card: CardState
  settings: WidgetSettings
  onApproval: (cardId: string, decision: 'approved' | 'rejected') => void
}) {
  const manifest = getManifest(card.kind)
  const Renderer = manifest.render
  const interactive = isCardInteractive(card)

  return (
    <article
      className={`stream-card status-${card.status}`}
      data-kind={card.kind}
      data-status={card.status}
      data-card-id={card.id}
      inert={!interactive ? true : undefined}
    >
      <header className="card-meta">
        <span className="kind-pill">{manifest.title}</span>
        <span className="status-pill">{card.status === 'generating' ? '生成中' : '已完成'}</span>
      </header>
      <Renderer
        card={card}
        settings={settings}
        interactive={interactive}
        onApproval={(decision) => onApproval(card.id, decision)}
      />
    </article>
  )
}

export function App() {
  const player = useScenarioPlayer()
  const [selectedKind, setSelectedKind] = useState<CardKind>('text')
  const [settingsByKind, setSettingsByKind] = useState(createSettingsState)
  const [pane, setPane] = useState<MobilePane>('stage')
  const scenario = scenarios.find((item) => item.id === player.scenarioId) ?? scenarios[0]
  const manifests = listManifests()
  const selectedManifest = getManifest(selectedKind)

  const statusLabel = useMemo(() => {
    switch (player.state.session) {
      case 'streaming':
        return '接收中'
      case 'paused':
        return '等待审批'
      case 'reconnecting':
        return '重连中'
      case 'done':
        return '已结束'
      default:
        return '待命'
    }
  }, [player.state.session])

  const start = (id: ScenarioId) => {
    setPane('stage')
    void player.play(id)
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#stage">
        跳到演示舞台
      </a>
      <header className="topbar">
        <div className="brand">
          <p className="eyebrow">Generative UI demo</p>
          <h1>Cardstream</h1>
        </div>
        <p className="lede">声明式协议驱动的流式 Agent 卡片。本地模拟事件，不含真实模型调用。</p>
        <div className="topbar-actions">
          <span className={`session-chip session-${player.state.session}`} data-testid="session-status">
            {statusLabel}
          </span>
          <ThemeControl />
        </div>
      </header>

      <nav className="mobile-tabs" aria-label="面板切换">
        {(
          [
            ['stage', '舞台'],
            ['protocol', '协议'],
            ['widgets', '组件'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={pane === id ? 'is-active' : ''}
            aria-pressed={pane === id}
            onClick={() => setPane(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="workspace">
        <aside className={`panel pane-protocol${pane === 'protocol' ? ' is-open' : ''}`}>
          <h2>脚本会话</h2>
          <ul className="scenario-list">
            {scenarios.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={item.id === player.scenarioId ? 'scenario is-active' : 'scenario'}
                  data-testid={`scenario-${item.id}`}
                  onClick={() => start(item.id)}
                >
                  <strong>{item.title}</strong>
                  <span>{item.summary}</span>
                </button>
              </li>
            ))}
          </ul>
          <dl className="stats">
            <div>
              <dt>已提交序号</dt>
              <dd data-testid="last-seq">{player.state.lastAppliedSeq}</dd>
            </div>
            <div>
              <dt>丢弃重复</dt>
              <dd data-testid="dup-count">{player.state.droppedDuplicates}</dd>
            </div>
            <div>
              <dt>乱序暂存</dt>
              <dd data-testid="ooo-count">{player.state.heldOutOfOrder}</dd>
            </div>
          </dl>
          <h2>事件日志</h2>
          <ol className="event-log" data-testid="event-log">
            {player.log.length === 0 ? <li className="muted">播放会话后，这里会列出协议帧。</li> : null}
            {player.log.map((line) => (
              <li key={line.id}>
                <strong>{line.label}</strong>
                <code>{line.detail}</code>
              </li>
            ))}
          </ol>
        </aside>

        <main id="stage" className={`stage pane-stage${pane === 'stage' ? ' is-open' : ''}`}>
          <div className="stage-toolbar">
            <div>
              <p className="eyebrow">当前脚本</p>
              <h2>{scenario.title}</h2>
            </div>
            <div className="toolbar-actions">
              <button
                type="button"
                className="btn primary"
                data-testid="play-scenario"
                onClick={() => start(player.scenarioId)}
              >
                {player.running ? '重新播放' : '播放会话'}
              </button>
              <button type="button" className="btn" data-testid="reset-scenario" onClick={player.reset}>
                清空
              </button>
            </div>
          </div>

          <section className="thread" aria-live="polite" aria-relevant="additions">
            <div className="bubble user">
              <p>{scenario.prompt}</p>
            </div>
            {player.state.cards.map((card) => (
              <CardView
                key={card.id}
                card={card}
                settings={settingsByKind[card.kind]}
                onApproval={player.decide}
              />
            ))}
            {player.state.session === 'idle' ? (
              <p className="empty-stage">选择脚本并播放会话。卡片会按 start / delta / done 逐步出现。</p>
            ) : null}
            {player.state.session === 'reconnecting' ? (
              <p className="banner" role="status">
                连接中断，正在重放未确认事件…
              </p>
            ) : null}
            {player.state.session === 'paused' ? (
              <p className="banner" role="status">
                流程已暂停，等待你在审批卡片上做出决定。
              </p>
            ) : null}
          </section>
        </main>

        <aside className={`panel pane-widgets${pane === 'widgets' ? ' is-open' : ''}`}>
          <h2>Widget Manifest</h2>
          <ul className="manifest-list">
            {manifests.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={item.kind === selectedKind ? 'manifest is-active' : 'manifest'}
                  onClick={() => setSelectedKind(item.kind)}
                >
                  <strong>{item.title}</strong>
                  <span>
                    {item.id} · v{item.version}
                  </span>
                  <em>{item.description}</em>
                </button>
              </li>
            ))}
          </ul>
          <h2>属性面板</h2>
          <p className="muted">由表单 schema 自动生成，修改后立即作用到对应卡片。</p>
          <PropsPanel
            schema={selectedManifest.settingsSchema}
            values={settingsByKind[selectedKind]}
            onChange={(next) => setSettingsByKind((current) => ({ ...current, [selectedKind]: next }))}
          />
        </aside>
      </div>
    </div>
  )
}
