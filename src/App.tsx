import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AvatarChat } from './components/AvatarChat'
import { ExperienceSwitcher } from './components/ExperienceSwitcher'
import { OperatorSwitcher } from './components/OperatorSwitcher'
import { PaletteSwitcher } from './components/PaletteSwitcher'
import { SectionPanel } from './components/SectionPanel'
import type { SectionId } from './content/sections'
import {
  DEFAULT_OPERATOR_LOOK,
  readStoredOperatorLook,
  storeOperatorLook,
  type OperatorLookId,
} from './scenes/ops-deck/operatorLooks'
import {
  DEFAULT_EXPERIENCE,
  experienceFromScene,
  initialSceneId,
  readStoredExperience,
  readStoredStudioScene,
  storeExperience,
  storeStudioScene,
  type ExperienceId,
} from './scenes/experience'
import { getScene, studioScenes } from './scenes/registry'
import type { CameraCommand, SceneId, ThemeMode } from './scenes/types'
import {
  DEFAULT_PALETTE_ID,
  getPalette,
  readStoredPaletteId,
  storePaletteId,
} from './themes/palettes'
import './styles/global.css'

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  return reduced
}

export default function App() {
  const [sceneId, setSceneId] = useState<SceneId>(() => initialSceneId())
  const [experience, setExperience] = useState<ExperienceId>(
    () => readStoredExperience() ?? DEFAULT_EXPERIENCE,
  )
  const [theme, setTheme] = useState<ThemeMode>(
    () => readStoredPaletteId() ?? DEFAULT_PALETTE_ID,
  )
  const [operatorLook, setOperatorLook] = useState<OperatorLookId>(
    () => readStoredOperatorLook() ?? DEFAULT_OPERATOR_LOOK,
  )
  const [activeSection, setActiveSection] = useState<SectionId | null>(null)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [operatorTarget, setOperatorTarget] = useState<SectionId | null>(null)
  const [operatorTicket, setOperatorTicket] = useState(0)
  const [hintVisible, setHintVisible] = useState(true)
  const [focusId, setFocusId] = useState<SectionId | null>(null)
  const [cameraCommand, setCameraCommand] = useState<CameraCommand>({
    ticket: 0,
    focusId: null,
  })
  const pendingOpen = useRef<SectionId | null>(null)
  const focusing = useRef(false)
  /** Keeps orbit locked for the whole focus / home fly (incl. return after panel close). */
  const [flyLock, setFlyLock] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const preset = getPalette(theme)
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.setAttribute('data-family', preset.family)
    document.documentElement.setAttribute('data-scene', sceneId)
    storePaletteId(theme)
  }, [theme, sceneId])

  useEffect(() => {
    storeOperatorLook(operatorLook)
  }, [operatorLook])

  useEffect(() => {
    storeExperience(experience)
  }, [experience])

  const scene = getScene(sceneId)
  const Scene = scene.Component
  const palette = getPalette(theme)

  const sceneChipLabel = (id: SceneId) => {
    if (id === 'collector-box') return '收藏盒'
    if (id === 'ops-deck') return 'A · 工作室'
    if (id === 'craft-lab') return 'B · 工坊'
    return 'C · 终端'
  }

  const loadingLabel =
    sceneId === 'collector-box'
      ? '加载收藏盒…'
      : sceneId === 'craft-lab'
        ? '加载工坊…'
        : sceneId === 'skyline-terminal'
          ? '加载终端…'
          : '加载工作室…'

  const hintLabel =
    sceneId === 'collector-box'
      ? '拖拽旋转盒子 · 点击标签切换面 · 背面查看作品 · 右侧进入工作室'
      : sceneId === 'craft-lab'
        ? '拖拽环视 · 点物件或铭牌开板块 · 派遣助手 · 副屏提问'
        : sceneId === 'skyline-terminal'
          ? '拖拽环视 · 点物件或铭牌开板块 · 派遣助手 · 对话球提问'
          : '拖拽环视 · 点物件或铭牌开板块 · 派遣助手 · 桌面分身提问'

  const issueCamera = useCallback((nextFocus: SectionId | null) => {
    setFlyLock(true)
    setCameraCommand((c) => ({ ticket: c.ticket + 1, focusId: nextFocus }))
  }, [])

  /** Unified entry: legend / rail / 3D / labels / avatar cite → focus then panel. */
  const focusThenOpen = useCallback(
    (id: SectionId) => {
      setHintVisible(false)
      if (activeSection === id && focusId === id) return

      if (reducedMotion) {
        pendingOpen.current = null
        focusing.current = false
        setFocusId(id)
        setActiveSection(id)
        issueCamera(id)
        return
      }

      pendingOpen.current = id
      focusing.current = true
      setFocusId(id)
      // Keep existing panel closed until arrive (switch target mid-flight ok)
      if (activeSection && activeSection !== id) {
        setActiveSection(null)
      }
      issueCamera(id)
    },
    [activeSection, focusId, issueCamera, reducedMotion],
  )

  const onCameraArrive = useCallback(() => {
    setFlyLock(false)
    if (!focusing.current && !pendingOpen.current) return
    const id = pendingOpen.current
    pendingOpen.current = null
    focusing.current = false
    if (id) setActiveSection(id)
  }, [])

  const cameraHome = useCallback(() => {
    pendingOpen.current = null
    focusing.current = false
    setFocusId(null)
    issueCamera(null)
  }, [issueCamera])

  const closeSection = useCallback(() => {
    setActiveSection(null)
    // Return to idle exploration — restore control hint when still relevant.
    setHintVisible(true)
    cameraHome()
  }, [cameraHome])

  const setAvatar = useCallback(
    (open: boolean) => {
      setAvatarOpen(open)
      // Closing AI must not permanently hide the bottom hint while idle.
      if (!open && !activeSection && !focusId && !focusing.current) {
        setHintVisible(true)
      }
    },
    [activeSection, focusId],
  )

  const toggleAvatar = useCallback(() => {
    setAvatar(!avatarOpen)
  }, [avatarOpen, setAvatar])

  // Esc while focusing (before panel) cancels fly + homes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (activeSection) return // SectionPanel owns Esc when open
      if (focusId || focusing.current) {
        e.preventDefault()
        setHintVisible(true)
        cameraHome()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeSection, focusId, cameraHome])

  /** Immediate open — only for paths that already completed focus (legacy alias). */
  const openSection = useCallback(
    (id: SectionId) => {
      focusThenOpen(id)
    },
    [focusThenOpen],
  )

  const sendOperator = useCallback((id: SectionId) => {
    setHintVisible(false)
    setOperatorTarget(id)
    setOperatorTicket((n) => n + 1)
  }, [])

  const onOperatorArrive = useCallback(
    (id: SectionId) => {
      focusThenOpen(id)
    },
    [focusThenOpen],
  )

  const switchScene = useCallback(
    (id: SceneId) => {
      const nextExperience = experienceFromScene(id)
      setExperience(nextExperience)
      if (id !== 'collector-box') storeStudioScene(id)
      if (id === sceneId) return
      setSceneId(id)
      setOperatorTarget(null)
      setOperatorTicket(0)
      setHintVisible(true)
      setActiveSection(null)
      setAvatarOpen(false)
      pendingOpen.current = null
      focusing.current = false
      setFlyLock(false)
      setFocusId(null)
      setCameraCommand({ ticket: 0, focusId: null })
    },
    [sceneId],
  )

  const switchExperience = useCallback(
    (id: ExperienceId) => {
      if (id === 'collector') {
        switchScene('collector-box')
        return
      }
      switchScene(readStoredStudioScene() ?? 'ops-deck')
    },
    [switchScene],
  )

  return (
    <div className="app-shell" data-scene={sceneId} data-theme={theme} data-family={palette.family}>
      <header className="top-bar">
        <div className="brand-block">
          <div className="brand-name">Waiting Chen</div>
          <div className="brand-tag">Senior Frontend · Product UI · Agent systems</div>
        </div>
        <div className="top-actions">
          <ExperienceSwitcher value={experience} onChange={switchExperience} />
          {experience === 'studio' ? (
            <div className="scene-switch" role="group" aria-label="场景切换">
              {studioScenes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="chip-btn scene-chip"
                  aria-pressed={sceneId === s.id}
                  title={s.description}
                  onClick={() => switchScene(s.id)}
                >
                  {sceneChipLabel(s.id)}
                </button>
              ))}
            </div>
          ) : null}
          <PaletteSwitcher value={theme} onChange={setTheme} />
          <OperatorSwitcher value={operatorLook} onChange={setOperatorLook} />
          <button
            type="button"
            className="chip-btn"
            aria-pressed={avatarOpen}
            onClick={toggleAvatar}
          >
            AI 分身
          </button>
        </div>
      </header>

      <main className="scene-stage">
        <Suspense
          fallback={
            <div className="scene-loading">{loadingLabel}</div>
          }
        >
          <Scene
            theme={theme}
            activeSection={activeSection}
            onOpenSection={openSection}
            onFocusThenOpen={focusThenOpen}
            onSendOperator={sendOperator}
            avatarOpen={avatarOpen}
            onToggleAvatar={toggleAvatar}
            operatorTarget={operatorTarget}
            operatorTicket={operatorTicket}
            onOperatorArrive={onOperatorArrive}
            focusId={focusId}
            cameraCommand={cameraCommand}
            onCameraArrive={onCameraArrive}
            flyLock={flyLock}
            labelsAway={Boolean(activeSection)}
            onSwitchScene={switchScene}
            operatorLook={operatorLook}
          />
        </Suspense>
        {hintVisible ? <div className="hint-toast">{hintLabel}</div> : null}
      </main>

      {activeSection ? (
        <SectionPanel sectionId={activeSection} onClose={closeSection} />
      ) : null}

      <AvatarChat
        open={avatarOpen}
        onClose={() => setAvatar(false)}
        onOpenSection={focusThenOpen}
      />
    </div>
  )
}
