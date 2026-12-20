SELECT first_name, last_name, age, city
FROM students
WHERE age >= 20
AND (city = 'London' OR city = 'Paris')
ORDER BY id;
