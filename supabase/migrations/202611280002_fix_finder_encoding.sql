-- Repair double-encoded UTF-8 en-dashes in finder_options using pure ASCII chr(8211)
update public.finder_options
set
  label_id = 'Rp 2 ' || chr(8211) || ' 5 jt',
  label_en = 'Rp 2' || chr(8211) || '5M'
where budget_max = 5000000;

update public.finder_options
set
  label_id = 'Rp 5 ' || chr(8211) || ' 15 jt',
  label_en = 'Rp 5' || chr(8211) || '15M'
where budget_max = 15000000;

