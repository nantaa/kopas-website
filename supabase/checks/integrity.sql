-- Data integrity check (Section 8.4): must return zero rows
select p.slug, p.base_days, coalesce(sum(t.days), 0) as step_days
from public.packages p
left join public.timeline_steps t on t.package_id = p.id
group by p.id
having p.base_days <> coalesce(sum(t.days), 0);

