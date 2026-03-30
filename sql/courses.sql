DO $$
DECLARE
    prog_id INT := :prog_id;
    sem_id INT := :sem_id;
BEGIN
    -- One theory course
    INSERT INTO courses (program_id, semester_id, course_code, course_name, type, syllabus_text)
    VALUES (
        prog_id,
        sem_id,
        'DP101',
        'Dummy Theory Course',
        'THEORY',
        'Dummy syllabus'
    );

    -- One lab course
    INSERT INTO courses (program_id, semester_id, course_code, course_name, type, syllabus_text)
    VALUES (
        prog_id,
        sem_id,
        'DP101L',
        'Dummy Lab Course',
        'LAB',
        'Dummy syllabus'
    );

    RAISE NOTICE 'Courses inserted for Program % and Semester %', prog_id, sem_id;
END
$$;