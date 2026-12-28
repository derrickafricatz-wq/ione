-- Normalize Sokoni catalogue departments so produce and clothing appear in one clear shop.
update public.ione_sokoni_catalogue_categories
set name = 'Vyakula na Nafaka', sort_order = 3
where id = 'a749ea24-4c65-40f3-8ce5-98a0b9908b18'
  and name = 'Carrot';

update public.ione_sokoni_catalogue_categories
set name = 'Mboga na Matunda', sort_order = 1
where id = 'd3dc5650-c949-479d-a9bb-3ab7f2322539'
  and name = 'Tunda';

update public.ione_sokoni_catalogue_categories
set sort_order = 2
where id = 'fc40384e-6628-4492-867f-f3a5aeb606b4'
  and name = 'Mavazi na Viatu';
