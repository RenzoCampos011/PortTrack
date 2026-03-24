'use client';

import { BLRecord } from '@/types/bl';
import { Badge } from '@/components/ui/badge';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Ship, Calendar, Hash, Building2, Package } from 'lucide-react';

interface BLTableProps {
  records: BLRecord[];
  isLoading: boolean;
}

// 👇 1. Protegemos la función para que no se vuelva loca si recibe un "null"
function formatETA(eta: string | null | undefined): string {
  if (!eta) return 'Pendiente / Sin fecha'; // El mensaje a mostrar si es null

  const date = new Date(eta);
  
  // Por si llega texto que no es fecha
  if (isNaN(date.getTime())) return 'Fecha no válida'; 

  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    // Puedes quitar la hora y minutos si Gemini solo te devuelve "YYYY-MM-DD"
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ❌ Eliminamos la función getStatus() porque ahora leeremos la BD directamente

export function BLTable({ records, isLoading }: BLTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-800/60 bg-slate-900/50 backdrop-blur-sm overflow-hidden">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-800/40">
          <Package className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-slate-200">Seguimiento de BLs</h3>
        </div>
        <div className="p-4">
          <TableSkeleton rows={5} />
        </div>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800/60 bg-slate-900/50 backdrop-blur-sm overflow-hidden">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-800/40">
          <Package className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-slate-200">Seguimiento de BLs</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-16 px-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/60 ring-1 ring-slate-700/40 mb-4">
            <Ship className="h-7 w-7 text-slate-600" />
          </div>
          <p className="text-slate-400 font-medium">No hay datos de BL</p>
          <p className="text-sm text-slate-600 mt-1">
            Sube archivos PDF para comenzar el seguimiento
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800/60 bg-slate-900/50 backdrop-blur-sm overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-800/40">
        <Package className="h-5 w-5 text-indigo-400" />
        <h3 className="font-semibold text-slate-200">Seguimiento de BLs</h3>
        <span className="ml-auto text-xs text-slate-500 bg-slate-800/60 px-2.5 py-1 rounded-full">
          {records.length} registro(s)
        </span>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800/40">
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Hash className="h-3.5 w-3.5" />
                  Número de BL
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5" />
                  Naviera
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5" />
                  ETA
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Estado
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/30">
            {records.map((record, index) => {
              // 👇 2. Ahora leemos el estado REAL que guardamos en Supabase
              const status = record.status || 'En tránsito'; 
              
              return (
                <tr
                  key={record.id}
                  className="group hover:bg-slate-800/30 transition-colors duration-150"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm font-semibold text-slate-200 bg-slate-800/50 px-2 py-0.5 rounded">
                      {record.bl_number}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-300">
                    {record.carrier_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {formatETA(record.eta)}
                  </td>
                  <td className="px-6 py-4">
                    {/* 👇 3. El Badge se pinta según el texto exacto que viene de BD */}
                    <Badge variant={status === 'En tránsito' ? 'transit' : 'completed'}>
                      {status}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden divide-y divide-slate-800/30">
        {records.map((record) => {
          // 👇 Aplicamos lo mismo para la vista móvil
          const status = record.status || 'En tránsito';
          
          return (
            <div key={record.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-slate-200 bg-slate-800/50 px-2 py-0.5 rounded">
                  {record.bl_number}
                </span>
                <Badge variant={status === 'En tránsito' ? 'transit' : 'completed'}>
                  {status}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-slate-500 text-xs">Naviera</span>
                  <p className="text-slate-300">{record.carrier_name}</p>
                </div>
                <div>
                  <span className="text-slate-500 text-xs">ETA</span>
                  <p className="text-slate-400">{formatETA(record.eta)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}