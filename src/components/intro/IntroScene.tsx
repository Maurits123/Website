'use client'

import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import {
  ANTENNA,
  BOARD_SCALE,
  IC_LOCAL,
  PCB_GLB_PATH,
  clamp01,
  easeOutCubic,
  lerp,
  smoothstep,
} from './introTimeline'

export interface IntroSyncState {
  pulseWorld: THREE.Vector3
  leaveOrigin: THREE.Vector3
  camera: THREE.Camera | null
}

interface IntroSceneProps {
  timeRef: React.MutableRefObject<number>
  syncRef: React.MutableRefObject<IntroSyncState>
  phone: boolean
  onBoardReady: () => void
}

function roundedRectCurve(
  halfW: number,
  halfD: number,
  radius: number,
  y: number
): THREE.CurvePath<THREE.Vector3> {
  const r = Math.min(radius, halfW * 0.45, halfD * 0.45)
  const path = new THREE.CurvePath<THREE.Vector3>()
  const x0 = -halfW
  const x1 = halfW
  const z0 = -halfD
  const z1 = halfD

  const line = (
    ax: number,
    az: number,
    bx: number,
    bz: number
  ) =>
    new THREE.LineCurve3(
      new THREE.Vector3(ax, y, az),
      new THREE.Vector3(bx, y, bz)
    )

  const corner = (cx: number, cz: number, a0: number, a1: number) =>
    new THREE.CatmullRomCurve3(
      Array.from({ length: 7 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / 6
        return new THREE.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)
      })
    )

  // Start on the bottom edge near the ST25DV, then travel clockwise.
  path.add(line(halfW - r, z1, -halfW + r, z1))
  path.add(corner(x0 + r, z1 - r, Math.PI / 2, Math.PI))
  path.add(line(x0, z1 - r, x0, z0 + r))
  path.add(corner(x0 + r, z0 + r, Math.PI, Math.PI * 1.5))
  path.add(line(x0 + r, z0, x1 - r, z0))
  path.add(corner(x1 - r, z0 + r, -Math.PI / 2, 0))
  path.add(line(x1, z0 + r, x1, z1 - r))
  path.add(corner(x1 - r, z1 - r, 0, Math.PI / 2))
  return path
}

function fitDistance(
  fovDeg: number,
  aspect: number,
  width: number,
  height: number,
  padding: number
): number {
  const vFov = THREE.MathUtils.degToRad(fovDeg)
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
  const distH = height / 2 / Math.tan(vFov / 2)
  const distW = width / 2 / Math.tan(hFov / 2)
  return Math.max(distH, distW) * padding
}

