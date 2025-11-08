import { create } from 'zustand'
import { toast } from 'sonner'

export interface Notification {
  id: string
  titulo: string
  mensagem: string
  tipo: 'info' | 'success' | 'warning' | 'error' | 'combat' | 'mission' | 'tournament' | 'diplomacy'
  timestamp: string
  lida: boolean
}

interface NotificationStore {
  notifications: Notification[]
  unreadCount: number
  isConnected: boolean
  eventSource: EventSource | null
  
  // Actions
  addNotification: (notification: Notification) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearNotifications: () => void
  connectToSSE: (userId: string) => void
  disconnectSSE: () => void
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isConnected: false,
  eventSource: null,

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: notification.lida ? state.unreadCount : state.unreadCount + 1
    }))

    // Show toast notification based on type
    const { tipo, titulo, mensagem } = notification
    
    switch (tipo) {
      case 'success':
        toast.success(titulo, { description: mensagem })
        break
      case 'warning':
        toast.warning(titulo, { description: mensagem })
        break
      case 'error':
        toast.error(titulo, { description: mensagem })
        break
      case 'combat':
        toast(titulo, { 
          description: mensagem,
          icon: '⚔️'
        })
        break
      case 'mission':
        toast(titulo, { 
          description: mensagem,
          icon: '📋'
        })
        break
      case 'tournament':
        toast(titulo, { 
          description: mensagem,
          icon: '🏆'
        })
        break
      case 'diplomacy':
        toast(titulo, { 
          description: mensagem,
          icon: '🤝'
        })
        break
      default:
        toast.info(titulo, { description: mensagem })
    }
  },

  markAsRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map(notif =>
        notif.id === id ? { ...notif, lida: true } : notif
      ),
      unreadCount: Math.max(0, state.unreadCount - 1)
    }))
  },

  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map(notif => ({ ...notif, lida: true })),
      unreadCount: 0
    }))
  },

  clearNotifications: () => {
    set({
      notifications: [],
      unreadCount: 0
    })
  },

  connectToSSE: (userId) => {
    const { eventSource, isConnected } = get()
    
    if (isConnected || eventSource) {
      return // Already connected
    }

    try {
      const es = new EventSource('/api/notifications')
      
      es.onopen = () => {
        set({ isConnected: true, eventSource: es })
        console.log('Connected to SSE notifications')
      }

      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          
          if (data.type === 'notification') {
            get().addNotification({
              id: data.id,
              titulo: data.titulo,
              mensagem: data.mensagem,
              tipo: data.tipo || 'info',
              timestamp: data.timestamp,
              lida: false
            })
          }
        } catch (error) {
          console.error('Error parsing SSE message:', error)
        }
      }

      es.onerror = (error) => {
        console.error('SSE error:', error)
        set({ isConnected: false })
        
        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
          const { eventSource: currentES } = get()
          if (!currentES || currentES.readyState === EventSource.CLOSED) {
            get().connectToSSE(userId)
          }
        }, 5000)
      }
    } catch (error) {
      console.error('Error connecting to SSE:', error)
      set({ isConnected: false })
    }
  },

  disconnectSSE: () => {
    const { eventSource } = get()
    
    if (eventSource) {
      eventSource.close()
      set({ 
        eventSource: null, 
        isConnected: false 
      })
    }
  }
}))