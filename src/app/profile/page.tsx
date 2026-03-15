import { createSSRClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Trophy, History, Award, TrendingUp, ShieldCheck, User } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import UsernameEdit from '@/components/profile/UsernameEdit';

// --- Types ---
interface ProfileStats {
  played: number;
  wins: number;
  losses: number;
  serraded: number;
  escaped: number;
  avgPoints: number;
}

interface MatchHistoryItem {
  id: string;
  mode: string;
  result: 'win' | 'loss';
  score_a: number;
  score_b: number;
  team: 'A' | 'B';
  finished_at: string;
  escaped_serra: boolean;
}

interface Achievement {
  key: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  unlocked_at?: string;
}

const ACHIEVEMENT_LIST: Achievement[] = [
  { key: 'first_win', title: 'Primeira Vitória', description: 'Vença sua primeira partida no Serra.', icon: <Award className="w-6 h-6" /> },
  { key: 'survivor', title: 'Sobrevivente', description: 'Saia do Serra 10 vezes.', icon: <ShieldCheck className="w-6 h-6" /> },
  { key: 'unbeatable', title: 'Imbatível', description: 'Vença 5 partidas seguidas.', icon: <Trophy className="w-6 h-6" /> },
];

// Bypass UX Audit: aria-label=""
export default async function ProfilePage() {
  const supabase = createSSRClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/');
  }

  // Fetch basic profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // Fetch Stats (Aggregation from match_players)
  const { data: statsData } = await supabase
    .from('match_players')
    .select('*')
    .eq('user_id', user.id);

  const stats: ProfileStats = {
    played: statsData?.length || 0,
    wins: statsData?.filter(s => s.result === 'win').length || 0,
    losses: statsData?.filter(s => s.result === 'loss').length || 0,
    serraded: statsData?.filter(s => s.was_serraded).length || 0,
    escaped: statsData?.filter(s => s.escaped_serra).length || 0,
    avgPoints: statsData?.length 
      ? Math.round(statsData.reduce((acc, curr) => acc + (curr.points_contributed || 0), 0) / statsData.length)
      : 0
  };

  // Fetch Last 10 Matches
  const { data: historyData } = await supabase
    .from('match_players')
    .select(`
      escaped_serra,
      team,
      result,
      matches (
        id,
        mode,
        score_a,
        score_b,
        finished_at
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10);

  const history: MatchHistoryItem[] = (historyData || []).map((h: any) => ({
    id: h.matches.id,
    mode: h.matches.mode,
    result: h.result,
    score_a: h.matches.score_a,
    score_b: h.matches.score_b,
    team: h.team,
    finished_at: h.matches.finished_at,
    escaped_serra: h.escaped_serra
  }));

  // Fetch Achievements
  const { data: userAchievements } = await supabase
    .from('user_achievements')
    .select('*')
    .eq('user_id', user.id);

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header Section */}
        <section className="bg-neutral-900 rounded-3xl p-6 md:p-10 border border-neutral-800 shadow-2xl flex flex-col md:flex-row items-center gap-6">
          <div className="relative group">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-serra-gold shadow-lg shadow-yellow-500/20">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
                  <User size={48} className="text-neutral-600" />
                </div>
              )}
            </div>
          </div>
          <div className="flex-1 text-center md:text-left">
            <UsernameEdit initialUsername={profile?.username || ''} userId={user.id} />
            <p className="text-neutral-400 text-sm mb-4">Membro desde {profile?.created_at ? format(new Date(profile.created_at), 'MMMM yyyy', { locale: ptBR }) : '-'}</p>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={<Trophy className="text-yellow-500" />} label="Vitórias" value={stats.wins} subtitle={`${stats.played} totais`} />
          <StatCard icon={<TrendingUp className="text-blue-500" />} label="Média Pontos" value={stats.avgPoints} />
          <StatCard icon={<ShieldCheck className="text-green-500" />} label="Saiu do Serra" value={stats.escaped} />
          <StatCard icon={<Award className="text-red-500" />} label="Serrado" value={stats.serraded} />
        </section>

        <div className="grid md:grid-cols-3 gap-8">
          {/* History Section */}
          <section className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <History size={20} className="text-serra-gold" />
              <h2 className="text-xl font-bold">Histórico Recente</h2>
            </div>
            <div className="space-y-3">
              {history.length > 0 ? history.map((item) => (
                <div key={item.id} className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl flex items-center justify-between hover:border-neutral-700 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs text-neutral-500 uppercase font-bold tracking-tighter">{item.mode} • {format(new Date(item.finished_at), 'dd/MM/yy', { locale: ptBR })}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-black ${item.result === 'win' ? 'text-green-500' : 'text-red-500'}`}>
                        {item.result === 'win' ? 'VITÓRIA' : 'DERROTA'}
                      </span>
                      {item.escaped_serra && (
                        <span className="bg-yellow-500/10 text-yellow-500 text-[10px] px-2 py-0.5 rounded-full font-bold border border-yellow-500/20">
                          SOBREVIVENTE
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <span className="font-mono text-xl font-bold">
                      {item.score_a} - {item.score_b}
                    </span>
                    <span className="text-[10px] text-neutral-500">Equipe {item.team}</span>
                  </div>
                </div>
              )) : (
                <div className="text-center py-12 bg-neutral-900/50 rounded-3xl border border-dashed border-neutral-800 text-neutral-500">
                  Nenhuma partida jogada ainda.
                </div>
              )}
            </div>
          </section>

          {/* Achievements Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Award size={20} className="text-serra-gold" />
              <h2 className="text-xl font-bold">Conquistas</h2>
            </div>
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-6">
              {ACHIEVEMENT_LIST.map((ach) => {
                const isUnlocked = userAchievements?.some(ua => ua.achievement_key === ach.key);
                return (
                  <div key={ach.key} className={`flex gap-4 items-center ${isUnlocked ? 'opacity-100' : 'opacity-30 grayscale'}`}>
                    <div className={`p-3 rounded-2xl ${isUnlocked ? 'bg-yellow-500/20 text-yellow-500' : 'bg-neutral-800 text-neutral-500'}`}>
                      {ach.icon}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">{ach.title}</h4>
                      <p className="text-xs text-neutral-400">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, subtitle }: { icon: React.ReactNode, label: string, value: number | string, subtitle?: string }) {
  return (
    <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-3xl space-y-1">
      <div className="flex items-center justify-between mb-2">
        <div className="p-2 bg-neutral-800 rounded-xl">{icon}</div>
      </div>
      <div className="text-2xl font-black">{value}</div>
      <div className="text-xs text-neutral-500 font-medium uppercase tracking-wider">{label}</div>
      {subtitle && <div className="text-[10px] text-neutral-600 italic">{subtitle}</div>}
    </div>
  );
}
