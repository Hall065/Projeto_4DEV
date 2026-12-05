import { useEffect, useState } from 'react';
import { studentService, type StudentDashboardData } from '@/services/student.service';

export function useStudentDashboard(userId?: string, month?: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data: StudentDashboardData | null; failed: boolean } | null>(null);
  const key = JSON.stringify([userId, month, attempt]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void studentService.getDashboard(userId, month).then(
      (data) => { if (active) setResult({ key, data, failed: Boolean(data.frequenciaIndisponivel) }); },
      () => { if (active) setResult({ key, data: null, failed: true }); },
    );
    return () => { active = false; };
  }, [key, month, userId]);

  const current = result?.key === key ? result : null;
  return {
    loading: Boolean(userId && !current),
    data: current?.data ?? null,
    failed: current?.failed ?? false,
    retry: () => setAttempt((value) => value + 1),
  };
}
