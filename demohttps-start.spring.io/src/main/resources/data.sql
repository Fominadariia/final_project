INSERT INTO users (id, name, email, password) 
VALUES (1, 'admin', 'admin@examplegmail.com', 'admin')
ON CONFLICT (id) DO NOTHING;