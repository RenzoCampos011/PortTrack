'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DropZone } from '@/components/drop-zone';
import { BLTable } from '@/components/bl-table';
import { Button } from '@/components/ui/button';
import { BLRecord } from '@/types/bl';
import { exportToExcel } from '@/lib/export';
import { toast } from 'sonner';
import { RefreshCw, Download, BarChart3, Ship, Clock, CheckCircle2 } from 'lucide-react';

// 👇 1. Importamos el cliente especial y seguro para Next.js
import { createBrowserClient } from '@supabase/ssr';

export default function DashboardPage() {
  // 👇 2. Inicializamos Supabase DENTRO del componente para que lea siempre la sesión actual
  const [supabase] = useState(() => 
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [records, setRecords] = useState<BLRecord[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const router = useRouter();

  const fetchRecords = useCallback(async () => {
    try {
      // Usamos getSession() que es más seguro que getUser() para leer cookies en Next.js
      const { data: { session }, error: authError } = await supabase.auth.getSession();
      const user = session?.user;
      
      if (authError || !user) {
        router.push('/login'); // Redirigimos si no hay sesión
        return;
      }

      // Buscamos los BLs exclusivamente de este usuario
      const { data, error } = await supabase
        .from('bl_tracking')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setRecords(data as unknown as BLRecord[]);
    } catch (error: any) {
      console.error('Error cargando historial:', error);
      toast.error('Error al cargar datos', {
        description: 'No se pudo conectar con la base de datos.',
      });
    } finally {
      setIsInitialLoad(false);
      setIsRefreshing(false);
    }
  }, [router, supabase]); // Agregamos supabase a las dependencias

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleFilesProcessed = useCallback((newRecords: BLRecord[]) => {
    // Cuando subimos un archivo, en lugar de solo inyectarlo, forzamos 
    // una recarga limpia para asegurar que todo esté sincronizado.
    fetchRecords();
  }, [fetchRecords]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchRecords();
    toast.success('Datos actualizados', {
      description: 'La tabla se ha sincronizado con la base de datos.',
    });
  }, [fetchRecords]);

  const handleExport = useCallback(() => {
    if (records.length === 0) {
      toast.error('No hay datos para exportar');
      return;
    }
    exportToExcel(records);
    toast.success('Archivo descargado', {
      description: 'El historial se ha exportado como archivo Excel.',
    });
  }, [records]);

  const totalBLs = records.length;
  const inTransit = records.filter((r) => r.status === 'En tránsito').length;
  const completed = records.filter((r) => r.status === 'Completado').length;

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Dashboard</h2>
        <p className="mt-1 text-sm text-slate-400">
          Gestiona y monitorea tus Bills of Lading en tiempo real
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/60 bg-slate-900/50 p-5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 ring-1 ring-indigo-500/20">
              <BarChart3 className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total BLs</p>
              <p className="text-2xl font-bold text-white">{totalBLs}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/60 bg-slate-900/50 p-5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 ring-1 ring-amber-500/20">
              <Clock className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">En Tránsito</p>
              <p className="text-2xl font-bold text-white">{inTransit}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/60 bg-slate-900/50 p-5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Completados</p>
              <p className="text-2xl font-bold text-white">{completed}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Drop Zone */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Ship className="h-5 w-5 text-indigo-400" />
          <h3 className="text-lg font-semibold text-slate-200">Cargar documentos</h3>
        </div>
        <DropZone onFilesProcessed={handleFilesProcessed} />
      </section>

      {/* Table Section */}
      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-200">Seguimiento</h3>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExport}
              disabled={records.length === 0}
            >
              <Download className="h-4 w-4" />
              Descargar Historial
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              Actualizar
            </Button>
          </div>
        </div>
        <BLTable records={records} isLoading={isRefreshing || isInitialLoad} />
      </section>
    </div>
  );
}