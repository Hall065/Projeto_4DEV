import { Layers, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CAMPUS_BLOCKS, type CampusBlockId } from '../../constants/campusBlocks'
import type { CampusBlockStats } from '../../utils/campusBlockStats'
import type { CampusPersonLocation } from '../../types/campusPeople'
import { CAMPUS_PERSON_ROLE_COLORS } from '../../types/campusPeople'
import type { CampusTicketMarker } from '../../types/campusTickets'
import { ticketMarkerColor } from '../../utils/campusTicketMarkers'
import {
  applyBlockFloorVisibility,
  defaultFloorForBlock,
  resolveFloorLevelFromPosition,
  resolveRoomFloorLevel,
  tagBlockFloorLevels,
} from '../../utils/campusFloorLevels'
import { loadCampusRoomsCatalog } from '../../utils/campusRoomsCatalog'
import i18n from '../../i18n'
import { CampusMapBlockPanel } from './CampusMapBlockPanel'
import { CampusMapPeopleLegend, CampusMapPeoplePanel } from './CampusMapPeoplePanel'
import { CampusMapTicketsLegend, CampusMapTicketsPanel } from './CampusMapTicketsPanel'
import {
  buildBlockPinMarkers,
  disposePinMarkerGroup,
  type PinMarkerBlock,
} from './campusPinMarker3d'
import {
  cloneCampusBlock,
  loadCachedCampusBlocks,
  loadCachedCampusContextLayers,
} from '../../utils/campusMap3DCache'

const DIMMED_OPACITY = 0.35
const FULL_OPACITY = 1
/** Opacidade mínima do “x-ray” de proximidade — evita sumir o modelo de perto. */
const MIN_XRAY_OPACITY = 0.62
/** Intensidade máxima do x-ray (1 = efeito cheio até MIN_XRAY_OPACITY). */
const XRAY_STRENGTH_CAP = 0.55
/** Quanto menor, mais zoom na visao inicial (0.4 ≈ campus bem presente na tela). */
const DEFAULT_CAMERA_ZOOM = 0.4
const DEFAULT_CAMERA_DIRECTION = new THREE.Vector3(0.92, 0.44, 0.78).normalize()

function computeCampusFitDistance(maxDim: number, fovDeg: number, aspect = 1): number {
  const fovRad = (fovDeg * Math.PI) / 180
  const half = maxDim / 2
  const verticalFit = half / Math.tan(fovRad / 2)
  const horizontalFov = 2 * Math.atan(Math.tan(fovRad / 2) * Math.max(aspect, 0.2))
  const horizontalFit = half / Math.tan(horizontalFov / 2)
  // Distancia minima que ainda enquadra o campus (sem cortar) → usa o maior fit.
  return Math.max(verticalFit, horizontalFit) * DEFAULT_CAMERA_ZOOM
}

function applyDefaultCampusView(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  center: THREE.Vector3,
  distance: number,
) {
  controls.target.copy(center)
  camera.position.copy(center).add(DEFAULT_CAMERA_DIRECTION.clone().multiplyScalar(distance))
  controls.update()
}

interface BlockGroup {
  id: CampusBlockId
  group: THREE.Group
  floors: number[]
}

type FloorByBlock = Partial<Record<CampusBlockId, number>>

interface MeshOpacityTarget {
  mesh: THREE.Mesh
  blockId: CampusBlockId
  center: THREE.Vector3
  radius: number
}

function applyMeshOpacity(mesh: THREE.Mesh, opacity: number) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  for (const material of materials) {
    material.opacity = opacity
    material.transparent = opacity < 0.99
    material.depthWrite = opacity >= 0.92
    material.needsUpdate = true
  }
}

