CREATE TABLE courses (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL
);

CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    course_id INTEGER NOT NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id)
);

INSERT INTO courses VALUES
(1, 'SQL Basics'),
(2, 'Python Basics'),
(3, 'Web Development');

INSERT INTO students VALUES
(1, 'Ivan', 1),
(2, 'Anna', 2),
(3, 'Petr', 1),
(4, 'Maria', 3),
(5, 'Alex', 2);
