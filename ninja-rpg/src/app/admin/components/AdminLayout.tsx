'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Users, 
  User, 
  Scroll, 
  Sword, 
  Package, 
  Trophy, 
  BarChart3, 
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  ChevronDown,
  Shield,
  Activity,
  Database,
  Crown,
  BookOpen,
  Zap
} from 'lucide-react';
import { AdminUser } from '../types/admin.types';

interface AdminLayoutProps {
  children: React.ReactNode;
  user: AdminUser;
  onLogout: () => void;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  permission?: {
    resource: string;
    action: string;
  };
  badge?: string;
  children?: NavItem[];
}

export default function AdminLayout({ children, user, onLogout }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const pathname = usePathname();

  // Verificar permissões do usuário
  const hasPermission = (permission?: { resource: string; action: string }) => {
    if (!permission) return true;
    
    // Super admin tem todas as permissões
    if (user.role.level >= 100) return true;
    
    return user.permissions.some(p => 
      p.resource === permission.resource && 
      p.actions.includes(permission.action as any)
    );
  };

  const navigation: NavItem[] = [
    {
      name: 'Dashboard',
      href: '/admin',
      icon: Home,
    },
    {
      name: 'Jogadores',
      href: '/admin/players',
      icon: Users,
      permission: { resource: 'players', action: 'read' },
      children: [
        { name: 'Lista de Jogadores', href: '/admin/players', icon: Users },
        { name: 'Personagens', href: '/admin/characters', icon: User },
        { name: 'Banimentos', href: '/admin/bans', icon: Shield },
      ]
    },
    {
      name: 'Missões',
      href: '/admin/quests',
      icon: Scroll,
      permission: { resource: 'quests', action: 'read' },
      children: [
        { name: 'Gerenciar Missões', href: '/admin/quests', icon: Scroll },
        { name: 'Objetivos', href: '/admin/quest-objectives', icon: Activity },
      ]
    },
    {
      name: 'Itens',
      href: '/admin/items',
      icon: Package,
      permission: { resource: 'items', action: 'read' },
      children: [
        { name: 'Gerenciar Itens', href: '/admin/items', icon: Package },
        { name: 'Categorias', href: '/admin/item-categories', icon: Database },
      ]
    },
    {
      name: 'Habilidades',
      href: '/admin/skills',
      icon: Zap,
      permission: { resource: 'skills', action: 'read' },
      children: [
        { name: 'Gerenciar Habilidades', href: '/admin/skills', icon: Zap },
        { name: 'Elementos', href: '/admin/elements', icon: Crown },
      ]
    },
    {
      name: 'Torneios',
      href: '/admin/tournaments',
      icon: Trophy,
      permission: { resource: 'tournaments', action: 'read' },
    },
    {
      name: 'Analytics',
      href: '/admin/analytics',
      icon: BarChart3,
      permission: { resource: 'analytics', action: 'read' },
      children: [
        { name: 'Visão Geral', href: '/admin/analytics', icon: BarChart3 },
        { name: 'Logs de Atividade', href: '/admin/activity-logs', icon: Activity },
        { name: 'Auditoria', href: '/admin/audit-logs', icon: FileText },
      ]
    },
    {
      name: 'Configurações',
      href: '/admin/settings',
      icon: Settings,
      permission: { resource: 'settings', action: 'read' },
      children: [
        { name: 'Sistema', href: '/admin/settings', icon: Settings },
        { name: 'Admin Users', href: '/admin/users', icon: Crown },
        { name: 'Roles & Permissões', href: '/admin/roles', icon: Shield },
      ]
    },
  ];

  // Filtrar navegação baseado em permissões
  const filteredNavigation = navigation.filter(item => hasPermission(item.permission));

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}>
        <div className="flex items-center justify-between h-16 px-6 bg-gray-800">
          <Link href="/admin" className="flex items-center space-x-3">
            <Crown className="h-8 w-8 text-yellow-400" />
            <span className="text-white font-bold text-lg">Admin Ninja</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        
        <nav className="mt-8 px-4">
          {filteredNavigation.map((item) => (
            <div key={item.name} className="mb-2">
              <Link
                href={item.href}
                className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                  isActive(item.href)
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="mr-3 h-5 w-5" />
                {item.name}
                {item.badge && (
                  <span className="ml-auto bg-red-500 text-white text-xs rounded-full px-2 py-1">
                    {item.badge}
                  </span>
                )}
              </Link>
              
              {item.children && (
                <div className="ml-8 mt-1 space-y-1">
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`block px-4 py-2 text-xs rounded-lg transition-colors ${
                        isActive(child.href)
                          ? 'bg-gray-800 text-white'
                          : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                      }`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <child.icon className="mr-2 h-4 w-4 inline" />
                      {child.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Overlay para mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="flex items-center justify-between h-16 px-6">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-gray-500 hover:text-gray-700"
              >
                <Menu className="h-6 w-6" />
              </button>
              
              <div className="ml-4 lg:ml-0 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar jogadores, missões, itens..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
                />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Notificações */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="relative text-gray-500 hover:text-gray-700"
                >
                  <Bell className="h-6 w-6" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    3
                  </span>
                </button>
                
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                    <div className="p-4 border-b border-gray-200">
                      <h3 className="text-sm font-medium text-gray-900">Notificações</h3>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      <div className="p-4 text-sm text-gray-600">
                        Nenhuma notificação nova
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Menu do usuário */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-3 text-gray-700 hover:text-gray-900"
                >
                  {user.avatar ? (
                    <img 
                      src={user.avatar} 
                      alt={user.name}
                      className="h-8 w-8 rounded-full"
                    />
                  ) : (
                    <div className="h-8 w-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                      {getInitials(user.name)}
                    </div>
                  )}
                  <span className="text-sm font-medium">{user.name}</span>
                  <ChevronDown className="h-4 w-4" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                    <div className="py-1">
                      <Link
                        href="/admin/profile"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        Meu Perfil
                      </Link>
                      <Link
                        href="/admin/settings"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        Configurações
                      </Link>
                      <hr className="my-1" />
                      <button
                        onClick={onLogout}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <LogOut className="mr-2 h-4 w-4 inline" />
                        Sair
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}