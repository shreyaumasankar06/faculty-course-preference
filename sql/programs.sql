DO $$
DECLARE
    prog_id INT;
BEGIN
    INSERT INTO programs (name)
    VALUES ('Dummy Program (SQL)')
    RETURNING id INTO prog_id;

    RAISE NOTICE 'Program inserted with id: %', prog_id;
END
$$;