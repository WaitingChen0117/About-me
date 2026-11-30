import type { SceneId } from './types'

/** Top-level entry experience — collector box or classic studio rooms. */
export type ExperienceId = 'collector' | 'studio'

export type ExperienceMeta = {
  id: ExperienceId
  label: string
  hint: string
}

export const EXPERIENCES: ExperienceMeta[] = [
  {
    id: 'collector',
    label: '收藏盒',
    hint: '收藏盒入口',
  },
  {
    id: 'studio',
    label: '工作室',
    hint: '经典工作室入口',
  },
]

export const DEFAULT_EXPERIENCE: ExperienceId = 'collector'

const EXPERIENCE_KEY = 'about-me.experience'
const STUDIO_SCENE_KEY = 'about-me.studio-scene'

export function isExperienceId(v: string): v is ExperienceId {
  return v === 'collector' || v === 'studio'
}

export function isStudioSceneId(id: SceneId): id is 'ops-deck' | 'craft-lab' | 'skyline-terminal' {
  return id === 'ops-deck' || id === 'craft-lab' || id === 'skyline-terminal'
}

export function experienceFromScene(id: SceneId): ExperienceId {
  return id === 'collector-box' ? 'collector' : 'studio'
}

export function getExperience(id: ExperienceId): ExperienceMeta {
  return EXPERIENCES.find((e) => e.id === id) ?? EXPERIENCES[0]!
}

export function readStoredExperience(): ExperienceId | null {
  try {
    const raw = localStorage.getItem(EXPERIENCE_KEY)
    if (raw && isExperienceId(raw)) return raw
  } catch {
    /* ignore */
  }
  return null
}

export function storeExperience(id: ExperienceId): void {
  try {
    localStorage.setItem(EXPERIENCE_KEY, id)
  } catch {
    /* ignore */
  }
}

export function readStoredStudioScene(): SceneId | null {
  try {
    const raw = localStorage.getItem(STUDIO_SCENE_KEY)
    if (raw === 'ops-deck' || raw === 'craft-lab' || raw === 'skyline-terminal') {
      return raw
    }
  } catch {
    /* ignore */
  }
  return null
}

export function storeStudioScene(id: SceneId): void {
  if (!isStudioSceneId(id)) return
  try {
    localStorage.setItem(STUDIO_SCENE_KEY, id)
  } catch {
    /* ignore */
  }
}

export function initialSceneId(): SceneId {
  const experience = readStoredExperience() ?? DEFAULT_EXPERIENCE
  if (experience === 'studio') return readStoredStudioScene() ?? 'ops-deck'
  return 'collector-box'
}
