import type * as THREE from 'three'

/** Collector-box part pose — applied each frame after idle / clip update. */
export type CollectorPose = {
  headTiltX: number
  headTiltY: number
  leftArmRaise: number
  rightArmRaise: number
  leftFootLift: number
  rightFootLift: number
}

/** Live head / hand anchors so the box can attach the cup and laptop. */
export type CollectorHandles = {
  head: THREE.Object3D | null
  handL: THREE.Object3D | null
  handR: THREE.Object3D | null
}
