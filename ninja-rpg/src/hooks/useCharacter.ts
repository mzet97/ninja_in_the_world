import { useState, useEffect } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase';

export interface Character {
  id: string;
  name: string;
  village: string;
  style: string;
  element: string;
  level: number;
  experience: number;
  ryo: number;
  health: number;
  max_health: number;
  chakra: number;
  max_chakra: number;
  attack: number;
  defense: number;
  speed: number;
  created_at: string;
}

export function useCharacter() {
  const [currentCharacter, setCurrentCharacter] = useState<Character | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCharacter = async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        
        // Get current user
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          setLoading(false);
          return;
        }

        // Load character data
        const { data, error } = await supabase
          .from('characters')
          .select('*')
          .eq('user_id', session.user.id)
          .single();

        if (error) {
          console.error('Error loading character:', error);
          setError(error.message);
        } else if (data) {
          setCurrentCharacter(data as Character);
        }
      } catch (err) {
        console.error('Error loading character:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    loadCharacter();
  }, []);

  const refreshCharacter = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      if (error) {
        console.error('Error refreshing character:', error);
        setError(error.message);
      } else if (data) {
        setCurrentCharacter(data as Character);
      }
    } catch (err) {
      console.error('Error refreshing character:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  return {
    currentCharacter,
    loading,
    error,
    refreshCharacter
  };
}