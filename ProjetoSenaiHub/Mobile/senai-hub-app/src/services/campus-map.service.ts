import { supabase } from '@/lib/supabase';
import { getCampusRoomById } from '@/utils/campusRoomsCatalog';
import type { CampusPersonLocation } from '@/types/campusPeople';

export interface CampusLesson {
  id: string;
  connect_class_id: string;
  connect_class_weekly_pattern_id?: string | null;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  subject: string;
  status: string;
  campus_room_id?: string | null;
  updated_at: string;
}

export const campusMapService = {
  async listLessons(date: string, classIds: string[]): Promise<CampusLesson[]> {
    if (!classIds.length) return [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Informe uma data válida.');
    const lessons: CampusLesson[] = [];
    for (let from = 0; ; from += 200) {
      const { data, error } = await supabase.schema('connect').from('lesson_schedules')
        .select('*').eq('scheduled_date', date).in('connect_class_id', classIds)
        .order('start_time').order('id').range(from, from + 199);
      if (error) throw new Error('Não foi possível carregar as aulas do mapa.');
      lessons.push(...data as CampusLesson[]);
      if (data.length < 200) break;
    }
    return lessons;
  },

  async setLessonRoom(lesson: CampusLesson, roomId: string) {
    if (roomId && !getCampusRoomById(roomId)) throw new Error('Selecione uma sala válida do campus.');
    const { data, error } = await supabase.schema('connect').from('lesson_schedules')
      .update({ campus_room_id: roomId || null, updated_at: new Date().toISOString() }).eq('id', lesson.id)
      .eq('updated_at', lesson.updated_at).select('id').maybeSingle();
    if (error) throw new Error('Não foi possível salvar a sala da aula.');
    if (!data) throw new Error('A aula mudou ou seu perfil não pode editá-la. Atualize a lista.');
  },
};

export function lessonsToCampusPins(lessons: CampusLesson[], classNames: Map<string, string>): CampusPersonLocation[] {
  return lessons.flatMap((lesson) => {
    const room = getCampusRoomById(lesson.campus_room_id);
    if (!room || ['cancelled', 'cancelado', 'cancelada'].includes(lesson.status)) return [];
    return [{
      id: 'lesson-' + lesson.id,
      name: lesson.subject || 'Aula',
      role: 'aula' as const,
      blockId: room.blockId,
      room: room.label,
      campusRoomId: room.id,
      position: room.position,
      detail: [classNames.get(lesson.connect_class_id), lesson.scheduled_date,
        lesson.start_time.slice(0, 5) + '–' + lesson.end_time.slice(0, 5)].filter(Boolean).join(' · '),
    }];
  });
}
