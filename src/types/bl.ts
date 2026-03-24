export interface BLRecord {
  id: string;
  user_id?: string;
  bl_number: string;
  carrier_name: string;
  eta: string;
  status: 'En tránsito' | 'Completado';
  created_at: string;
}
