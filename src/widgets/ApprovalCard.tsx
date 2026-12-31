import type { ApprovalCardState } from '../protocol/types'
import type { CardRenderProps } from '../registry/types'

export function ApprovalCard({ card, settings, interactive, onApproval }: CardRenderProps<ApprovalCardState>) {
  const requireDetail = settings.requireDetail !== false

  return (
    <section className="approval-card" aria-labelledby={`${card.id}-title`}>
      <h3 id={`${card.id}-title`}>{card.title || '需要确认'}</h3>
      <p>{card.summary || '正在整理确认事项…'}</p>
      {requireDetail && card.detail ? <p className="card-hint">{card.detail}</p> : null}
      {card.decision ? (
        <p className={`decision decision-${card.decision}`} role="status">
          {card.decision === 'approved' ? '已批准，会话继续。' : '已拒绝，后续步骤已取消。'}
        </p>
      ) : (
        <div className="approval-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!interactive}
            onClick={() => onApproval?.('approved')}
          >
            批准并继续
          </button>
          <button
            type="button"
            className="btn"
            disabled={!interactive}
            onClick={() => onApproval?.('rejected')}
          >
            拒绝
          </button>
        </div>
      )}
    </section>
  )
}
