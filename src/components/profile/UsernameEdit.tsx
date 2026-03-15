'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Edit2, Check, X, Loader2 } from 'lucide-react';

interface UsernameEditProps {
  initialUsername: string;
  userId: string;
}

export default function UsernameEdit({ initialUsername, userId }: UsernameEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState(initialUsername || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!username.trim() || username === initialUsername) {
      setIsEditing(false);
      return;
    }

    setLoading(true);
    setError(null);

    const supabase = createClient();
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ username: username.trim() })
        .eq('id', userId);

      if (updateError) throw updateError;
      
      setIsEditing(false);
      // Refresh the page to show latest data from server
      window.location.reload();
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar username');
    } finally {
      setLoading(false);
    }
  };

  if (isEditing) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <input
            aria-label="Username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="bg-neutral-800 border border-neutral-700 text-white px-3 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-serra-gold text-lg font-bold"
            autoFocus
            maxLength={20}
          />
          <button
            onClick={handleSave}
            disabled={loading}
            className="p-2 bg-green-600 hover:bg-green-700 rounded-lg text-white disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
          </button>
          <button
            onClick={() => setIsEditing(false)}
            disabled={loading}
            className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>
        {error && <span className="text-red-500 text-xs font-medium">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row items-center gap-2 md:gap-4">
      <h1 className="text-3xl font-bold">{username || 'Usuário'}</h1>
      <button
        onClick={() => setIsEditing(true)}
        className="text-neutral-500 hover:text-white transition-colors"
        title="Editar Username"
      >
        <Edit2 size={18} />
      </button>
    </div>
  );
}
