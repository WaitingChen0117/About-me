import { EXPERIENCES, type ExperienceId } from '../scenes/experience'
import './ExperienceSwitcher.css'

type Props = {
  value: ExperienceId
  onChange: (id: ExperienceId) => void
}

/** Discreet entry switch — collector box vs classic studio. */
export function ExperienceSwitcher({ value, onChange }: Props) {
  return (
    <div className="experience-switcher" role="group" aria-label="入口切换">
      <span className="experience-switcher-kicker" aria-hidden="true">
        入口
      </span>
      <div className="experience-switcher-chips">
        {EXPERIENCES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="experience-chip"
            aria-pressed={value === item.id}
            title={item.hint}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
