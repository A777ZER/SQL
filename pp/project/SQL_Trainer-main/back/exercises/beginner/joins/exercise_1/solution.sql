SELECT students.first_name, courses.title
FROM students
INNER JOIN courses
ON students.course_id = courses.id
ORDER BY students.id;
