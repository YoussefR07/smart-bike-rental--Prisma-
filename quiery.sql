
SELECT s.station_id, s.name,
       s.latitude::float AS latitude, s.longitude::float AS longitude,
       s.dock_capacity, s.min_bikes_threshold, s.max_bikes_threshold,
       s.is_active,
       COUNT(b.bike_id) FILTER (WHERE b.status = 'available')::int AS available_bikes
FROM stations s
LEFT JOIN bikes b ON b.current_station_id = s.station_id
GROUP BY s.station_id
ORDER BY s.station_id;