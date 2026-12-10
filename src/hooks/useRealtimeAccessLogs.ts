import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { AccessLog, getAccessLogs } from '@/api/AccessApi';

// Supabase solo avisa que hubo un acceso nuevo. Los datos se piden al back,
// con login, para que las tablas no tengan que ser públicas.
export function useRealtimeAccessLogs(branchId?: number) {
  const [newLogs, setNewLogs] = useState<AccessLog[]>([]);

  useEffect(() => {
    setNewLogs([]);
    if (!branchId) return;

    let activo = true;
    const pendientes = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const cargar = async () => {
      timer = null;
      const ids = new Set(pendientes);
      pendientes.clear();
      try {
        const logs = await getAccessLogs({ branchId, limit: 100 });
        const nuevos = logs.filter((log) => ids.has(log.id));
        if (!activo || nuevos.length === 0) return;
        setNewLogs((prev) => [
          ...nuevos.filter((n) => !prev.some((log) => log.id === n.id)),
          ...prev,
        ]);
      } catch (error) {
        console.error('Error processing realtime log:', error);
      }
    };

    const subscription = supabase
      .channel(`access-logs-changes-${branchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'registros_acceso',
          filter: `sucursal_id=eq.${branchId}`,
        },
        (payload) => {
          const id = (payload.new as { id?: number }).id;
          if (id === undefined) return;
          pendientes.add(id.toString());
          // Varios accesos seguidos se piden juntos
          if (!timer) timer = setTimeout(cargar, 300);
        }
      )
      .subscribe();

    return () => {
      activo = false;
      if (timer) clearTimeout(timer);
      supabase.removeChannel(subscription);
    };
  }, [branchId]);

  // Función para limpiar los logs nuevos (usar después de agregarlos a la lista principal)
  const clearNewLogs = () => {
    setNewLogs([]);
  };

  return {
    newLogs,
    clearNewLogs,
  };
}
