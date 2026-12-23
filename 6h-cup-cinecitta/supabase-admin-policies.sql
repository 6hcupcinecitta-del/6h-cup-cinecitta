-- 6H CUP CINECITTA - policy area organizzatori
-- Esegui nel SQL Editor di Supabase dopo lo script iniziale.
-- Solo 6hcup.cinecitta@gmail.com può aggiornare i risultati.
-- La lettura pubblica resta consentita per il sito.

drop policy if exists "Admin can update matches" on public.matches;
create policy "Admin can update matches"
on public.matches
for update
to authenticated
using ((auth.jwt() ->> 'email') = '6hcup.cinecitta@gmail.com')
with check ((auth.jwt() ->> 'email') = '6hcup.cinecitta@gmail.com');

drop policy if exists "Admin can update teams" on public.teams;
create policy "Admin can update teams"
on public.teams
for update
to authenticated
using ((auth.jwt() ->> 'email') = '6hcup.cinecitta@gmail.com')
with check ((auth.jwt() ->> 'email') = '6hcup.cinecitta@gmail.com');
