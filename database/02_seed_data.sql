SET DEFINE OFF;

DELETE FROM STUDENT_ANSWERS;
DELETE FROM EXAM_ATTEMPTS;
DELETE FROM EXAM_QUESTIONS;
DELETE FROM EXAMS;
DELETE FROM QUESTIONS;
DELETE FROM ENROLLMENTS;
DELETE FROM COURSES;

DELETE FROM USERS
WHERE USER_ID > 20
  AND LOWER(EMAIL) NOT IN (
      'admin@galaxyexam.edu',
      'tariq.mansoor@galaxyexam.edu',
      'sara.haddad@student.edu',
      'omar.zaid@student.edu'
  );
COMMIT;

DECLARE
  v_admin_id       USERS.USER_ID%TYPE;
  v_inst_tariq     USERS.USER_ID%TYPE;
  v_stu_sara       USERS.USER_ID%TYPE;
  v_stu_omar       USERS.USER_ID%TYPE;

  v_cs301          COURSES.COURSE_ID%TYPE;
  v_se402          COURSES.COURSE_ID%TYPE;
  v_it210          COURSES.COURSE_ID%TYPE;

  v_q1             QUESTIONS.QUESTION_ID%TYPE;
  v_q2             QUESTIONS.QUESTION_ID%TYPE;
  v_q3             QUESTIONS.QUESTION_ID%TYPE;
  v_q4             QUESTIONS.QUESTION_ID%TYPE;
  v_q5             QUESTIONS.QUESTION_ID%TYPE;
  v_q6             QUESTIONS.QUESTION_ID%TYPE;
  v_q7             QUESTIONS.QUESTION_ID%TYPE;
  v_q8             QUESTIONS.QUESTION_ID%TYPE;
  v_q9             QUESTIONS.QUESTION_ID%TYPE;
  v_q10            QUESTIONS.QUESTION_ID%TYPE;

  v_exam_cs_mid    EXAMS.EXAM_ID%TYPE;
  v_exam_se_mid    EXAMS.EXAM_ID%TYPE;
  v_exam_cs_quiz   EXAMS.EXAM_ID%TYPE;
  v_exam_it_quiz   EXAMS.EXAM_ID%TYPE;

  v_eq_cs_q1       EXAM_QUESTIONS.EXAM_QUESTION_ID%TYPE;
  v_eq_cs_q2       EXAM_QUESTIONS.EXAM_QUESTION_ID%TYPE;
  v_eq_it_q8       EXAM_QUESTIONS.EXAM_QUESTION_ID%TYPE;
  v_eq_it_q9       EXAM_QUESTIONS.EXAM_QUESTION_ID%TYPE;
  v_eq_it_q10      EXAM_QUESTIONS.EXAM_QUESTION_ID%TYPE;

  v_attempt_1      EXAM_ATTEMPTS.ATTEMPT_ID%TYPE;
  v_attempt_2      EXAM_ATTEMPTS.ATTEMPT_ID%TYPE;
  v_attempt_3      EXAM_ATTEMPTS.ATTEMPT_ID%TYPE;

  v_now            TIMESTAMP := SYS_EXTRACT_UTC(SYSTIMESTAMP);
