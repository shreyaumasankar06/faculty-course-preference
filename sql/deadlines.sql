DO $$
DECLARE
    sem_id INT := :sem_id;
BEGIN
    INSERT INTO deadlines (semester_id, deadline_timestamp, is_locked)
    VALUES (
        sem_id,
        NOW() + interval '2 days',
        false
    );

    RAISE NOTICE 'Deadline inserted for Semester %', sem_id;
END
$$;