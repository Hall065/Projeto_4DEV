import {
  deleteCloudinaryUpload,
  uploadToCloudinary,
  type AuthorizedCloudinaryUpload,
} from '@/lib/cloudinary';
import { supabase } from '@/lib/supabase';
import { updateUserPhoto } from '@/services/hub.service';

export type ArquivoTipo =
  | 'perfil'
  | 'aluno'
  | 'chamado'
  | 'contrato'
  | 'justificativa'
  | 'evidencia_conclusao';

export interface ArquivoMetadata {
  url_segura: string;
  public_id: string;
  tipo_arquivo: string;
  tamanho_bytes: number;
  enviado_por: string;
  relacionamento_tipo?: string;
  relacionamento_id: string;
}

type UploadRelationship = { tipo?: string; id: string };
type SavedUpload = { arquivoId: string; cloudinary: AuthorizedCloudinaryUpload };

async function removeSavedUpload(result: SavedUpload) {
  const [databaseCleanup, cloudinaryCleanup] = await Promise.allSettled([
    supabase.schema('hub').from('arquivos').delete().eq('id', result.arquivoId),
    deleteCloudinaryUpload(result.cloudinary.cloud_name, result.cloudinary.delete_token),
  ]);
  return { databaseCleanup, cloudinaryCleanup };
}

export const uploadService = {
  async uploadAndSave(
    uri: string,
    tipo: ArquivoTipo,
    relacionamento: UploadRelationship
  ): Promise<SavedUpload> {
    const cloudinary = await uploadToCloudinary(uri, tipo, relacionamento.id);
    const metadata = {
      url_segura: cloudinary.secure_url,
      public_id: cloudinary.public_id,
      tipo_arquivo: tipo,
      tamanho_bytes: cloudinary.bytes,
      enviado_por: cloudinary.owner_id,
      relacionamento_tipo: relacionamento.tipo,
      relacionamento_id: relacionamento.id,
    } satisfies ArquivoMetadata;
    const payload = Object.fromEntries(
      Object.entries(metadata).filter(([, value]) => value !== undefined)
    );

    const { data, error } = await supabase
      .schema('hub')
      .from('arquivos')
      .insert(payload as never)
      .select('id')
      .single();

    if (error) {
      await deleteCloudinaryUpload(cloudinary.cloud_name, cloudinary.delete_token).catch(() => false);
      throw error;
    }

    return { arquivoId: (data as { id: string }).id, cloudinary };
  },

  removeSavedUpload,

  async uploadProfilePhoto(uri: string, usuarioId: string) {
    const result = await uploadService.uploadAndSave(uri, 'perfil', {
      tipo: 'usuario',
      id: usuarioId,
    });

    try {
      await updateUserPhoto(usuarioId, result.arquivoId, result.cloudinary.secure_url);
    } catch (error) {
      await removeSavedUpload(result);
      throw error;
    }

    return result;
  },
};
