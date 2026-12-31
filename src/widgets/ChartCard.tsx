import type { ChartCardState } from '../protocol/types'
import type { CardRenderProps } from '../registry/types'

export function ChartCard({ card, settings }: CardRenderProps<ChartCardState>) {
  const max = Math.max(1, ...card.series.map((point) => point.value), Number(settings.scaleMax) || 0)
  const showValues = settings.showValues !== false

  return (
    <figure className="chart-card">
      <figcaption>
        <h3>{card.title || '图表'}</h3>
        {card.unit ? <span className="chart-unit">单位：{card.unit}</span> : null}
      </figcaption>
      <div className="chart-bars" role="img" aria-label={`${card.title || '图表'}，共 ${card.series.length} 项`}>
        {card.series.length === 0 ? <p className="card-hint">等待数据点…</p> : null}
        {card.series.map((point) => (
          <div key={point.label} className="chart-row">
            <span className="chart-label">{point.label}</span>
            <span className="chart-track">
              <span className="chart-fill" style={{ inlineSize: `${(point.value / max) * 100}%` }} />
            </span>
            {showValues ? <span className="chart-value">{point.value}</span> : null}
          </div>
        ))}
      </div>
      <table className="visually-hidden">
        <caption>{card.title || '图表数据'}</caption>
        <thead>
          <tr>
            <th>项目</th>
            <th>数值</th>
          </tr>
        </thead>
        <tbody>
          {card.series.map((point) => (
            <tr key={point.label}>
              <td>{point.label}</td>
              <td>{point.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
