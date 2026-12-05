import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import {
  ALLOWED_IMAGE_FORMATS,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  type UploadPurpose,
} from '../../supabase/functions/cloudinary-sign-upload/authorization';

const SIGNATURE_PATTERN = /^[0-9a-f]{64}$/i;

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  resource_type: 'image';
  format: string;
  bytes: number;
  delete_token?: string;
}

export interface AuthorizedCloudinaryUpload extends CloudinaryUploadResult {
  cloud_name: string;
  owner_id: string;
}

type PreparedUpload = {
  bytes: number;
  file: Blob | { uri: string; type: string; name: string };
  filename: string;
  mimeType: string;
};

type SignedUploadResponse = {
  apiKey: string;
  cloudName: string;
  expiresAt: number;
  ownerId: string;
  resourceType: 'image';
  signature: string;
  uploadParams: Record<string, string>;
};

function getDataUriMimeType(uri: string) {
  return uri.match(/^data:([^;,]+)[;,]/)?.[1]?.trim().toLowerCase();
}

function getFileName(uri: string) {
  if (uri.startsWith('data:')) {
    const mimeType = getDataUriMimeType(uri);
    const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType?.split('/')[1] ?? 'jpg';
    return `upload.${extension}`;
  }

  const cleanUri = uri.split('?')[0]?.split('#')[0] ?? '';
  const lastSegment = cleanUri.split('/').pop()?.trim();
  const decoded = lastSegment ? decodeURIComponent(lastSegment) : 'upload.jpg';
  return decoded.includes('.') ? decoded : 'upload.jpg';
}

function getMimeType(filename: string) {
  const extension = filename.split('.').pop()?.toLowerCase();
  const byExtension: Record<string, string> = {
    heic: 'image/heic',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  return extension ? byExtension[extension] : undefined;
}

function assertAllowedFile(mimeType: string | undefined, bytes: number) {
  const normalizedMimeType = mimeType?.trim().toLowerCase();
  if (
    !normalizedMimeType ||
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      normalizedMimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    throw new Error('Formato de imagem nao permitido. Use JPEG, PNG, WebP ou HEIC.');
  }
  if (!Number.isSafeInteger(bytes) || bytes <= 0) {
    throw new Error('A imagem selecionada esta vazia ou nao pode ser lida.');
  }
  if (bytes > MAX_UPLOAD_BYTES) {
    throw new Error('A imagem excede o limite de 8 MB.');
  }
  return normalizedMimeType;
}

async function prepareUpload(uri: string): Promise<PreparedUpload> {
  const filename = getFileName(uri);

  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error('Nao foi possivel ler a imagem selecionada antes do envio.');
    }
    const blob = await response.blob();
    const mimeType = assertAllowedFile(blob.type || getDataUriMimeType(uri) || getMimeType(filename), blob.size);
    const file = new File([blob], filename, { type: mimeType });
    return { bytes: blob.size, file, filename, mimeType };
  }

  const file = new ExpoFile(uri);
  const info = file.info();
  if (!info.exists) {
    throw new Error('A imagem selecionada nao existe ou nao pode ser lida.');
  }
  const mimeType = assertAllowedFile(getMimeType(filename), info.size ?? 0);
  return {
    bytes: info.size ?? 0,
    file: { uri, type: mimeType, name: filename },
    filename,
    mimeType,
  };
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return Boolean(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.values(value).every((entry) => typeof entry === 'string')
  );
}

