// Mock data generators for BL simulation

const carriers = [
  'Maersk', 'MSC', 'CMA CGM', 'Hapag-Lloyd', 'COSCO',
  'Evergreen', 'ONE', 'Yang Ming', 'HMM', 'ZIM',
];

function randomBLNumber(): string {
  const prefix = ['MSKU', 'MSCU', 'CMAU', 'HLCU', 'COSU', 'EISU', 'ONEY', 'YMLU', 'HMMU', 'ZIMU'];
  const chosen = prefix[Math.floor(Math.random() * prefix.length)];
  const number = Math.floor(Math.random() * 9000000 + 1000000);
  return `${chosen}${number}`;
}

function randomETA(): string {
  const now = new Date();
  // Generate ETA between -5 days (already arrived) and +30 days (in transit)
  const offsetDays = Math.floor(Math.random() * 35) - 5;
  const eta = new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000);
  return eta.toISOString();
}

function randomCarrier(): string {
  return carriers[Math.floor(Math.random() * carriers.length)];
}

export function generateMockBLData(fileCount: number) {
  return Array.from({ length: fileCount }, () => {
    const eta = randomETA();
    const isCompleted = new Date(eta) <= new Date();
    return {
      id: crypto.randomUUID(),
      bl_number: randomBLNumber(),
      carrier_name: randomCarrier(),
      eta,
      status: (isCompleted ? 'Completado' : 'En tránsito') as 'Completado' | 'En tránsito',
      created_at: new Date().toISOString(),
    };
  });
}

export function generateInitialMockData(count: number = 8) {
  return generateMockBLData(count);
}
