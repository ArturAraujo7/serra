import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { User } from '@supabase/supabase-js';

// Profile representation matching our new SQL migration
export interface UserProfile {
  id: string;
  username: string;
  avatar_url: string;
}

const supabase = createClient();

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Use a ref to track if initialization has ALREADY happened across re-renders
  // though for a singleton hook this is usually managed by the lifecycle
  const initRef = useRef(false);

  const fetchProfile = async (userId: string) => {
    console.log(`useAuth: Fetching profile for ${userId}...`);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .eq('id', userId)
        .single();
        
      if (error) {
        console.warn('useAuth: Profile not found or error:', error.message);
        setProfile(null);
        return;
      }
      
      if (data) {
        console.log('useAuth: Profile loaded:', data.username);
        setProfile(data as UserProfile);
      }
    } catch (e: any) {
      console.error('useAuth: Exception in fetchProfile:', e.message);
      setProfile(null);
    }
  };

  const refreshSession = useCallback(async () => {
    console.log('useAuth: Refreshing session...');
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
    if (session?.user) {
      await fetchProfile(session.user.id);
    }
    setLoading(false);
    return session?.user;
  }, []);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    console.log('useAuth: Starting initialization...');
    
    // Subscribe to events first so we don't miss anything that happens during getSession
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('useAuth: Auth event received:', event, session?.user?.id);
        
        // Always sync user state
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user.id);
        } else {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    // Initial check
    refreshSession();

    // Safety Timeout
    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 5000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeoutId);
    };
  }, [refreshSession]);

  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  const signOut = async () => {
    console.log('useAuth: SignOut initiated...');
    try {
      setUser(null);
      setProfile(null);
      await supabase.auth.signOut();
    } catch (err: any) {
      console.error('useAuth: Error during signOut:', err.message);
      setUser(null);
      setProfile(null);
    }
  };

  const signInAnonymously = async () => {
    console.log('useAuth: SignIn Anonymously initiated...');
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      console.log('useAuth: Anonymous Sign-In successful:', data.user?.id);
      return data;
    } catch (err: any) {
      console.error('useAuth: Error during anonymous sign-in:', err.message);
      throw err;
    }
  };

  return {
    user,
    profile, 
    loading,
    signInWithGoogle,
    signInAnonymously,
    signOut,
    refreshSession,
  };
}