function collectMeshTargets(blocks: BlockGroup[]): MeshOpacityTarget[] {
  const targets: MeshOpacityTarget[] = []
  for (const block of blocks) {
    const box = new THREE.Box3().setFromObject(block.group)
    const center = box.getCenter(new THREE.Vector3())
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const radius = Math.max(sphere.radius, 1)

    block.group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      targets.push({
        mesh: child,
        blockId: block.id,
        center,
        radius,
      })
    })
  }
  return targets
}

function updateProximityOpacity(
  camera: THREE.PerspectiveCamera,
  lookTarget: THREE.Vector3,
  meshTargets: MeshOpacityTarget[],
  selectedBlockId: CampusBlockId | null,
  campusRadius: number,
) {
  const cameraToTarget = camera.position.distanceTo(lookTarget)
  // Só começa a suavizar bem mais perto; evita “fantasma” no zoom médio.
  const fadeStart = campusRadius * 0.32
  const fadeEnd = campusRadius * 0.08
  const zoomFactor = 1 - THREE.MathUtils.smoothstep(cameraToTarget, fadeEnd, fadeStart)

  const viewDir = new THREE.Vector3().subVectors(lookTarget, camera.position)
  const viewLength = viewDir.length()
  if (viewLength < 0.001) return
  viewDir.divideScalar(viewLength)

  const toCenter = new THREE.Vector3()
  const lateral = new THREE.Vector3()

  for (const { mesh, blockId, center, radius } of meshTargets) {
    const selectionOpacity =
      selectedBlockId === null || blockId === selectedBlockId ? FULL_OPACITY : DIMMED_OPACITY

    if (zoomFactor <= 0.001) {
      applyMeshOpacity(mesh, selectionOpacity)
      continue
    }

    toCenter.subVectors(center, camera.position)
    const distToMesh = toCenter.length()
    const distAlongView = toCenter.dot(viewDir)
    const lateralDistance = lateral.copy(toCenter).addScaledVector(viewDir, -distAlongView).length()

    const isObstructing =
      distAlongView > 0 &&
      distAlongView < cameraToTarget + radius * 0.5 &&
      lateralDistance < radius * 2.2

    const proximityFactor = 1 - THREE.MathUtils.smoothstep(distToMesh, fadeEnd, fadeStart)
    const obstructionWeight = isObstructing ? 0.85 : proximityFactor * 0.35
    const xrayStrength = Math.min(
      XRAY_STRENGTH_CAP,
      zoomFactor * Math.max(proximityFactor, obstructionWeight),
    )

    const xrayOpacity = THREE.MathUtils.lerp(FULL_OPACITY, MIN_XRAY_OPACITY, xrayStrength)
    applyMeshOpacity(mesh, selectionOpacity * xrayOpacity)
  }
}

function findBlockId(object: THREE.Object3D | null): CampusBlockId | null {
  let current: THREE.Object3D | null = object
  while (current) {
    if (current.userData.blockId) return current.userData.blockId as CampusBlockId
    current = current.parent
  }
  return null
}

function findMarkerId(object: THREE.Object3D | null): string | null {
  let current: THREE.Object3D | null = object
  while (current) {
    if (current.userData.markerId) return current.userData.markerId as string
    current = current.parent
  }
  return null
}

export interface CampusMap3DViewerProps {
  blockStats?: Record<CampusBlockId, CampusBlockStats>
  people?: CampusPersonLocation[]
  ticketMarkers?: CampusTicketMarker[]
  selectedBlockId?: CampusBlockId | null
  selectedPersonId?: string | null
  selectedTicketId?: string | null
  /** When set, only these blocks stay visible (others are hidden). */
  visibleBlockIds?: CampusBlockId[] | null
  /** Bump to re-run room zoom for the same selectedTicketId. */
  focusKey?: number
  onSelectBlock?: (blockId: CampusBlockId | null) => void
  onSelectPerson?: (personId: string | null) => void
  onSelectTicket?: (ticketId: string | null) => void
  className?: string
  minHeight?: string
  compact?: boolean
  showPanel?: boolean
  showToolbar?: boolean
}

