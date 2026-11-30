import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  CAMPUS_BLOCKS,
  CAMPUS_CONTEXT_LAYERS,
  type CampusBlockId,
} from '../constants/campusBlocks'
import {
  campusModelsAvailable,
  getCampusModelBuffers,
  prefetchCampusModelBuffers,
  yieldToMain,
} from './campusMapAssets'

export interface CachedCampusBlock {
  id: CampusBlockId
  template: THREE.Group
}

export interface CachedCampusContextLayer {
  id: string
  template: THREE.Group
}

let cachedBlocks: CachedCampusBlock[] | null = null
let cachePromise: Promise<CachedCampusBlock[]> | null = null
let cachedContextLayers: CachedCampusContextLayer[] | null = null
let contextPromise: Promise<CachedCampusContextLayer[]> | null = null

function prepareMaterials(object: THREE.Object3D) {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    if (Array.isArray(child.material)) {
      child.material = child.material.map((material) => material.clone())
    } else if (child.material) {
      child.material = child.material.clone()
    }
  })
}

/** Deep-clone a cached block so each viewer owns independent materials. */
export function cloneCampusBlock(template: THREE.Group): THREE.Group {
  const group = template.clone(true)
  prepareMaterials(group)
  return group
}

async function parseModel(
  loader: GLTFLoader,
  modelFile: string,
  name: string,
  userData: Record<string, unknown>,
): Promise<THREE.Group> {
  const buffers = getCampusModelBuffers()
  const buffer = buffers?.get(modelFile)
  const gltf = buffer ? await loader.parseAsync(buffer, modelFile) : await loader.loadAsync(modelFile)
  const group = new THREE.Group()
  group.name = name
  Object.assign(group.userData, userData)
  group.add(gltf.scene)
  prepareMaterials(group)
  return group
}

/**
 * Parses campus GLB files once per session. Subsequent map mounts only clone scenes.
 * Parsing is the main source of UI freezes (~3.6 MB on the main thread).
 */
export async function loadCachedCampusBlocks(): Promise<CachedCampusBlock[]> {
  if (cachedBlocks) {
    return cachedBlocks
  }

  if (cachePromise) {
    return cachePromise
  }

  cachePromise = (async () => {
    const available = await campusModelsAvailable()
    if (!available) {
      return []
    }

    await prefetchCampusModelBuffers()
    const loader = new GLTFLoader()
    const blocks: CachedCampusBlock[] = []

    for (const block of CAMPUS_BLOCKS) {
      await yieldToMain()
      const template = await parseModel(loader, block.modelFile, block.name, { blockId: block.id })
      blocks.push({ id: block.id, template })
    }

    cachedBlocks = blocks
    return blocks
  })().catch((error) => {
    cachePromise = null
    throw error
  })

  return cachePromise
}

/** Context layers (Externo, etc.) — loaded with blocks but not used for pin anchoring. */
export async function loadCachedCampusContextLayers(): Promise<CachedCampusContextLayer[]> {
  if (cachedContextLayers) {
    return cachedContextLayers
  }

  if (contextPromise) {
    return contextPromise
  }

  contextPromise = (async () => {
    const available = await campusModelsAvailable()
    if (!available) {
      return []
    }

    await prefetchCampusModelBuffers()
    const loader = new GLTFLoader()
    const layers: CachedCampusContextLayer[] = []

    for (const layer of CAMPUS_CONTEXT_LAYERS) {
      await yieldToMain()
      try {
        const template = await parseModel(loader, layer.modelFile, layer.name, {
          contextLayerId: layer.id,
        })
        layers.push({ id: layer.id, template })
      } catch (error) {
        console.warn(`[CampusMap] Camada de contexto ${layer.name} indisponível:`, error)
      }
    }

    cachedContextLayers = layers
    return layers
  })().catch((error) => {
    contextPromise = null
    throw error
  })

  return contextPromise
}
