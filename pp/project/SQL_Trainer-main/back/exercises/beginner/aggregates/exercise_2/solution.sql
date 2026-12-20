SELECT city, COUNT(*) AS total_students
FROM students
GROUP BY city
ORDER BY city;
