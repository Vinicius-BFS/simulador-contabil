const SUPABASE_URL = "https://jrgfnircytvwggibssha.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpyZ2ZuaXJjeXR2d2dnaWJzc2hhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3MjQ0NzksImV4cCI6MjExNDMwMDQ3OX0.4Hp2wmGyB6qqlds0sUdc0Qkh-6VoOfhU-DTed7CSsMc";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

async function salvarProgressoNuvem(userId, state) {
  if (!userId || !supabaseClient) return;
  const { error } = await supabaseClient.from("user_progress").upsert({
    user_id: userId,
    state,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("Erro ao salvar no Supabase:", error);
  }
}

async function carregarProgressoNuvem(userId) {
  if (!userId || !supabaseClient) return null;
  const { data, error } = await supabaseClient
    .from("user_progress")
    .select("state")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data.state;
}

async function carregarQuestoesNuvem() {
  if (!supabaseClient) return [];
  const { data, error } = await supabaseClient.from("questions").select("*");
  if (error || !data) return [];
  return data.map((q) => ({
    id: q.id,
    subjectId: q.subject_id,
    text: q.text,
    options: q.options,
    answer: q.answer,
    hint: q.hint,
    summary: q.summary,
  }));
}
