import { File } from 'expo-file-system';
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { Platform } from 'react-native';
import * as THREE from 'three';

type RendererOptions = {
  gl: ExpoWebGLRenderingContext;
  width: number;
  height: number;
  clearColor: THREE.ColorRepresentation;
  antialias?: boolean;
};

function createCanvasShim(gl: ExpoWebGLRenderingContext) {
  return {
    width: gl.drawingBufferWidth,
    height: gl.drawingBufferHeight,
    clientWidth: gl.drawingBufferWidth,
    clientHeight: gl.drawingBufferHeight,
    style: {},
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as HTMLCanvasElement;
}

export function createExpoThreeRenderer({
  gl,
  width,
  height,
  clearColor,
  antialias = true,
}: RendererOptions) {
  const renderer = new THREE.WebGLRenderer({
    canvas: createCanvasShim(gl),
    context: gl as unknown as WebGLRenderingContext,
    antialias,
  });

  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.setClearColor(clearColor);
  return renderer;
}

export async function loadAssetArrayBuffer(uri: string) {
  const isLocalNativeFile =
    Platform.OS !== 'web' && (uri.startsWith('file:') || uri.startsWith('content:'));

  if (isLocalNativeFile) {
    return new File(uri).arrayBuffer();
  }

  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error(`Falha ao carregar recurso 3D (${response.status}).`);
  }
  return response.arrayBuffer();
}
