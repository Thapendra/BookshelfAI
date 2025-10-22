-- Create a SECURITY DEFINER function to insert into ai_results bypassing RLS
-- WARNING: Demo/prototype only. Review before production.

create or replace function public.fn_insert_ai_results(
  p_document_id uuid,
  p_summary text,
  p_faqs jsonb,
  p_flowchart text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.ai_results (document_id, summary, faqs, flowchart)
  values (p_document_id, p_summary, p_faqs, p_flowchart)
  on conflict (document_id) do update
    set summary = excluded.summary,
        faqs = excluded.faqs,
        flowchart = excluded.flowchart;
end;
$$;

revoke all on function public.fn_insert_ai_results(uuid, text, jsonb, text) from public;
grant execute on function public.fn_insert_ai_results(uuid, text, jsonb, text) to anon, authenticated;
