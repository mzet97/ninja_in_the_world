import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Currency formatting
export function formatCurrency(amount: number, currency: string = 'zeni'): string {
  const formatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
  
  const symbol = currency === 'koune' ? '₭' : currency === 'ryou' ? 'ℝ' : 'ℤ'
  return `${symbol} ${formatter.format(amount).replace('R$', '')}`
}

// Experience formatting
export function formatExperience(exp: number): string {
  if (exp >= 1000000) {
    return `${(exp / 1000000).toFixed(1)}M`
  } else if (exp >= 1000) {
    return `${(exp / 1000).toFixed(1)}K`
  }
  return exp.toString()
}

// Duration formatting
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`
  }
  return `${secs}s`
}

// Level calculation based on experience
export function calculateLevel(experience: number): number {
  return Math.floor(Math.sqrt(experience / 100)) + 1
}

// Experience required for next level
export function experienceForLevel(level: number): number {
  return Math.pow(level - 1, 2) * 100
}

// Rarity color mapping
export function getRarityColor(rarity: string): string {
  const colors = {
    comum: 'text-gray-500',
    incomum: 'text-green-500',
    raro: 'text-blue-500',
    epico: 'text-purple-500',
    lendario: 'text-orange-500',
    mitico: 'text-red-500',
  }
  return colors[rarity as keyof typeof colors] || 'text-gray-500'
}

// Village color mapping
export function getVillageColor(village: string): string {
  const colors = {
    fogo: 'text-red-600',
    agua: 'text-blue-600',
    terra: 'text-yellow-600',
    ar: 'text-green-600',
    raio: 'text-purple-600',
  }
  return colors[village as keyof typeof colors] || 'text-gray-600'
}

// Debounce function
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      func(...args)
    }
    
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Throttle function
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean
  
  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// Generate random ID
export function generateId(): string {
  return Math.random().toString(36).substr(2, 9)
}

// Format date
export function formatDate(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Get time ago
export function getTimeAgo(date: string | Date): string {
  const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000)
  
  if (seconds < 60) return 'agora'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutos atrás`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} horas atrás`
  if (seconds < 2592000) return `${Math.floor(seconds / 86400)} dias atrás`
  if (seconds < 31536000) return `${Math.floor(seconds / 2592000)} meses atrás`
  return `${Math.floor(seconds / 31536000)} anos atrás`
}

// Validate email
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Validate password
export function isValidPassword(password: string): boolean {
  return password.length >= 8 && 
         /[A-Z]/.test(password) && 
         /[a-z]/.test(password) && 
         /[0-9]/.test(password)
}

// Deep clone object
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T
  if (Array.isArray(obj)) return obj.map(item => deepClone(item)) as unknown as T
  
  const cloned = {} as T
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloned[key] = deepClone(obj[key])
    }
  }
  return cloned
}

// Capitalize first letter
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

// Truncate text
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Generate random number in range
export function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// Check if value is empty
export function isEmpty(value: any): boolean {
  return value == null || value === '' || (Array.isArray(value) && value.length === 0)
}

// Sleep function
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}