-- The report email is about to answer only to the server, so its trigger has to use
-- the server's key. It carried the public one, written out in the function.
create or replace function public._notify_report_insert()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  perform public.invoke_edge_function('report-alert', jsonb_build_object('id', new.id), 'report-alert', 20000);
  return new;
exception when others then
  -- A report must be saved even when its email cannot be sent.
  raise warning 'report-alert not sent for report %: %', new.id, sqlerrm;
  return new;
end;
$function$;
