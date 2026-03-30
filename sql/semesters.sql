DO $$
DECLARE
    sem_id INT;
    prog_id INT := :prog_id;
BEGIN
    INSERT INTO semesters (program_id, name, is_active)
    VALUES (prog_id, 'Fall 2026 (Dummy)', true)
    RETURNING id INTO sem_id;

    RAISE NOTICE 'Semester inserted with id: %', sem_id;
END
$$;