function parseSignedUploadResponse(
  value: unknown,
  purpose: UploadPurpose,
  targetId: string
): SignedUploadResponse {
  if (!value || typeof value !== 'object') {
    throw new Error('O servidor nao retornou uma autorizacao de upload valida.');
  }

  const response = value as Partial<SignedUploadResponse>;
  const uploadParams = response.uploadParams;
  const expectedPrefix = `senai-hub/${response.ownerId}/${purpose}/`;
  const timestamp = Number(uploadParams?.timestamp);
  const expectedContext = `owner_id=${response.ownerId}|purpose=${purpose}|target_id=${targetId}`;
  if (
    typeof response.apiKey !== 'string' ||
    !response.apiKey ||
    typeof response.cloudName !== 'string' ||
    !response.cloudName ||
    typeof response.ownerId !== 'string' ||
    !response.ownerId ||
    response.resourceType !== 'image' ||
    typeof response.signature !== 'string' ||
    !SIGNATURE_PATTERN.test(response.signature) ||
    typeof response.expiresAt !== 'number' ||
    response.expiresAt <= Math.floor(Date.now() / 1000) ||
    !isStringRecord(uploadParams) ||
    !Number.isSafeInteger(timestamp) ||
    response.expiresAt !== timestamp + 300 ||
    uploadParams.allowed_formats !== ALLOWED_IMAGE_FORMATS.join(',') ||
    !uploadParams.upload_preset ||
    uploadParams.context !== expectedContext ||
    uploadParams.overwrite !== 'false' ||
    uploadParams.return_delete_token !== 'true' ||
    !uploadParams.public_id?.startsWith(expectedPrefix)
  ) {
    throw new Error('O servidor retornou uma autorizacao de upload invalida ou expirada.');
  }

  return response as SignedUploadResponse;
}

async function requestSignedUpload(
  purpose: UploadPurpose,
  targetId: string,
  prepared: PreparedUpload
) {
  const { data, error } = await supabase.functions.invoke('cloudinary-sign-upload', {
    body: {
      purpose,
      targetId,
      resourceType: 'image',
      mimeType: prepared.mimeType,
      bytes: prepared.bytes,
    },
  });
  if (error) {
    throw new Error('Nao foi possivel autorizar o upload. Verifique sua sessao e suas permissoes.');
  }
  return parseSignedUploadResponse(data, purpose, targetId);
}

async function getCloudinaryError(response: Response) {
  const body = await response.text().catch(() => '');
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string } };
    return parsed.error?.message
      ? `O Cloudinary recusou o upload: ${parsed.error.message}`
      : 'O Cloudinary recusou o upload.';
  } catch {
    return `O Cloudinary recusou o upload (${response.status}).`;
  }
}

function parseCloudinaryResult(
  value: unknown,
  authorization: SignedUploadResponse,
  expectedBytes: number
): CloudinaryUploadResult {
  if (!value || typeof value !== 'object') {
    throw new Error('O Cloudinary retornou uma resposta de upload invalida.');
  }
  const result = value as Partial<CloudinaryUploadResult>;
  if (
    typeof result.secure_url !== 'string' ||
    !result.secure_url.startsWith('https://') ||
    result.public_id !== authorization.uploadParams.public_id ||
    result.resource_type !== 'image' ||
    typeof result.format !== 'string' ||
    !ALLOWED_IMAGE_FORMATS.includes(
      result.format.toLowerCase() as (typeof ALLOWED_IMAGE_FORMATS)[number]
    ) ||
    !Number.isSafeInteger(result.bytes) ||
    result.bytes !== expectedBytes ||
    result.bytes <= 0 ||
    result.bytes > MAX_UPLOAD_BYTES ||
    typeof result.delete_token !== 'string' ||
    !result.delete_token
  ) {
    throw new Error('O Cloudinary retornou metadados de upload inesperados.');
  }
  return result as CloudinaryUploadResult;
}

export async function uploadToCloudinary(
  uri: string,
  purpose: UploadPurpose,
  targetId: string
): Promise<AuthorizedCloudinaryUpload> {
  const prepared = await prepareUpload(uri);
  const authorization = await requestSignedUpload(purpose, targetId, prepared);
  const formData = new FormData();
  formData.append('file', prepared.file as Blob);
  for (const [key, value] of Object.entries(authorization.uploadParams)) {
    formData.append(key, value);
  }
  formData.append('api_key', authorization.apiKey);
  formData.append('signature', authorization.signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(authorization.cloudName)}/image/upload`;
  const response = await fetch(endpoint, { method: 'POST', body: formData });
  if (!response.ok) throw new Error(await getCloudinaryError(response));

  const result = parseCloudinaryResult(await response.json(), authorization, prepared.bytes);
  return {
    ...result,
    cloud_name: authorization.cloudName,
    owner_id: authorization.ownerId,
  };
}

export async function deleteCloudinaryUpload(
  cloudName: string | undefined,
  deleteToken: string | undefined
) {
  if (!cloudName || !deleteToken) return false;
  const formData = new FormData();
  formData.append('token', deleteToken);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/delete_by_token`,
    {
    method: 'POST',
    body: formData,
    }
  );
  return response.ok;
}
