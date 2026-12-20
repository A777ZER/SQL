
from back.config import settings


STUDENTS_SETUP = """
CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    age INTEGER NOT NULL,
    city TEXT NOT NULL
);

INSERT INTO students VALUES
(1, 'Ivan', 'Petrov', 20, 'Moscow'),
(2, 'Anna', 'Sidorova', 22, 'London'),
(3, 'Petr', 'Ivanov', 19, 'Berlin'),
(4, 'Maria', 'Smirnova', 21, 'Paris'),
(5, 'Alex', 'Brown', 23, 'London');
"""

SORTING_SETUP = """
CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    age INTEGER NOT NULL
);

INSERT INTO students VALUES
(1, 'Ivan', 20),
(2, 'Anna', 22),
(3, 'Petr', 19),
(4, 'Maria', 21),
(5, 'Alex', 23);
"""

AGGREGATES_SETUP = """
CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    city TEXT NOT NULL
);

INSERT INTO students VALUES
(1, 'Ivan', 'Moscow'),
(2, 'Anna', 'London'),
(3, 'Petr', 'Berlin'),
(4, 'Maria', 'Paris'),
(5, 'Alex', 'London');
"""

JOINS_SETUP = """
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
"""


EXERCISES = [
    {
        "path": "beginner/introduction/exercise_1",
        "setup": STUDENTS_SETUP,
        "solution": """
SELECT first_name, city
FROM students
ORDER BY id;
""",
    },
    {
        "path": "beginner/select_basics/exercise_1",
        "setup": STUDENTS_SETUP,
        "solution": """
SELECT first_name, last_name, city
FROM students
ORDER BY id;
""",
    },
    {
        "path": "beginner/select_basics/exercise_2",
        "setup": STUDENTS_SETUP,
        "solution": """
SELECT *
FROM students
ORDER BY id;
""",
    },
    {
        "path": "beginner/select_basics/exercise_3",
        "setup": STUDENTS_SETUP,
        "solution": """
SELECT DISTINCT city
FROM students
ORDER BY city;
""",
    },
    {
        "path": "beginner/where_filtering/exercise_1",
        "setup": STUDENTS_SETUP,
        "solution": """
SELECT first_name, last_name, age
FROM students
WHERE age > 20
ORDER BY id;
""",
    },
    {
        "path": "beginner/where_filtering/exercise_2",
        "setup": STUDENTS_SETUP,
        "solution": """
SELECT first_name, last_name, age, city
FROM students
WHERE age >= 20
AND (city = 'London' OR city = 'Paris')
ORDER BY id;
""",
    },
    {
        "path": "beginner/sorting/exercise_1",
        "setup": SORTING_SETUP,
        "solution": """
SELECT first_name, age
FROM students
ORDER BY age DESC, id;
""",
    },
    {
        "path": "beginner/sorting/exercise_2",
        "setup": SORTING_SETUP,
        "solution": """
SELECT first_name, age
FROM students
ORDER BY age ASC, id
LIMIT 3;
""",
    },
    {
        "path": "beginner/aggregates/exercise_1",
        "setup": AGGREGATES_SETUP,
        "solution": """
SELECT COUNT(*) AS total_students
FROM students;
""",
    },
    {
        "path": "beginner/aggregates/exercise_2",
        "setup": AGGREGATES_SETUP,
        "solution": """
SELECT city, COUNT(*) AS total_students
FROM students
GROUP BY city
ORDER BY city;
""",
    },
    {
        "path": "beginner/joins/exercise_1",
        "setup": JOINS_SETUP,
        "solution": """
SELECT students.first_name, courses.title
FROM students
INNER JOIN courses
ON students.course_id = courses.id
ORDER BY students.id;
""",
    },
]


def main():
    root = settings.exercises_dir

    for exercise in EXERCISES:
        folder = root / exercise["path"]
        folder.mkdir(parents=True, exist_ok=True)

        setup_file = folder / "setup.sql"
        solution_file = folder / "solution.sql"

        setup_file.write_text(
            exercise["setup"].strip() + "\n",
            encoding="utf-8",
        )

        solution_file.write_text(
            exercise["solution"].strip() + "\n",
            encoding="utf-8",
        )

        print(f"[OK] {exercise['path']}")

    print("\n===================================")
    print("SQL-УПРАЖНЕНИЯ УСПЕШНО СОЗДАНЫ!")
    print(f"Всего упражнений: {len(EXERCISES)}")
    print("Для каждого созданы setup.sql и solution.sql")
    print("===================================")


if __name__ == "__main__":
    main()
