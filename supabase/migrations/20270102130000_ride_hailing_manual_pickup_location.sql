-- Ride Hailing pickup is now entered manually by the passenger.
-- Keep legacy coordinate columns for backward compatibility, but allow new text-only trip requests.
alter table public.ione_sokoni_passenger_trips
  alter column pickup_lat drop not null,
  alter column pickup_lng drop not null;
