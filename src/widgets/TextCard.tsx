import { renderMarkdown } from '../lib/markdown'
import type { CardRenderProps } from '../registry/types'
import type { TextCardState } from '../protocol/types'

export function TextCard({ card, settings, interactive }: CardRenderProps<TextCardState>) {
  const showCursor = settings.showCursor !== false && card.status === 'generating'
  const compact = settings.density === 'compact'

  return (
    <div className={`text-card${compact ? ' is-compact' : ''}`} data-interactive={interactive}>
      {card.title ? <h3>{card.title}</h3> : null}
      <div
        className="markdown"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(card.markdown || (card.status === 'generating' ? ' ' : '')) }}
      />
      {showCursor ? <span className="stream-cursor" aria-hidden="true" /> : null}
    </div>
  )
}
