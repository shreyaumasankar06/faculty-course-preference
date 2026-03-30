DO $$
DECLARE
  user1_id INT;
  user2_id INT;
BEGIN
  -- Insert first user
  INSERT INTO users (name, email, password_hash, role, created_at)
  VALUES (
    'Admin Dummy',
    'admin_dummy@example.com',
    'hashed_password_123',
    'admin',
    NOW()
  )
  RETURNING id INTO user1_id;

  -- Insert second user
  INSERT INTO users (name, email, password_hash, role, created_at)
  VALUES (
    'Faculty Dummy',
    'faculty_dummy@example.com',
    'hashed_password_456',
    'faculty',
    NOW()
  )
  RETURNING id INTO user2_id;

END
$$;