BEGIN
  -- 1. Look up your exact demo accounts by email
  SELECT USER_ID INTO v_admin_id   FROM USERS WHERE LOWER(EMAIL) = 'admin@galaxyexam.edu' AND ROWNUM = 1;
  SELECT USER_ID INTO v_inst_tariq FROM USERS WHERE LOWER(EMAIL) = 'tariq.mansoor@galaxyexam.edu' AND ROWNUM = 1;
  SELECT USER_ID INTO v_stu_sara   FROM USERS WHERE LOWER(EMAIL) = 'sara.haddad@student.edu' AND ROWNUM = 1;

  BEGIN
    SELECT USER_ID INTO v_stu_omar FROM USERS WHERE LOWER(EMAIL) = 'omar.zaid@student.edu' AND ROWNUM = 1;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN v_stu_omar := v_stu_sara;
  END;

  -- 2. Insert 3 clean academic courses
  INSERT INTO COURSES (COURSE_CODE, COURSE_NAME, DESCRIPTION, INSTRUCTOR_ID)
  VALUES ('CS301', 'Database Systems and Oracle SQL',
          'Relational schema normalization (3NF), indexing strategies, PL/SQL stored procedures, and ACID transaction control.',
          v_inst_tariq)
  RETURNING COURSE_ID INTO v_cs301;

  INSERT INTO COURSES (COURSE_CODE, COURSE_NAME, DESCRIPTION, INSTRUCTOR_ID)
  VALUES ('SE402', 'Enterprise Web Engineering',
          'Clean Architecture REST APIs in .NET 9, JWT role-based security, domain validation, and reactive Angular interfaces.',
          v_inst_tariq)
  RETURNING COURSE_ID INTO v_se402;

  INSERT INTO COURSES (COURSE_CODE, COURSE_NAME, DESCRIPTION, INSTRUCTOR_ID)
  VALUES ('IT210', 'Computer Networks and Security',
          'OSI and TCP/IP protocol layers, IPv4 subnetting, reliable transport mechanisms, DNS resolution, and TLS encryption.',
          v_inst_tariq)
  RETURNING COURSE_ID INTO v_it210;

  -- 3. Enroll Sara Haddad (and Omar Zaid if present) in all 3 courses
  INSERT INTO ENROLLMENTS (STUDENT_ID, COURSE_ID, STATUS) VALUES (v_stu_sara, v_cs301, 'ACTIVE');
  INSERT INTO ENROLLMENTS (STUDENT_ID, COURSE_ID, STATUS) VALUES (v_stu_sara, v_se402, 'ACTIVE');
  INSERT INTO ENROLLMENTS (STUDENT_ID, COURSE_ID, STATUS) VALUES (v_stu_sara, v_it210, 'ACTIVE');

  IF v_stu_omar <> v_stu_sara THEN
    INSERT INTO ENROLLMENTS (STUDENT_ID, COURSE_ID, STATUS) VALUES (v_stu_omar, v_cs301, 'ACTIVE');
    INSERT INTO ENROLLMENTS (STUDENT_ID, COURSE_ID, STATUS) VALUES (v_stu_omar, v_se402, 'ACTIVE');
    INSERT INTO ENROLLMENTS (STUDENT_ID, COURSE_ID, STATUS) VALUES (v_stu_omar, v_it210, 'ACTIVE');
  END IF;

  -- 4. Insert 10 clean question bank items
  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_cs301, v_inst_tariq, 'INSTRUCTOR',
          'Which relational constraint uniquely identifies every row in a table and prohibits NULL values?',
          'MCQ', 'FOREIGN KEY', 'PRIMARY KEY', 'UNIQUE', 'CHECK', 'B', 5.00, 'EASY')
  RETURNING QUESTION_ID INTO v_q1;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_cs301, v_inst_tariq, 'INSTRUCTOR',
          'In Oracle Database, executing COMMIT permanently saves all DML changes made in the current transaction.',
          'TRUE_FALSE', 'True', 'False', NULL, NULL, 'A', 5.00, 'EASY')
  RETURNING QUESTION_ID INTO v_q2;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_cs301, v_inst_tariq, 'INSTRUCTOR',
          'Which normal form eliminates transitive dependencies between non-key columns and the primary key?',
          'MCQ', 'First Normal Form (1NF)', 'Second Normal Form (2NF)', 'Third Normal Form (3NF)', 'Fourth Normal Form (4NF)', 'C', 10.00, 'MEDIUM')
  RETURNING QUESTION_ID INTO v_q3;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_cs301, v_inst_tariq, 'INSTRUCTOR',
          'Which SQL clause filters aggregated groups after GROUP BY has been evaluated?',
          'MCQ', 'WHERE', 'ORDER BY', 'HAVING', 'DISTINCT', 'C', 10.00, 'MEDIUM')
  RETURNING QUESTION_ID INTO v_q4;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_se402, v_inst_tariq, 'INSTRUCTOR',
          'In Clean Architecture, which layer contains core business entities and domain rules with zero external dependencies?',
          'MCQ', 'Infrastructure Layer', 'Presentation Layer', 'Domain Layer', 'Persistence Layer', 'C', 5.00, 'EASY')
  RETURNING QUESTION_ID INTO v_q5;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_se402, v_inst_tariq, 'INSTRUCTOR',
          'HTTP status code 403 Forbidden indicates the client is authenticated but lacks permission to access the resource.',
          'TRUE_FALSE', 'True', 'False', NULL, NULL, 'A', 5.00, 'EASY')
  RETURNING QUESTION_ID INTO v_q6;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_se402, v_inst_tariq, 'INSTRUCTOR',
          'Which JWT section carries the cryptographically signed user claims such as user ID and role?',
          'MCQ', 'Header', 'Payload', 'Signature', 'Audience', 'B', 10.00, 'MEDIUM')
  RETURNING QUESTION_ID INTO v_q7;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_it210, v_inst_tariq, 'INSTRUCTOR',
          'Which transport layer protocol guarantees reliable, ordered delivery of byte streams over IP?',
          'MCQ', 'UDP', 'TCP', 'ICMP', 'ARP', 'B', 5.00, 'EASY')
  RETURNING QUESTION_ID INTO v_q8;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_it210, v_inst_tariq, 'INSTRUCTOR',
          'The Domain Name System (DNS) translates human-readable domain names into IP addresses.',
          'TRUE_FALSE', 'True', 'False', NULL, NULL, 'A', 5.00, 'EASY')
  RETURNING QUESTION_ID INTO v_q9;

  INSERT INTO QUESTIONS (COURSE_ID, CREATED_BY, CREATOR_ROLE, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_OPTION, DEFAULT_MARKS, DIFFICULTY)
  VALUES (v_it210, v_inst_tariq, 'INSTRUCTOR',
          'At which layer of the OSI model do IP routers make packet forwarding decisions?',
          'MCQ', 'Data Link Layer (Layer 2)', 'Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Session Layer (Layer 5)', 'B', 10.00, 'MEDIUM')
  RETURNING QUESTION_ID INTO v_q10;

  -- 5. Insert 2 LIVE OPEN Midterms + 2 CLOSED Graded Quizzes
  INSERT INTO EXAMS (COURSE_ID, CREATED_BY, CREATOR_ROLE, TITLE, INSTRUCTIONS, START_TIME, END_TIME, DURATION_MINUTES, MAX_MARKS, PASSING_MARK, MAX_ATTEMPTS, STATUS, RESULTS_RELEASED)
  VALUES (v_cs301, v_inst_tariq, 'INSTRUCTOR',
          'CS301 Midterm Examination',
          'Answer all four database engineering questions before the countdown ends. Answers auto-save on selection.',
          v_now - INTERVAL '1' DAY, v_now + INTERVAL '7' DAY,
          30, 30.00, 18.00, 1, 'PUBLISHED', 0)
  RETURNING EXAM_ID INTO v_exam_cs_mid;

  INSERT INTO EXAMS (COURSE_ID, CREATED_BY, CREATOR_ROLE, TITLE, INSTRUCTIONS, START_TIME, END_TIME, DURATION_MINUTES, MAX_MARKS, PASSING_MARK, MAX_ATTEMPTS, STATUS, RESULTS_RELEASED)
  VALUES (v_se402, v_inst_tariq, 'INSTRUCTOR',
          'SE402 Clean Architecture & API Midterm',
          'Complete all three questions covering Clean Architecture layers, HTTP semantics, and JWT security.',
          v_now - INTERVAL '1' DAY, v_now + INTERVAL '7' DAY,
          20, 20.00, 12.00, 1, 'PUBLISHED', 0)
  RETURNING EXAM_ID INTO v_exam_se_mid;

  INSERT INTO EXAMS (COURSE_ID, CREATED_BY, CREATOR_ROLE, TITLE, INSTRUCTIONS, START_TIME, END_TIME, DURATION_MINUTES, MAX_MARKS, PASSING_MARK, MAX_ATTEMPTS, STATUS, RESULTS_RELEASED)
  VALUES (v_cs301, v_inst_tariq, 'INSTRUCTOR',
          'CS301 SQL Foundations Quiz',
          'Graded assessment covering primary keys and Oracle transaction control.',
          v_now - INTERVAL '10' DAY, v_now - INTERVAL '7' DAY,
          15, 10.00, 6.00, 1, 'CLOSED', 1)
  RETURNING EXAM_ID INTO v_exam_cs_quiz;

  INSERT INTO EXAMS (COURSE_ID, CREATED_BY, CREATOR_ROLE, TITLE, INSTRUCTIONS, START_TIME, END_TIME, DURATION_MINUTES, MAX_MARKS, PASSING_MARK, MAX_ATTEMPTS, STATUS, RESULTS_RELEASED)
  VALUES (v_it210, v_inst_tariq, 'INSTRUCTOR',
          'IT210 Network Protocols Quiz',
          'Graded assessment covering TCP reliability, DNS, and OSI Layer 3 routing.',
          v_now - INTERVAL '6' DAY, v_now - INTERVAL '3' DAY,
          20, 20.00, 12.00, 1, 'CLOSED', 1)
  RETURNING EXAM_ID INTO v_exam_it_quiz;

  -- 6. Link Questions to Exams (capturing EXAM_QUESTION_ID for STUDENT_ANSWERS)
  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_cs_mid, v_q1, 1, 5.00);
  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_cs_mid, v_q2, 2, 5.00);
  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_cs_mid, v_q3, 3, 10.00);
  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_cs_mid, v_q4, 4, 10.00);

  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_se_mid, v_q5, 1, 5.00);
  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_se_mid, v_q6, 2, 5.00);
  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS) VALUES (v_exam_se_mid, v_q7, 3, 10.00);

  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS)
  VALUES (v_exam_cs_quiz, v_q1, 1, 5.00)
  RETURNING EXAM_QUESTION_ID INTO v_eq_cs_q1;

  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS)
  VALUES (v_exam_cs_quiz, v_q2, 2, 5.00)
  RETURNING EXAM_QUESTION_ID INTO v_eq_cs_q2;

  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS)
  VALUES (v_exam_it_quiz, v_q8, 1, 5.00)
  RETURNING EXAM_QUESTION_ID INTO v_eq_it_q8;

  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS)
  VALUES (v_exam_it_quiz, v_q9, 2, 5.00)
  RETURNING EXAM_QUESTION_ID INTO v_eq_it_q9;

  INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS)
  VALUES (v_exam_it_quiz, v_q10, 3, 10.00)
  RETURNING EXAM_QUESTION_ID INTO v_eq_it_q10;

  -- 7. Seed graded attempts using EXAM_QUESTION_ID
  INSERT INTO EXAM_ATTEMPTS (EXAM_ID, STUDENT_ID, ATTEMPT_NUMBER, STARTED_AT, SUBMITTED_AT, STATUS, SUBMISSION_TYPE, OBTAINED_MARKS, PERCENTAGE, IS_PASSED)
  VALUES (v_exam_cs_quiz, v_stu_sara, 1, v_now - INTERVAL '8' DAY, v_now - INTERVAL '8' DAY + INTERVAL '9' MINUTE, 'SUBMITTED', 'MANUAL', 10.00, 100.00, 1)
  RETURNING ATTEMPT_ID INTO v_attempt_1;

  INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_1, v_eq_cs_q1, 'B', 1, 5.00);
  INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_1, v_eq_cs_q2, 'A', 1, 5.00);

  IF v_stu_omar <> v_stu_sara THEN
    INSERT INTO EXAM_ATTEMPTS (EXAM_ID, STUDENT_ID, ATTEMPT_NUMBER, STARTED_AT, SUBMITTED_AT, STATUS, SUBMISSION_TYPE, OBTAINED_MARKS, PERCENTAGE, IS_PASSED)
    VALUES (v_exam_cs_quiz, v_stu_omar, 1, v_now - INTERVAL '8' DAY, v_now - INTERVAL '8' DAY + INTERVAL '12' MINUTE, 'SUBMITTED', 'MANUAL', 5.00, 50.00, 0)
    RETURNING ATTEMPT_ID INTO v_attempt_2;

    INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_2, v_eq_cs_q1, 'B', 1, 5.00);
    INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_2, v_eq_cs_q2, 'B', 0, 0.00);
  END IF;

  INSERT INTO EXAM_ATTEMPTS (EXAM_ID, STUDENT_ID, ATTEMPT_NUMBER, STARTED_AT, SUBMITTED_AT, STATUS, SUBMISSION_TYPE, OBTAINED_MARKS, PERCENTAGE, IS_PASSED)
  VALUES (v_exam_it_quiz, v_stu_sara, 1, v_now - INTERVAL '4' DAY, v_now - INTERVAL '4' DAY + INTERVAL '14' MINUTE, 'SUBMITTED', 'MANUAL', 20.00, 100.00, 1)
  RETURNING ATTEMPT_ID INTO v_attempt_3;

  INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_3, v_eq_it_q8, 'B', 1, 5.00);
  INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_3, v_eq_it_q9, 'A', 1, 5.00);
  INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, EXAM_QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED) VALUES (v_attempt_3, v_eq_it_q10, 'B', 1, 10.00);

  COMMIT;
END;
/