-- Sample trips, inserted by `npm run db:setup` only while the table is empty.
INSERT INTO trips (slug, name, destination, start_date, end_date, notes, subtitle, main_text, countries, images) VALUES
('summer-road-trip-portugal', 'Summer road trip', 'Portugal', '2024-07-01', '2024-07-14',
 'Coast drive from Lisbon to Porto', 'Two weeks along the Atlantic coast',
 E'We started in Lisbon, rented a small car and followed the coast north.\n\nThe highlights were the cliffs near Sagres, the sunsets in Nazaré and the pastel de nata in every town.',
 ARRAY['Portugal'],
 '[{"src": "/globe.svg", "alt": "Illustration of a globe", "caption": "Placeholder image from the route.", "width": 200, "height": 200}]'),
('city-break-kyoto', 'Kyoto city break', 'Kyoto, Japan', '2025-04-03', '2025-04-10',
 'Cherry blossom season', 'Temples under the cherry blossoms',
 E'A week in Kyoto during hanami season, walking between temples and tea houses.', ARRAY['Japan'], NULL);
