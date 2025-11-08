'use server';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminUser, AdminRole, Permission } from '../types/admin.types';

// Configuração do Supabase
export async function createSupabaseClient() {
  const cookieStore = await cookies();
  
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: any) {
          cookieStore.set({ name, value: '', ...options });
        },
      },
    }
  );
}

// Funções de autenticação
export async function getCurrentAdminUser(): Promise<AdminUser | null> {
  const supabase = await createSupabaseClient();
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      return null;
    }

    // Verificar se o usuário tem permissões de admin
    const { data: adminData, error: adminError } = await supabase
      .from('admin_users')
      .select(`
        *,
        admin_roles(*)
      `)
      .eq('id', user.id)
      .single();

    if (adminError || !adminData) {
      return null;
    }

    // Buscar permissões do role
    const { data: permissionsData, error: permissionsError } = await supabase
      .from('admin_permissions')
      .select('*')
      .eq('role_id', adminData.role_id);

    if (permissionsError) {
      console.error('Erro ao buscar permissões:', permissionsError);
    }

    return {
      id: adminData.id,
      email: user.email || '',
      name: adminData.name || user.email || '',
      role: {
        id: adminData.admin_roles.id,
        name: adminData.admin_roles.name,
        level: adminData.admin_roles.level,
        permissions: permissionsData || [],
        description: adminData.admin_roles.description,
        isActive: adminData.admin_roles.is_active
      },
      avatar: adminData.avatar || user.user_metadata?.avatar_url,
      isActive: adminData.is_active,
      lastLoginAt: adminData.last_login_at,
      createdAt: adminData.created_at,
      updatedAt: adminData.updated_at,
      permissions: permissionsData || []
    };
  } catch (error) {
    console.error('Erro ao buscar usuário admin:', error);
    return null;
  }
}

export async function requireAdminAuth(): Promise<AdminUser> {
  const user = await getCurrentAdminUser();
  
  if (!user) {
    redirect('/admin/login');
  }

  if (!user.isActive) {
    redirect('/admin/access-denied');
  }

  return user;
}

export async function requireAdminPermission(
  resource: string,
  action: string
): Promise<boolean> {
  const user = await getCurrentAdminUser();
  
  if (!user) {
    return false;
  }

  // Super admin tem todas as permissões
  if (user.role.level >= 100) {
    return true;
  }

  // Verificar permissões específicas
  const hasPermission = user.permissions.some(permission => 
    permission.resource === resource && 
    permission.actions.includes(action as any)
  );

  return hasPermission;
}

export async function loginAdmin(email: string, password: string): Promise<{
  success: boolean;
  user?: AdminUser;
  error?: string;
}> {
  const supabase = await createSupabaseClient();
  
  try {
    // Autenticar com Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (!data.user) {
      return { success: false, error: 'Usuário não encontrado' };
    }

    // Verificar se é um admin
    const { data: adminData, error: adminError } = await supabase
      .from('admin_users')
      .select(`
        *,
        admin_roles(*)
      `)
      .eq('id', data.user.id)
      .single();

    if (adminError || !adminData) {
      // Fazer logout se não for admin
      await supabase.auth.signOut();
      return { success: false, error: 'Acesso não autorizado' };
    }

    if (!adminData.is_active) {
      await supabase.auth.signOut();
      return { success: false, error: 'Conta desativada' };
    }

    // Atualizar último login
    await supabase
      .from('admin_users')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', data.user.id);

    // Buscar permissões
    const { data: permissionsData } = await supabase
      .from('admin_permissions')
      .select('*')
      .eq('role_id', adminData.role_id);

    const adminUser: AdminUser = {
      id: adminData.id,
      email: data.user.email || '',
      name: adminData.name || data.user.email || '',
      role: {
        id: adminData.admin_roles.id,
        name: adminData.admin_roles.name,
        level: adminData.admin_roles.level,
        permissions: permissionsData || [],
        description: adminData.admin_roles.description,
        isActive: adminData.admin_roles.is_active
      },
      avatar: adminData.avatar || data.user.user_metadata?.avatar_url,
      isActive: adminData.is_active,
      lastLoginAt: adminData.last_login_at,
      createdAt: adminData.created_at,
      updatedAt: adminData.updated_at,
      permissions: permissionsData || []
    };

    return { success: true, user: adminUser };
  } catch (error) {
    console.error('Erro no login:', error);
    return { success: false, error: 'Erro interno no servidor' };
  }
}

export async function logoutAdmin(): Promise<{ success: boolean }> {
  const supabase = await createSupabaseClient();
  
  try {
    await supabase.auth.signOut();
    return { success: true };
  } catch (error) {
    console.error('Erro no logout:', error);
    return { success: false };
  }
}

// Funções auxiliares
export function hasPermission(
  user: AdminUser | null,
  resource: string,
  action: string
): boolean {
  if (!user) return false;
  
  // Super admin tem todas as permissões
  if (user.role.level >= 100) {
    return true;
  }

  return user.permissions.some(permission => 
    permission.resource === resource && 
    permission.actions.includes(action as any)
  );
}

export function getRoleLevel(roleName: string): number {
  const roleMap: Record<string, number> = {
    'super_admin': 100,
    'admin_senior': 90,
    'admin': 70,
    'moderator': 50,
    'support': 30,
  };
  
  return roleMap[roleName] || 0;
}