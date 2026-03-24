'use client';

import { useCallback, useState } from 'react';
import { Upload, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BLRecord } from '@/types/bl';
import { cn } from '@/lib/utils';
import { createBrowserClient } from '@supabase/ssr';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface DropZoneProps {
  onFilesProcessed: (records: BLRecord[]) => void;
}

export function DropZone({ onFilesProcessed }: DropZoneProps) {
  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileCount, setFileCount] = useState(0);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const validFiles = Array.from(files).filter(
        (file) =>
          file.type === 'application/pdf' ||
          file.name.toLowerCase().endsWith('.pdf') ||
          file.type.startsWith('image/') ||
          file.name.toLowerCase().match(/\.(jpg|jpeg|png)$/)
      );

      if (validFiles.length === 0) {
        toast.error('Formato no válido', {
          description: 'Por favor, sube archivos PDF o imágenes (JPG/PNG).',
        });
        return;
      }

      setFileCount(validFiles.length);
      setIsProcessing(true);
      setCurrentFileIndex(0);

      const recordsProcesados: BLRecord[] = [];

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        setCurrentFileIndex(i + 1);

        try {
          const formData = new FormData();
          formData.append('file', file);

          const response = await fetch('/api/procesar-bl', {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            throw new Error(`Error en el servidor al procesar ${file.name}`);
          }

          const apiData = await response.json();

          const {
            data: { session },
            error: authError,
          } = await supabase.auth.getSession();
          const user = session?.user;

          if (authError || !user) {
            console.error('Error de sesión:', authError);
            throw new Error(
              'No se encontró la sesión. Por favor, recarga la página o vuelve a iniciar sesión.'
            );
          }

          // 1. LIMPIEZA EXTREMA DE FECHA (El filtro anti-errores)
          let fechaLimpia = null;
          
          if (
            apiData.eta &&
            apiData.eta !== 'Fecha no encontrada' &&
            apiData.eta !== 'null' &&
            String(apiData.eta).trim() !== ''
          ) {
            // Intentamos crear la fecha
            const fechaParseada = new Date(apiData.eta);
            
            // Verificamos si es una fecha válida en JavaScript (evita el "Invalid Date")
            if (!isNaN(fechaParseada.getTime())) {
              // Convertimos a formato ISO para que Supabase lo entienda perfectamente
              fechaLimpia = fechaParseada.toISOString();
            }
          }

          // 2. Lógica inteligente del Estado (Status)
          let statusFinal = 'En tránsito'; // Por defecto

          if (fechaLimpia) {
            const fechaEta = new Date(fechaLimpia);
            const hoy = new Date();

            // Comparamos solo los días (ignoramos la hora)
            fechaEta.setHours(0, 0, 0, 0);
            hoy.setHours(0, 0, 0, 0);

            if (fechaEta < hoy) {
              statusFinal = 'Completado';
            }
          }

          // 3. Armamos el registro base forzando el NULL si no hay fecha válida
          const nuevoRegistro = {
            user_id: user.id,
            bl_number: apiData.bl_number || 'Desconocido',
            carrier_name: apiData.scac || 'Desconocido',
            status: statusFinal,
            eta: fechaLimpia, // Aquí enviará la fecha válida o un NULL explícito
          };

          console.log('📝 Enviando a Supabase:', nuevoRegistro);

          const { data: insertedData, error: dbError } = await supabase
            .from('bl_tracking')
            .insert(nuevoRegistro)
            .select()
            .single();

          if (dbError) throw dbError;

          if (insertedData) {
            recordsProcesados.push(insertedData as unknown as BLRecord);
          }
        } catch (error: any) {
          console.error(`Error procesando archivo ${file.name}:`, error);
          toast.error(`Error con ${file.name}`, {
            description:
              error.message || 'Error desconocido al procesar el archivo.',
          });
        }

        if (i < validFiles.length - 1) {
          await delay(4000);
        }
      }

      if (recordsProcesados.length > 0) {
        onFilesProcessed(recordsProcesados);
        toast.success(
          `${recordsProcesados.length} archivo(s) guardado(s) con éxito`,
          {
            description: 'Revisa la tabla para ver los resultados actualizados.',
          }
        );
      }

      setIsProcessing(false);
      setFileCount(0);
      setCurrentFileIndex(0);
    },
    [onFilesProcessed, supabase]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files);
      }
    },
    [processFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        processFiles(e.target.files);
      }
    },
    [processFiles]
  );

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'relative group rounded-2xl border-2 border-dashed p-8 md:p-12 text-center transition-all duration-300 cursor-pointer',
        isDragging
          ? 'border-indigo-400 bg-indigo-500/10 scale-[1.02] shadow-2xl shadow-indigo-500/20'
          : 'border-slate-700/50 bg-slate-900/30 hover:border-slate-600/60 hover:bg-slate-800/30',
        isProcessing && 'pointer-events-none'
      )}
    >
      <input
        type="file"
        accept=".pdf,image/png,image/jpeg,image/jpg"
        multiple
        onChange={handleFileInput}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        disabled={isProcessing}
      />

      {isProcessing ? (
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-indigo-500/20 animate-ping" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
              <Loader2 className="h-8 w-8 text-white animate-spin" />
            </div>
          </div>
          <div>
            <p className="text-lg font-semibold text-white">
              Procesando con IA...
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Analizando archivo {currentFileIndex} de {fileCount}
            </p>
          </div>
          <div className="w-48 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
              style={{ width: `${(currentFileIndex / fileCount) * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800/80 ring-1 ring-slate-700/50 group-hover:ring-indigo-500/30 group-hover:bg-slate-800 transition-all duration-300">
            {isDragging ? (
              <FileText className="h-8 w-8 text-indigo-400 animate-bounce" />
            ) : (
              <div className="flex gap-1">
                <FileText className="h-6 w-6 text-slate-400 group-hover:text-indigo-400 transition-colors" />
                <ImageIcon className="h-6 w-6 text-slate-400 group-hover:text-violet-400 transition-colors" />
              </div>
            )}
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-200">
              {isDragging
                ? 'Suelta tus archivos aquí'
                : 'Arrastra tus PDFs o Imágenes aquí'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              o{' '}
              <span className="text-indigo-400 underline underline-offset-2">
                haz clic para explorar
              </span>{' '}
              · Soporta PDF, JPG y PNG
            </p>
          </div>
        </div>
      )}
    </div>
  );
}