export function CampusMap3DViewer({
  blockStats,
  people,
  ticketMarkers,
  selectedBlockId = null,
  selectedPersonId = null,
  selectedTicketId = null,
  visibleBlockIds = null,
  focusKey = 0,
  onSelectBlock,
  onSelectPerson,
  onSelectTicket,
  className = '',
  minHeight = '320px',
  compact = false,
  showPanel = true,
  showToolbar = true,
}: CampusMap3DViewerProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const blocksRef = useRef<BlockGroup[]>([])
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const campusCenterRef = useRef(new THREE.Vector3())
  const campusDistanceRef = useRef(40)
  const campusRadiusRef = useRef(40)
  const campusMaxDimRef = useRef(40)
  const immersive = className.includes('rounded-none')
  const floorByBlockRef = useRef<FloorByBlock>({})
  const selectedBlockRef = useRef<CampusBlockId | null>(null)
  const selectedPersonRef = useRef<string | null>(null)
  const selectedTicketRef = useRef<string | null>(null)
  const peopleRef = useRef<CampusPersonLocation[]>(people ?? [])
  const ticketMarkersRef = useRef<CampusTicketMarker[]>(ticketMarkers ?? [])
  const markersGroupRef = useRef<THREE.Group | null>(null)
  const mapReadyRef = useRef(false)
  const markerRadiusRef = useRef(10)
  const sceneRefForMarkers = useRef<THREE.Scene | null>(null)
  const raycasterRef = useRef(new THREE.Raycaster())
  const pointerRef = useRef(new THREE.Vector2())
  const animationRef = useRef<number | null>(null)

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadedBlocks, setLoadedBlocks] = useState<CampusBlockId[]>([])
  const [internalSelected, setInternalSelected] = useState<CampusBlockId | null>(selectedBlockId)
  const [floorByBlock, setFloorByBlock] = useState<FloorByBlock>({})
  const [floorsByBlock, setFloorsByBlock] = useState<Partial<Record<CampusBlockId, number[]>>>({})

  const activeBlockId = onSelectBlock ? selectedBlockId : internalSelected
  const floorControlBlockId =
    activeBlockId && (floorsByBlock[activeBlockId]?.length ?? 0) > 1
      ? activeBlockId
      : visibleBlockIds?.length === 1 && (floorsByBlock[visibleBlockIds[0]]?.length ?? 0) > 1
        ? visibleBlockIds[0]
        : null
  const floorControlFloors = floorControlBlockId ? floorsByBlock[floorControlBlockId] ?? [] : []
  const activeFloorLevel = floorControlBlockId
    ? (floorByBlock[floorControlBlockId] ?? defaultFloorForBlock(floorControlFloors))
    : null

  const setSelectedBlock = useCallback(
    (blockId: CampusBlockId | null) => {
      selectedBlockRef.current = blockId
      if (onSelectBlock) onSelectBlock(blockId)
      else setInternalSelected(blockId)
    },
    [onSelectBlock],
  )

  const setSelectedPerson = useCallback(
    (personId: string | null) => {
      selectedPersonRef.current = personId
      onSelectPerson?.(personId)
    },
    [onSelectPerson],
  )

  const setSelectedTicket = useCallback(
    (ticketId: string | null) => {
      selectedTicketRef.current = ticketId
      onSelectTicket?.(ticketId)
    },
    [onSelectTicket],
  )

  const markerVisibleOnFloor = useCallback(
    (blockId: CampusBlockId, campusRoomId?: string | null, position?: { x: number; y: number; z: number }) => {
      const floors = blocksRef.current.find((block) => block.id === blockId)?.floors ?? []
      if (floors.length <= 1) return true
      const active = floorByBlockRef.current[blockId] ?? defaultFloorForBlock(floors)
      const level =
        resolveRoomFloorLevel(campusRoomId) ?? resolveFloorLevelFromPosition(blockId, position ?? null)
      if (level === null) return true
      return level === active
    },
    [],
  )

  const syncMapMarkers = useCallback(() => {
    const scene = sceneRefForMarkers.current
    if (!scene || !mapReadyRef.current) return

    if (markersGroupRef.current) {
      scene.remove(markersGroupRef.current)
      disposePinMarkerGroup(markersGroupRef.current)
      markersGroupRef.current = null
    }

    const pinBlocks = blocksRef.current.filter((block) => block.group.visible) as PinMarkerBlock[]
    const scale = markerRadiusRef.current
    const visibleBlockSet = new Set(pinBlocks.map((block) => block.id))

    if (peopleRef.current.length > 0) {
      markersGroupRef.current = buildBlockPinMarkers(
        peopleRef.current.filter(
          (person) =>
            visibleBlockSet.has(person.blockId) &&
            markerVisibleOnFloor(person.blockId, undefined, person.position),
        ),
        pinBlocks,
        scale,
        (person) => CAMPUS_PERSON_ROLE_COLORS[person.role],
      )
    } else if (ticketMarkersRef.current.length > 0) {
      markersGroupRef.current = buildBlockPinMarkers(
        ticketMarkersRef.current.filter(
          (marker) =>
            visibleBlockSet.has(marker.blockId) &&
            markerVisibleOnFloor(marker.blockId, marker.campusRoomId, marker.position),
        ),
        pinBlocks,
        scale,
        (marker) => ticketMarkerColor(marker),
      )
    }

    if (markersGroupRef.current) {
      scene.add(markersGroupRef.current)
    }
  }, [markerVisibleOnFloor])

  const focusBlock = useCallback((blockId: CampusBlockId | null) => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return

    if (!blockId) {
      controls.minDistance = Math.max(campusRadiusRef.current * 0.08, 3)
      applyDefaultCampusView(camera, controls, campusCenterRef.current, campusDistanceRef.current)
      return
    }

    const block = blocksRef.current.find((entry) => entry.id === blockId)
    if (!block || !block.group.visible) return

    const box = new THREE.Box3().setFromObject(block.group)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const radius = Math.max(size.x, size.y, size.z) * 1.4

    controls.minDistance = Math.max(radius * 0.12, 3)
    controls.target.copy(center)
    camera.position.set(center.x + radius, center.y + radius * 0.65, center.z + radius)
    controls.update()
  }, [])

  const setBlockFloor = useCallback(
    (blockId: CampusBlockId, level: number, opts?: { focus?: boolean }) => {
      const block = blocksRef.current.find((entry) => entry.id === blockId)
      if (!block || block.floors.length === 0) return
      if (!block.floors.includes(level)) return

      if (floorByBlockRef.current[blockId] !== level) {
        floorByBlockRef.current = { ...floorByBlockRef.current, [blockId]: level }
        applyBlockFloorVisibility(block.group, level)
        setFloorByBlock({ ...floorByBlockRef.current })
        syncMapMarkers()
      }

      if (opts?.focus) focusBlock(blockId)
    },
    [focusBlock, syncMapMarkers],
  )

  const focusRoom = useCallback((point: { x: number; y: number; z: number }, blockId?: CampusBlockId) => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return

    if (blockId) {
      const level = resolveFloorLevelFromPosition(blockId, point)
      if (level !== null) setBlockFloor(blockId, level)
    }

    const target = new THREE.Vector3(point.x, point.y, point.z)
    const distance = Math.max(markerRadiusRef.current * 5.5, 16)
    controls.minDistance = Math.max(distance * 0.2, 2)
    controls.target.copy(target)
    camera.position.copy(target).add(DEFAULT_CAMERA_DIRECTION.clone().multiplyScalar(distance))
    controls.update()

    if (blockId) {
      selectedBlockRef.current = blockId
      if (onSelectBlock) onSelectBlock(blockId)
      else setInternalSelected(blockId)
    }
  }, [onSelectBlock, setBlockFloor])

  const focusTicket = useCallback(
    (ticketId: string | null) => {
      if (!ticketId || !mapReadyRef.current) return
      const ticket = ticketMarkersRef.current.find((entry) => entry.id === ticketId)
      if (!ticket) return

      const roomLevel = resolveRoomFloorLevel(ticket.campusRoomId)
      if (roomLevel !== null) setBlockFloor(ticket.blockId, roomLevel)

      if (ticket.position) {
        focusRoom(ticket.position, ticket.blockId)
        return
      }
      focusBlock(ticket.blockId)
    },
    [focusBlock, focusRoom, setBlockFloor],
  )

  const handleResetView = () => {
    setSelectedBlock(null)
    setSelectedPerson(null)
    setSelectedTicket(null)
    focusBlock(null)
  }

  // Reenquadra o campus ao entrar/sair do fullscreen (aspect muda bastante).
  useEffect(() => {
    if (!mapReadyRef.current) return
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return

    const frame = requestAnimationFrame(() => {
      const width = containerRef.current?.clientWidth ?? 0
      const height = containerRef.current?.clientHeight ?? 0
      if (width > 2 && height > 2) {
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      campusDistanceRef.current = Math.max(
        computeCampusFitDistance(campusMaxDimRef.current, camera.fov, camera.aspect),
        20,
      )
      if (!selectedTicketRef.current) {
        applyDefaultCampusView(camera, controls, campusCenterRef.current, campusDistanceRef.current)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [immersive])

  useEffect(() => {
    peopleRef.current = people ?? []
    ticketMarkersRef.current = ticketMarkers ?? []
    syncMapMarkers()
  }, [people, ticketMarkers, syncMapMarkers])

  useEffect(() => {
    selectedBlockRef.current = activeBlockId ?? null
  }, [activeBlockId])

  useEffect(() => {
    selectedPersonRef.current = selectedPersonId ?? null
  }, [selectedPersonId])

  useEffect(() => {
    selectedTicketRef.current = selectedTicketId ?? null
  }, [selectedTicketId])

  useEffect(() => {
    if (!visibleBlockIds || visibleBlockIds.length === 0) {
      for (const block of blocksRef.current) {
        block.group.visible = true
      }
      return
    }
    const allowed = new Set(visibleBlockIds)
    for (const block of blocksRef.current) {
      block.group.visible = allowed.has(block.id)
    }
    syncMapMarkers()
    if (visibleBlockIds.length === 1) {
      focusBlock(visibleBlockIds[0])
    }
  }, [visibleBlockIds, focusBlock, syncMapMarkers, loadedBlocks])

  useEffect(() => {
    if (!selectedTicketId) return
    focusTicket(selectedTicketId)
  }, [selectedTicketId, focusKey, focusTicket, ticketMarkers])

  useEffect(() => {
    const container = containerRef.current
    const host = canvasHostRef.current
    if (!container || !host) return

    let disposed = false
    let visible = true

    const setSelectedBlockRef = (blockId: CampusBlockId | null) => setSelectedBlock(blockId)
    const setSelectedPersonRef = (personId: string | null) => setSelectedPerson(personId)
    const setSelectedTicketRef = (ticketId: string | null) => setSelectedTicket(ticketId)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xe8edf5)
    sceneRef.current = scene
    sceneRefForMarkers.current = scene

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.sortObjects = true
    renderer.domElement.className = 'block h-full w-full touch-none'
    host.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.05
    controlsRef.current = controls

    scene.add(new THREE.AmbientLight(0xffffff, 0.85))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2)
    keyLight.position.set(40, 80, 30)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.55)
    fillLight.position.set(-30, 30, -20)
    scene.add(fillLight)
    scene.add(new THREE.HemisphereLight(0xf0f4ff, 0x6b7280, 0.35))

    const campusRoot = new THREE.Group()
    scene.add(campusRoot)
    blocksRef.current = []

    let meshTargets: MeshOpacityTarget[] = []

    const resize = () => {
      if (disposed) return
      const width = container.clientWidth
      const height = container.clientHeight
      if (width < 2 || height < 2) return
      const prevAspect = camera.aspect
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      if (
        mapReadyRef.current &&
        !selectedTicketRef.current &&
        campusMaxDimRef.current > 0 &&
        Math.abs(prevAspect - camera.aspect) > 0.08
      ) {
        campusDistanceRef.current = Math.max(
          computeCampusFitDistance(campusMaxDimRef.current, camera.fov, camera.aspect),
          20,
        )
        applyDefaultCampusView(camera, controls, campusCenterRef.current, campusDistanceRef.current)
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      resize()
    })
    resizeObserver.observe(container)
    requestAnimationFrame(resize)

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true
      },
      { threshold: 0.05 },
    )
    visibilityObserver.observe(container)

    const animate = () => {
      if (disposed) return
      animationRef.current = requestAnimationFrame(animate)
      if (!visible || document.hidden) return
      controls.update()
      if (meshTargets.length > 0) {
        updateProximityOpacity(
          camera,
          controls.target,
          meshTargets,
          selectedBlockRef.current,
          campusRadiusRef.current,
        )
      }
      renderer.render(scene, camera)
    }
    animate()

    const pointerStart = { x: 0, y: 0 }
    let pointerMoved = false
    const DRAG_THRESHOLD_PX = 6

    const onPointerDown = (event: PointerEvent) => {
      pointerStart.x = event.clientX
      pointerStart.y = event.clientY
      pointerMoved = false
    }

    const onPointerMove = (event: PointerEvent) => {
      const dx = event.clientX - pointerStart.x
      const dy = event.clientY - pointerStart.y
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        pointerMoved = true
      }
    }

    const pickMarkerAt = (clientX: number, clientY: number): string | null => {
      if (!markersGroupRef.current) return null
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return null
      pointerRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1

      raycasterRef.current.setFromCamera(pointerRef.current, camera)
      const intersects = raycasterRef.current.intersectObjects([markersGroupRef.current], true)
      return intersects.length > 0 ? findMarkerId(intersects[0].object) : null
    }

    const pickBlockAt = (clientX: number, clientY: number): CampusBlockId | null => {
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return null
      pointerRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1

      raycasterRef.current.setFromCamera(pointerRef.current, camera)
      const intersects = raycasterRef.current.intersectObjects(
        blocksRef.current.map((block) => block.group),
        true,
      )
      return intersects.length > 0 ? findBlockId(intersects[0].object) : null
    }

    const onPointerUp = (event: PointerEvent) => {
      if (pointerMoved || event.button !== 0) return

      const markerId = pickMarkerAt(event.clientX, event.clientY)
      if (markerId) {
        const person = peopleRef.current.find((entry) => entry.id === markerId)
        const ticket = ticketMarkersRef.current.find((entry) => entry.id === markerId)

        if (person) {
          setSelectedPersonRef(markerId)
          setSelectedTicketRef(null)
          setSelectedBlockRef(person.blockId)
          if (person.position) focusRoom(person.position, person.blockId)
          else focusBlock(person.blockId)
          return
        }

        if (ticket) {
          setSelectedTicketRef(markerId)
          setSelectedPersonRef(null)
          setSelectedBlockRef(ticket.blockId)
          if (ticket.position) focusRoom(ticket.position, ticket.blockId)
          else focusBlock(ticket.blockId)
          return
        }
      }

      const blockId = pickBlockAt(event.clientX, event.clientY)

      if (blockId) {
        setSelectedPersonRef(null)
        setSelectedTicketRef(null)
        setSelectedBlockRef(blockId)
        focusBlock(blockId)
      } else {
        setSelectedPersonRef(null)
        setSelectedTicketRef(null)
        setSelectedBlockRef(null)
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    void (async () => {
      const loaded: CampusBlockId[] = []
      const errors: string[] = []

      try {
        const [cachedBlocks, cachedContext] = await Promise.all([
          loadCachedCampusBlocks(),
          loadCachedCampusContextLayers(),
        ])
        if (disposed) return

        await loadCampusRoomsCatalog().catch(() => null)
        if (disposed) return

        const nextFloors: Partial<Record<CampusBlockId, number[]>> = {}
        const nextFloorByBlock: FloorByBlock = {}

        for (const { id, template } of cachedBlocks) {
          if (disposed) return

          const group = cloneCampusBlock(template)
          group.userData.blockId = id
          const floors = tagBlockFloorLevels(group, id)
          const activeFloor = defaultFloorForBlock(floors)
          if (floors.length > 0) {
            applyBlockFloorVisibility(group, activeFloor)
            nextFloorByBlock[id] = activeFloor
          }
          nextFloors[id] = floors
          campusRoot.add(group)
          blocksRef.current.push({ id, group, floors })
          loaded.push(id)
        }

        floorByBlockRef.current = nextFloorByBlock
        setFloorByBlock(nextFloorByBlock)
        setFloorsByBlock(nextFloors)

        for (const { id, template } of cachedContext) {
          if (disposed) return
          const group = cloneCampusBlock(template)
          group.userData.contextLayerId = id
          campusRoot.add(group)
        }
      } catch (error) {
        console.error('[CampusMap] Falha ao carregar blocos em cache:', error)
        for (const block of CAMPUS_BLOCKS) {
          errors.push(block.name)
        }
      }

      if (disposed) return

      if (loaded.length === 0) {
        setLoadError(i18n.t('mapComponents.viewer3d.loadModelsError'))
        setLoading(false)
        return
      }

      const box = new THREE.Box3().setFromObject(campusRoot)
      if (box.isEmpty()) {
        setLoadError(i18n.t('mapComponents.viewer3d.emptyModelsError'))
        setLoading(false)
        return
      }

      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)
      const radius = maxDim * 0.75

      campusCenterRef.current.copy(center)
      campusRadiusRef.current = Math.max(radius, 20)
      campusMaxDimRef.current = maxDim
      campusDistanceRef.current = Math.max(
        computeCampusFitDistance(maxDim, camera.fov, camera.aspect),
        20,
      )
      markerRadiusRef.current = Math.max(radius * 0.022, 7)
      applyDefaultCampusView(camera, controls, center, campusDistanceRef.current)
      controls.minDistance = Math.max(radius * 0.08, 3)
      controls.maxDistance = Math.max(radius * 4, 80)

      mapReadyRef.current = true
      syncMapMarkers()
      requestAnimationFrame(resize)

      const buildMeshTargets = () => {
        if (disposed) return
        meshTargets = collectMeshTargets(blocksRef.current)
      }
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(buildMeshTargets)
      } else {
        requestAnimationFrame(buildMeshTargets)
      }

      if (errors.length > 0) {
        setLoadError(i18n.t('mapComponents.viewer3d.missingModels', { names: errors.join(', ') }))
      }

      setLoadedBlocks(loaded)
      setLoading(false)
    })()

    return () => {
      disposed = true
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      controls.dispose()
      renderer.dispose()
      if (host.contains(renderer.domElement)) {
        host.removeChild(renderer.domElement)
      }
      if (markersGroupRef.current) {
        scene.remove(markersGroupRef.current)
        disposePinMarkerGroup(markersGroupRef.current)
        markersGroupRef.current = null
      }
      scene.clear()
      blocksRef.current = []
      mapReadyRef.current = false
      sceneRef.current = null
      sceneRefForMarkers.current = null
      cameraRef.current = null
      controlsRef.current = null
    }
  }, [focusBlock, focusRoom, syncMapMarkers])

  const chromeTop = immersive ? 'top-16 sm:top-[4.75rem]' : 'top-3'

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-[#e8edf5] ${
        immersive ? '' : 'rounded-xl border border-hub-border/60'
      } ${className}`}
      style={{ height: minHeight, minHeight }}
    >
      <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />

      {loading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#e8edf5] text-sm text-hub-text-muted">
          {t('mapComponents.viewer3d.loading')}
        </div>
      )}

      {!loading && loadedBlocks.length === 0 && !loadError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#e8edf5] px-6 text-center text-sm text-hub-text-muted">
          {t('mapComponents.viewer3d.noBlocksLoaded')}
        </div>
      )}

      {loadError && !loading && (
        <div className={`absolute left-3 right-3 z-20 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 ${chromeTop}`}>
          {loadError}
        </div>
      )}

      {showToolbar && !loading && (
        <div className={`absolute right-3 z-20 flex flex-col items-end gap-2 ${chromeTop}`}>
          <button
            type="button"
            onClick={handleResetView}
            className="glass-panel-solid inline-flex items-center gap-1 rounded-lg border border-hub-border/60 px-2.5 py-1.5 text-xs font-medium text-hub-navy shadow-sm transition hover:border-hub-red/40"
            title={t('mapComponents.viewer3d.resetViewTitle')}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('mapComponents.viewer3d.campus')}
          </button>

          {floorControlBlockId && floorControlFloors.length > 1 ? (
            <div className="glass-panel-solid pointer-events-auto flex max-w-[min(100%,18rem)] flex-col gap-1.5 rounded-xl border border-hub-border/60 p-2 shadow-sm">
              <p className="flex items-center gap-1 px-1 text-[10px] font-semibold uppercase tracking-wide text-hub-text-muted">
                <Layers className="h-3 w-3" />
                {t('mapComponents.viewer3d.floorPicker', {
                  block:
                    CAMPUS_BLOCKS.find((block) => block.id === floorControlBlockId)?.name ??
                    floorControlBlockId,
                })}
              </p>
              <div className="flex flex-wrap gap-1">
                {floorControlFloors.map((level) => {
                  const selected = activeFloorLevel === level
                  return (
                    <button
                      key={`${floorControlBlockId}-${level}`}
                      type="button"
                      onClick={() => setBlockFloor(floorControlBlockId, level, { focus: true })}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? 'btn-solid-ink bg-hub-ink text-white'
                          : 'btn-solid-light bg-white/80 text-hub-navy hover:border-hub-red/40 hover:bg-white'
                      }`}
                    >
                      {level === 0
                        ? t('mapComponents.viewer3d.floorGround')
                        : t('mapComponents.viewer3d.floorLevel', { level })}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {!immersive && !loading && loadedBlocks.length > 0 && (
        <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[220px] rounded-lg bg-white/80 px-2 py-1 text-[11px] text-hub-text-muted shadow-sm">
          {people || ticketMarkers
            ? t('mapComponents.viewer3d.hintMarkers')
            : t('mapComponents.viewer3d.hintBlocks')}
        </div>
      )}

      {showPanel && !loading && people && <CampusMapPeopleLegend compact={compact} />}
      {showPanel && !loading && ticketMarkers && ticketMarkers.length > 0 && (
        <CampusMapTicketsLegend compact={compact} />
      )}

      {showPanel && !loading && people ? (
        <CampusMapPeoplePanel
          people={people}
          selectedBlockId={activeBlockId ?? null}
          selectedPersonId={selectedPersonId}
          compact={compact}
        />
      ) : showPanel && !loading && ticketMarkers && ticketMarkers.length > 0 ? (
        <CampusMapTicketsPanel
          tickets={ticketMarkers}
          selectedBlockId={activeBlockId ?? null}
          selectedTicketId={selectedTicketId}
          compact={compact}
        />
      ) : showPanel && !loading && blockStats ? (
        <CampusMapBlockPanel stats={blockStats} selectedBlockId={activeBlockId ?? null} compact={compact} />
      ) : null}
    </div>
  )
}