function StudioEnvironment() {
  const { gl, scene } = useThree()

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const envScene = new RoomEnvironment()
    const envRT = pmrem.fromScene(envScene, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.55
    return () => {
      scene.environment = null
      envRT.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  return null
}

function LoadedBoard({ onBoardReady }: { onBoardReady: () => void }) {
  const gltf = useGLTF(PCB_GLB_PATH)
  const { gl, scene, camera } = useThree()
  const framesRef = useRef(0)
  const compiledRef = useRef(false)

  const cloned = useMemo(() => {
    const clone = gltf.scene.clone(true)
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      if (mesh.geometry) mesh.geometry = mesh.geometry.clone()
      const source = mesh.material
      const cloneMat = (mat: THREE.Material) => {
        return mat.clone()
      }
      mesh.material = Array.isArray(source)
        ? source.map(cloneMat)
        : cloneMat(source)
    })
    return clone
  }, [gltf.scene])

  useEffect(() => {
    return () => {
      cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry?.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((mat) => {
          for (const value of Object.values(mat)) {
            if (value instanceof THREE.Texture) value.dispose()
          }
          mat.dispose()
        })
      })
    }
  }, [cloned])

  // Compile every material in parallel before the first draw.
  useEffect(() => {
    let timer = 0
    const resume = () => {
      compiledRef.current = true
    }
    // Wait a tick so StudioEnvironment has attached its map.
    timer = window.setTimeout(() => {
      const materials = gl.compile(scene, camera)
      const poll = () => {
        materials.forEach((material) => {
          const props = gl.properties.get(material) as { currentProgram?: { isReady: () => boolean } }
          if (!props.currentProgram || props.currentProgram.isReady()) materials.delete(material)
        })
        if (materials.size === 0) resume()
        else timer = window.setTimeout(poll, 10)
      }
      poll()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [camera, gl, scene])

  // Priority 1 takes over rendering, so nothing draws until the shaders are ready.
  useFrame(() => {
    if (!compiledRef.current) return
    gl.render(scene, camera)
    framesRef.current += 1
    if (framesRef.current === 1) onBoardReady()
  }, 1)

  return <primitive object={cloned} scale={BOARD_SCALE} />
}

function AntennaPulse({
  timeRef,
  curve,
}: {
  timeRef: React.MutableRefObject<number>
  curve: THREE.Curve<THREE.Vector3>
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uHead: { value: 0 },
          uOn: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uHead;
          uniform float uOn;
          void main() {
            float d = abs(vUv.x - uHead);
            d = min(d, 1.0 - d);
            float pulse = exp(-d * 26.0);
            float trail = exp(-d * 7.5) * 0.45;
            float glow = (pulse + trail) * uOn;
            vec3 col = vec3(1.0, 0.68, 0.18) * glow * 2.6;
            gl_FragColor = vec4(col, clamp(glow * 1.15, 0.0, 1.0));
          }
        `,
      }),
    []
  )

  const geometry = useMemo(
    () => new THREE.TubeGeometry(curve, 220, 0.016, 8, true),
    [curve]
  )

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame(() => {
    const t = timeRef.current
    const on = smoothstep(0.78, 0.95, t) * (1 - smoothstep(2.15, 2.38, t))
    material.uniforms.uOn.value = on
    material.uniforms.uHead.value = ((t - 0.82) / 1.28) % 1
    if (material.uniforms.uHead.value < 0) material.uniforms.uHead.value += 1
  })

  return <mesh geometry={geometry} material={material} />
}

function FieldRings({ timeRef }: { timeRef: React.MutableRefObject<number> }) {
  const rings = useMemo(
    () =>
      [0, 1, 2].map((i) => {
        const geo = new THREE.RingGeometry(0.18, 0.205, 64)
        const mat = new THREE.MeshBasicMaterial({
          color: i === 1 ? '#F59E0B' : '#F6C56B',
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
        return { geo, mat, delay: i * 0.22 }
      }),
    []
  )

  useEffect(() => {
    return () => {
      rings.forEach((ring) => {
        ring.geo.dispose()
        ring.mat.dispose()
      })
    }
  }, [rings])

  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, ANTENNA.y + 0.004, 0]}>
      {rings.map((ring, i) => (
        <RingMesh key={i} ring={ring} timeRef={timeRef} />
      ))}
    </group>
  )
}

function RingMesh({
  ring,
  timeRef,
}: {
  ring: {
    geo: THREE.RingGeometry
    mat: THREE.MeshBasicMaterial
    delay: number
  }
  timeRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const t = timeRef.current
    const local = t - 1.05 - ring.delay
    const active = t > 1.02 && t < 2.35
    if (!ref.current) return
    if (!active || local < 0) {
      ring.mat.opacity = 0
      return
    }
    const cycle = (local % 0.72) / 0.72
    const scale = 0.35 + cycle * 2.4
    ref.current.scale.setScalar(scale)
    ring.mat.opacity = (1 - cycle) * 0.55 * (1 - smoothstep(2.1, 2.35, t))
  })

  return <mesh ref={ref} geometry={ring.geo} material={ring.mat} />
}

function ChipLed({ timeRef }: { timeRef: React.MutableRefObject<number> }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const light = useRef<THREE.PointLight>(null)

  useFrame(() => {
    const wake = smoothstep(1.15, 1.45, timeRef.current)
    const hold = 1 - smoothstep(2.25, 2.55, timeRef.current)
    const intensity = wake * hold
    if (mat.current) {
      mat.current.emissiveIntensity = 0.2 + intensity * 4.2
      mat.current.opacity = 0.35 + intensity * 0.65
    }
    if (light.current) light.current.intensity = intensity * 1.6
  })

  return (
    <group position={[IC_LOCAL.x, IC_LOCAL.y + 0.012, IC_LOCAL.z]}>
      <mesh>
        <sphereGeometry args={[0.012, 16, 16]} />
        <meshStandardMaterial
          ref={mat}
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={0.2}
          transparent
          opacity={0.35}
        />
      </mesh>
      <pointLight ref={light} color="#F6C56B" distance={0.55} intensity={0} />
    </group>
  )
}

function CatchLight({
  timeRef,
  curve,
}: {
  timeRef: React.MutableRefObject<number>
  curve: THREE.Curve<THREE.Vector3>
}) {
  const light = useRef<THREE.PointLight>(null)
  const point = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    if (!light.current) return
    const t = timeRef.current
    const u = clamp01(t / 0.8)
    curve.getPointAt(u, point)
    light.current.position.set(point.x, point.y + 0.08, point.z)
    light.current.intensity = 1.4 + Math.sin(t * 6.0) * 0.25
  })

  return <pointLight ref={light} color="#FFD089" distance={1.4} intensity={1.4} />
}

function CameraRig({
  timeRef,
  phone,
}: {
  timeRef: React.MutableRefObject<number>
  phone: boolean
}) {
  const { camera, size, scene } = useThree()

  useFrame(() => {
    const t = timeRef.current
    const aspect = size.width / Math.max(1, size.height)
    const padding = phone ? 1.12 : 1.34
    const fit = fitDistance(34, aspect, 1.7, 1.36, padding)
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = fit * 1.6
      scene.fog.far = fit * 4
    }
    const close = phone ? 0.98 : 0.78
    const glidePolar = phone ? 0.86 : 0.72
    const glideYaw = phone ? -0.06 : -0.18

    let polar = 1.02
    let yaw = 0.34
    let dist = fit
    let lookX = 0
    let lookZ = 0.02

    if (t < 0.8) {
      const u = t / 0.8
      polar = lerp(1.08, 1.00, u)
      yaw = 0.28 + u * 0.08
      dist = fit * lerp(1.12, 1.02, easeOutCubic(u))
    } else if (t < 2.2) {
      const u = smoothstep(0.8, 2.2, t)
      polar = lerp(1.00, glidePolar, u)
      yaw = lerp(0.36, glideYaw, u)
      dist = lerp(fit * 1.02, fit * close, u)
      lookX = lerp(0, IC_LOCAL.x * (phone ? 0.18 : 0.42), u)
      lookZ = lerp(0.02, IC_LOCAL.z * (phone ? 0.12 : 0.28), u)
    } else if (t < 3.4) {
      const u = smoothstep(2.2, 3.4, t)
      polar = lerp(glidePolar, 0.88, u)
      yaw = lerp(glideYaw, 0.12, u)
      dist = lerp(fit * close, fit * 1.22, u)
      lookX = lerp(IC_LOCAL.x * (phone ? 0.18 : 0.42), 0, u)
      lookZ = lerp(IC_LOCAL.z * (phone ? 0.12 : 0.28), 0, u)
    } else {
      polar = 0.88
      yaw = 0.12
      dist = fit * 1.22
    }

    const horiz = Math.cos(polar) * dist
    camera.position.set(Math.sin(yaw) * horiz, Math.sin(polar) * dist, Math.cos(yaw) * horiz)
    camera.lookAt(lookX, 0.02, lookZ)
    camera.updateMatrixWorld()
  })

  return null
}

function BoardRig({
  timeRef,
  syncRef,
  phone,
  onBoardReady,
}: IntroSceneProps) {
  const group = useRef<THREE.Group>(null)
  const curve = useMemo(
    () => roundedRectCurve(ANTENNA.halfW, ANTENNA.halfD, 0.055, ANTENNA.y + 0.006),
    []
  )
  const pulsePoint = useMemo(() => new THREE.Vector3(), [])
  const leavePoint = useMemo(
    () => new THREE.Vector3(IC_LOCAL.x, IC_LOCAL.y + 0.01, IC_LOCAL.z),
    []
  )

  useFrame(({ camera }) => {
    const t = timeRef.current
    if (group.current) {
      const tilt = THREE.MathUtils.degToRad(-25)
      const yaw = Math.min(t, 0.8) * 0.22 + Math.max(0, t - 0.8) * 0.04
      group.current.rotation.set(tilt, yaw, 0)
      group.current.updateMatrixWorld(true)

      const head = ((t - 0.82) / 1.28) % 1
      curve.getPointAt(head < 0 ? head + 1 : head, pulsePoint)
      pulsePoint.applyMatrix4(group.current.matrixWorld)
      leavePoint.set(IC_LOCAL.x, IC_LOCAL.y + 0.01, IC_LOCAL.z)
      leavePoint.applyMatrix4(group.current.matrixWorld)
      syncRef.current.pulseWorld.copy(pulsePoint)
      syncRef.current.leaveOrigin.copy(leavePoint)
      syncRef.current.camera = camera
    }
  })

  return (
    <group ref={group}>
      <LoadedBoard onBoardReady={onBoardReady} />
      <AntennaPulse timeRef={timeRef} curve={curve} />
      <FieldRings timeRef={timeRef} />
      <ChipLed timeRef={timeRef} />
      <CatchLight timeRef={timeRef} curve={curve} />
    </group>
  )
}

function BenchFloor() {
  const fade = useMemo(() => {
    const size = 128
    const data = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const r = Math.hypot(x / (size - 1) - 0.5, y / (size - 1) - 0.5) * 2
        const v = Math.round(255 * (1 - smoothstep(0.25, 0.95, r)))
        data.fill(v, (y * size + x) * 4, (y * size + x) * 4 + 4)
      }
    }
    const texture = new THREE.DataTexture(data, size, size)
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    return texture
  }, [])

  useEffect(() => () => fade.dispose(), [fade])

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.11, 0]} receiveShadow>
      <circleGeometry args={[3.4, 64]} />
      <meshStandardMaterial
        color="#060709"
        roughness={0.95}
        metalness={0}
        envMapIntensity={0.25}
        alphaMap={fade}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}

export default function IntroScene(props: IntroSceneProps) {
  return (
    <>
      <color attach="background" args={['#07090c']} />
      <fog attach="fog" args={['#07090c', 4.5, 11]} />
      <StudioEnvironment />
      <ambientLight intensity={props.phone ? 0.3 : 0.22} />
      <directionalLight
        position={[2.4, 3.6, 2.1]}
        intensity={props.phone ? 1.7 : 1.55}
        color="#FFF4DE"
        castShadow={!props.phone}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-2.2, 1.4, -1.6]} intensity={0.35} color="#8FB4D8" />
      <BenchFloor />
      <CameraRig timeRef={props.timeRef} phone={props.phone} />
      <BoardRig {...props} />
    </>
  )
}

useGLTF.preload(PCB_GLB_PATH)
