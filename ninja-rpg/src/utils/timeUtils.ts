export function formatTimeRemaining(minutes: number): string {
  if (minutes <= 0) return 'Expirado';
  
  if (minutes < 60) {
    return `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${remainingMinutes}m`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} minutos`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours} hora${hours > 1 ? 's' : ''}`;
  }
  
  return `${hours}h ${remainingMinutes}m`;
}

export function isTimeExpired(startTime: string, durationMinutes: number): boolean {
  const start = new Date(startTime).getTime();
  const now = Date.now();
  const elapsedMinutes = (now - start) / (1000 * 60);
  
  return elapsedMinutes >= durationMinutes;
}

export function getTimeRemaining(startTime: string, durationMinutes: number): number {
  const start = new Date(startTime).getTime();
  const now = Date.now();
  const elapsedMinutes = (now - start) / (1000 * 60);
  const remainingMinutes = durationMinutes - elapsedMinutes;
  
  return Math.max(0, remainingMinutes);
}