import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import type { AuthSession } from '@/types/auth.types';

export const SENAI_GEOFENCE_TASK = 'SENAI_STUDENT_GEOFENCE_TASK';
const CONTEXT_KEY = 'senai_hub:student_geofence_context';
const CONSENT_KEY_PREFIX = 'senai_hub:student_geofence_consent:';

export const SENAI_GEOFENCE = {
  identifier: 'senai_luiz_vargas_limeira',
  latitude: Number(process.env.EXPO_PUBLIC_SENAI_LATITUDE ?? -22.5648),
  longitude: Number(process.env.EXPO_PUBLIC_SENAI_LONGITUDE ?? -47.4014),
  radius: Number(process.env.EXPO_PUBLIC_SENAI_RAIO_METROS ?? 150),
  notifyOnEnter: true,
  notifyOnExit: true,
};

interface GeofenceContext {
  userId: string;
  alunoId: string;
}

export type StudentGeofenceState = 'active' | 'inactive' | 'unsupported';

function consentKey(userId: string) {
  return `${CONSENT_KEY_PREFIX}${userId}`;
}

function canUseBackgroundGeofencing() {
  return Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
}

async function getAlunoIdByUserId(userId: string) {
  const { data, error } = await supabase
    .schema('connect')
    .from('alunos')
    .select('id')
    .eq('usuario_id', userId)
    .maybeSingle();

  if (error) return null;
  return (data as { id?: string } | null)?.id ?? null;
}

async function publishLocation(context: GeofenceContext, inside: boolean) {
  const { data: consent, error: consentError } = await supabase
    .schema('connect')
    .from('location_consents')
    .select('enabled')
    .eq('user_id', context.userId)
    .maybeSingle();
  if (consentError || !(consent as { enabled?: boolean } | null)?.enabled) return;

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const payload = {
    aluno_id: context.alunoId,
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    dentro_do_senai: inside,
    dentro_perimetro: inside,
    data_hora: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
    precisao_metros: position.coords.accuracy,
  };

  const { error: updateError } = await supabase
    .schema('connect')
    .from('localizacoes_alunos')
    .update(payload as never)
    .eq('aluno_id', context.alunoId);

  if (updateError) {
    await supabase.schema('connect').from('localizacoes_alunos').insert(payload as never);
  }
}

if (!TaskManager.isTaskDefined(SENAI_GEOFENCE_TASK)) {
  TaskManager.defineTask(SENAI_GEOFENCE_TASK, async ({ data, error }) => {
    if (error) {
      console.warn('[Geofence] task error', error.message);
      return;
    }

    const rawContext = await AsyncStorage.getItem(CONTEXT_KEY);
    if (!rawContext) return;

    const context = JSON.parse(rawContext) as GeofenceContext;
    const eventType = (data as { eventType?: Location.GeofencingEventType })?.eventType;
    const inside = eventType === Location.GeofencingEventType.Enter;

    await publishLocation(context, inside);
  });
}

export async function startStudentGeofence(
  session: AuthSession | null,
  requestPermissions = false
) {
  if (!session || !['aluno', 'connect_aluno'].includes(session.perfil?.tipo ?? '')) {
    await stopStudentGeofence();
    return;
  }
  if (!canUseBackgroundGeofencing()) return;

  const consent = await AsyncStorage.getItem(consentKey(session.userId));
  if (consent !== 'granted') {
    await stopStudentGeofence();
    return;
  }

  const alunoId = await getAlunoIdByUserId(session.userId);
  if (!alunoId) return;

  const foreground = requestPermissions
    ? await Location.requestForegroundPermissionsAsync()
    : await Location.getForegroundPermissionsAsync();
  if (!foreground.granted) {
    await stopStudentGeofence();
    return;
  }

  const background = requestPermissions
    ? await Location.requestBackgroundPermissionsAsync()
    : await Location.getBackgroundPermissionsAsync();
  if (!background.granted) {
    await stopStudentGeofence();
    return;
  }

  await AsyncStorage.setItem(CONTEXT_KEY, JSON.stringify({ userId: session.userId, alunoId }));

  const hasStarted = await Location.hasStartedGeofencingAsync(SENAI_GEOFENCE_TASK);
  if (hasStarted) {
    await Location.stopGeofencingAsync(SENAI_GEOFENCE_TASK);
  }

  await Location.startGeofencingAsync(SENAI_GEOFENCE_TASK, [SENAI_GEOFENCE]);
}

export async function setStudentLocationConsent(session: AuthSession, enabled: boolean) {
  if (!['aluno', 'connect_aluno'].includes(session.perfil?.tipo ?? '')) {
    throw new Error('Somente o proprio aluno pode alterar o consentimento de localizacao.');
  }
  const { error } = await supabase.schema('connect').rpc('set_location_consent', {
    p_enabled: enabled,
  });
  if (error) throw error;

  if (enabled) {
    await AsyncStorage.setItem(consentKey(session.userId), 'granted');
    await startStudentGeofence(session, true);
  } else {
    await AsyncStorage.removeItem(consentKey(session.userId));
    await stopStudentGeofence();
  }
}

export async function getStudentGeofenceState(userId: string): Promise<StudentGeofenceState> {
  if (!canUseBackgroundGeofencing()) return 'unsupported';
  const consent = await AsyncStorage.getItem(consentKey(userId));
  if (consent !== 'granted') return 'inactive';
  try {
    return (await Location.hasStartedGeofencingAsync(SENAI_GEOFENCE_TASK))
      ? 'active'
      : 'inactive';
  } catch {
    return 'inactive';
  }
}

export async function stopStudentGeofence() {
  await AsyncStorage.removeItem(CONTEXT_KEY);
  if (!canUseBackgroundGeofencing()) return;

  try {
    const hasStarted = await Location.hasStartedGeofencingAsync(SENAI_GEOFENCE_TASK);
    if (hasStarted) {
      await Location.stopGeofencingAsync(SENAI_GEOFENCE_TASK);
    }
  } catch (error) {
    console.warn('[Geofence] Nao foi possivel parar o monitoramento:', error);
  }
}
