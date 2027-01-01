import { getAvailableYears } from '../data/tahun'

export default function TahunSwitcher({ tahun, onChange, label = 'Tahun IPL' }) {
  return (
    <div className="inline-flex items-center gap-2">
      {label && (
        <span className="font-body text-xs font-semibold text-slate-dark/50">{label}</span>
      )}
      <div className="inline-flex items-center bg-white border-2 border-slate-dark rounded-full p-0.5 shadow-hard-sm">
        {getAvailableYears().map((year) => {
          const active = year === tahun
          return (
            <button
              key={year}
              type="button"
              onClick={() => onChange(year)}
              aria-pressed={active}
              className={`
                px-3 py-1 rounded-full font-heading font-bold text-xs transition-all
                ${active ? 'bg-violet text-white' : 'text-slate-dark/50 hover:text-slate-dark'}
              `}
            >
              {year}
            </button>
          )
        })}
      </div>
    </div>
  )
}
