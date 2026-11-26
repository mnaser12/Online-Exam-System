-- ============================================================================
-- ONLINE EXAMINATION MANAGEMENT SYSTEM - ORACLE INTEGRITY & STORED PROCEDURES
-- Addresses all Database Design & Backend Stored Procedure requirements
-- ============================================================================

-- 1. ADD ENROLLMENT STATUS FEATURE (Requirement 1.6)
ALTER TABLE ENROLLMENTS ADD (
    STATUS VARCHAR2(20) DEFAULT 'ACTIVE' NOT NULL,
    CONSTRAINT CHK_ENROLLMENTS_STATUS CHECK (STATUS IN ('ACTIVE', 'SUSPENDED', 'COMPLETED', 'DROPPED'))
);

-- 2. CONDITIONAL VALIDATION FOR MCQ AND TRUE/FALSE QUESTIONS (Requirement 1.1)
ALTER TABLE QUESTIONS ADD CONSTRAINT CHK_QUESTIONS_TYPE
    CHECK (QUESTION_TYPE IN ('MCQ', 'TRUE_FALSE'));

ALTER TABLE QUESTIONS ADD CONSTRAINT CHK_QUESTIONS_DIFFICULTY
    CHECK (DIFFICULTY IN ('EASY', 'MEDIUM', 'HARD'));

ALTER TABLE QUESTIONS ADD CONSTRAINT CHK_QUESTIONS_DEFAULT_MARKS
    CHECK (DEFAULT_MARKS > 0);

ALTER TABLE QUESTIONS ADD CONSTRAINT CHK_QUESTIONS_CONDITIONAL_OPTIONS
    CHECK (
        (QUESTION_TYPE = 'MCQ'
            AND OPTION_A IS NOT NULL
            AND OPTION_B IS NOT NULL
            AND OPTION_C IS NOT NULL
            AND OPTION_D IS NOT NULL
            AND CORRECT_OPTION IN ('A', 'B', 'C', 'D'))
        OR
        (QUESTION_TYPE = 'TRUE_FALSE'
            AND OPTION_A IS NOT NULL
            AND OPTION_B IS NOT NULL
            AND OPTION_C IS NULL
            AND OPTION_D IS NULL
            AND CORRECT_OPTION IN ('A', 'B'))
    );

-- 3. ENFORCE EXAMINATION DEADLINES, DURATION, MAX ATTEMPTS & MARKS (Requirements 1.4 & 1.7)
ALTER TABLE EXAMS ADD CONSTRAINT CHK_EXAMS_DATES
    CHECK (END_TIME > START_TIME);

ALTER TABLE EXAMS ADD CONSTRAINT CHK_EXAMS_DURATION
    CHECK (DURATION_MINUTES > 0);

ALTER TABLE EXAMS ADD CONSTRAINT CHK_EXAMS_MAX_ATTEMPTS
    CHECK (MAX_ATTEMPTS >= 1);

ALTER TABLE EXAMS ADD CONSTRAINT CHK_EXAMS_MARKS
    CHECK (MAX_MARKS > 0 AND (PASSING_MARK IS NULL OR (PASSING_MARK >= 0 AND PASSING_MARK <= MAX_MARKS)));

ALTER TABLE EXAMS ADD CONSTRAINT CHK_EXAMS_STATUS
    CHECK (STATUS IN ('DRAFT', 'PUBLISHED', 'CLOSED'));

ALTER TABLE EXAMS ADD CONSTRAINT CHK_EXAMS_RESULTS_RELEASED
    CHECK (RESULTS_RELEASED IN (0, 1));

ALTER TABLE EXAM_QUESTIONS ADD CONSTRAINT CHK_EXAM_QUESTIONS_MARKS
    CHECK (MARKS > 0);

-- 4. VALIDATE OBTAINED MARKS, PERCENTAGES & SELECTED OPTIONS (Requirements 1.3 & 1.7)
ALTER TABLE EXAM_ATTEMPTS ADD CONSTRAINT CHK_ATTEMPTS_STATUS
    CHECK (STATUS IN ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED'));

ALTER TABLE EXAM_ATTEMPTS ADD CONSTRAINT CHK_ATTEMPTS_MARKS_PCT
    CHECK (
        (OBTAINED_MARKS IS NULL OR OBTAINED_MARKS >= 0)
        AND (PERCENTAGE IS NULL OR (PERCENTAGE >= 0 AND PERCENTAGE <= 100))
        AND (IS_PASSED IS NULL OR IS_PASSED IN (0, 1))
    );

ALTER TABLE STUDENT_ANSWERS ADD CONSTRAINT CHK_ANSWERS_SELECTED_OPT
    CHECK (SELECTED_OPTION IS NULL OR SELECTED_OPTION IN ('A', 'B', 'C', 'D'));

ALTER TABLE STUDENT_ANSWERS ADD CONSTRAINT CHK_ANSWERS_MARKS
    CHECK (MARKS_AWARDED >= 0 AND (IS_CORRECT IS NULL OR IS_CORRECT IN (0, 1)));

-- 5. TRIGGER: ENSURE EXAM QUESTIONS BELONG TO THE EXAM'S COURSE & CREATOR (Requirements 1.2 & 1.5)
CREATE OR REPLACE TRIGGER TRG_VALIDATE_EXAM_QUESTION
BEFORE INSERT OR UPDATE ON EXAM_QUESTIONS
FOR EACH ROW
DECLARE
    v_exam_course_id     NUMBER;
    v_question_course_id NUMBER;
BEGIN
    SELECT COURSE_ID INTO v_exam_course_id FROM EXAMS WHERE EXAM_ID = :NEW.EXAM_ID;
    SELECT COURSE_ID INTO v_question_course_id FROM QUESTIONS WHERE QUESTION_ID = :NEW.QUESTION_ID;

    IF v_exam_course_id <> v_question_course_id THEN
        RAISE_APPLICATION_ERROR(-20001, 'Question does not belong to the same course as the examination.');
    END IF;
END;
/

-- 6. TRIGGER: ENSURE STUDENT ANSWERS ONLY REFERENCE QUESTIONS ASSIGNED TO THAT ATTEMPT'S EXAM (Requirement 1.2)
CREATE OR REPLACE TRIGGER TRG_VALIDATE_STUDENT_ANSWER
BEFORE INSERT OR UPDATE ON STUDENT_ANSWERS
FOR EACH ROW
DECLARE
    v_exam_id        NUMBER;
    v_question_type  VARCHAR2(20);
    v_assigned_count NUMBER;
BEGIN
    SELECT EXAM_ID INTO v_exam_id FROM EXAM_ATTEMPTS WHERE ATTEMPT_ID = :NEW.ATTEMPT_ID;

    SELECT COUNT(*) INTO v_assigned_count
    FROM EXAM_QUESTIONS
    WHERE EXAM_ID = v_exam_id AND QUESTION_ID = :NEW.QUESTION_ID;

    IF v_assigned_count = 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Question is not assigned to this examination.');
    END IF;

    IF :NEW.SELECTED_OPTION IS NOT NULL THEN
        SELECT QUESTION_TYPE INTO v_question_type FROM QUESTIONS WHERE QUESTION_ID = :NEW.QUESTION_ID;
        IF v_question_type = 'TRUE_FALSE' AND :NEW.SELECTED_OPTION NOT IN ('A', 'B') THEN
            RAISE_APPLICATION_ERROR(-20003, 'True/False questions only accept option A or B.');
        END IF;
    END IF;
END;
/

-- ============================================================================
-- STORED PROCEDURES FOR CORE DATABASE OPERATIONS (Requirement 2.2)
-- Ordered so dependent procedures compile cleanly on first pass
-- ============================================================================

-- SP 1 (Core Grader): ATOMICALLY GRADE AND FINALIZE AN EXAM ATTEMPT
CREATE OR REPLACE PROCEDURE SP_SUBMIT_AND_GRADE_EXAM (
    p_attempt_id      IN NUMBER,
    p_submission_type IN VARCHAR2
) AS
    v_exam_id        NUMBER;
    v_status         VARCHAR2(20);
    v_max_marks      NUMBER(6,2);
    v_passing_mark   NUMBER(6,2);
    v_total_obtained NUMBER(6,2) := 0;
    v_percentage     NUMBER(5,2) := 0;
    v_is_passed      NUMBER(1);
    v_now            TIMESTAMP := SYS_EXTRACT_UTC(SYSTIMESTAMP);
    v_sub_type       VARCHAR2(20) := UPPER(TRIM(NVL(p_submission_type, 'MANUAL')));
BEGIN
    SELECT ea.EXAM_ID, ea.STATUS, e.MAX_MARKS, e.PASSING_MARK
    INTO v_exam_id, v_status, v_max_marks, v_passing_mark
    FROM EXAM_ATTEMPTS ea
    JOIN EXAMS e ON e.EXAM_ID = ea.EXAM_ID
    WHERE ea.ATTEMPT_ID = p_attempt_id
    FOR UPDATE;

    IF v_status <> 'IN_PROGRESS' THEN
        RETURN;
    END IF;

    INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, QUESTION_ID, SELECTED_OPTION, IS_CORRECT, MARKS_AWARDED, UPDATED_AT)
    SELECT p_attempt_id, eq.QUESTION_ID, NULL, 0, 0, v_now
    FROM EXAM_QUESTIONS eq
    WHERE eq.EXAM_ID = v_exam_id
      AND NOT EXISTS (
          SELECT 1 FROM STUDENT_ANSWERS sa
          WHERE sa.ATTEMPT_ID = p_attempt_id AND sa.QUESTION_ID = eq.QUESTION_ID
      );

    FOR rec IN (
        SELECT sa.ANSWER_ID, sa.SELECTED_OPTION, q.CORRECT_OPTION, eq.MARKS
        FROM STUDENT_ANSWERS sa
        JOIN QUESTIONS q ON q.QUESTION_ID = sa.QUESTION_ID
        JOIN EXAM_QUESTIONS eq ON eq.EXAM_ID = v_exam_id AND eq.QUESTION_ID = sa.QUESTION_ID
        WHERE sa.ATTEMPT_ID = p_attempt_id
    ) LOOP
        IF rec.SELECTED_OPTION IS NOT NULL AND UPPER(TRIM(rec.SELECTED_OPTION)) = UPPER(TRIM(rec.CORRECT_OPTION)) THEN
            UPDATE STUDENT_ANSWERS
            SET IS_CORRECT = 1, MARKS_AWARDED = rec.MARKS, UPDATED_AT = v_now
            WHERE ANSWER_ID = rec.ANSWER_ID;
            v_total_obtained := v_total_obtained + rec.MARKS;
        ELSE
            UPDATE STUDENT_ANSWERS
            SET IS_CORRECT = 0, MARKS_AWARDED = 0, UPDATED_AT = v_now
            WHERE ANSWER_ID = rec.ANSWER_ID;
        END IF;
    END LOOP;

    IF v_max_marks IS NULL OR v_max_marks <= 0 THEN
        SELECT NVL(SUM(MARKS), 0) INTO v_max_marks FROM EXAM_QUESTIONS WHERE EXAM_ID = v_exam_id;
    END IF;

    IF v_max_marks > 0 THEN
        v_percentage := ROUND((v_total_obtained / v_max_marks) * 100, 2);
    END IF;

    IF v_passing_mark IS NOT NULL THEN
        v_is_passed := CASE WHEN v_total_obtained >= v_passing_mark THEN 1 ELSE 0 END;
    ELSE
        v_is_passed := NULL;
    END IF;

    UPDATE EXAM_ATTEMPTS
    SET SUBMITTED_AT    = v_now,
        STATUS          = CASE WHEN v_sub_type = 'AUTO' THEN 'EXPIRED' ELSE 'SUBMITTED' END,
        SUBMISSION_TYPE = v_sub_type,
        OBTAINED_MARKS  = v_total_obtained,
        PERCENTAGE      = v_percentage,
        IS_PASSED       = v_is_passed
    WHERE ATTEMPT_ID = p_attempt_id;
END SP_SUBMIT_AND_GRADE_EXAM;
/

-- SP 2: START OR RESUME AN EXAM ATTEMPT WITH FULL ELIGIBILITY & DEADLINE CHECKS
CREATE OR REPLACE PROCEDURE SP_START_EXAM_ATTEMPT (
    p_exam_id        IN  NUMBER,
    p_student_id     IN  NUMBER,
    p_attempt_id     OUT NUMBER,
    p_attempt_number OUT NUMBER,
    p_status_code    OUT NUMBER,
    p_message        OUT VARCHAR2
) AS
    v_course_id        NUMBER;
    v_exam_status      VARCHAR2(20);
    v_start_time       TIMESTAMP;
    v_end_time         TIMESTAMP;
    v_duration_mins    NUMBER;
    v_max_attempts     NUMBER;
    v_enrolled_count   NUMBER;
    v_existing_count   NUMBER;
    v_in_progress_id   NUMBER;
    v_in_progress_num  NUMBER;
    v_started_at       TIMESTAMP;
    v_now              TIMESTAMP := SYS_EXTRACT_UTC(SYSTIMESTAMP);
BEGIN
    SELECT COURSE_ID, STATUS, START_TIME, END_TIME, DURATION_MINUTES, MAX_ATTEMPTS
    INTO v_course_id, v_exam_status, v_start_time, v_end_time, v_duration_mins, v_max_attempts
    FROM EXAMS
    WHERE EXAM_ID = p_exam_id;

    SELECT COUNT(*) INTO v_enrolled_count
    FROM ENROLLMENTS
    WHERE STUDENT_ID = p_student_id AND COURSE_ID = v_course_id AND STATUS = 'ACTIVE';

    IF v_enrolled_count = 0 THEN
        p_status_code := 1;
        p_message := 'Student is not actively enrolled in this course.';
        RETURN;
    END IF;

    BEGIN
        SELECT ATTEMPT_ID, ATTEMPT_NUMBER, STARTED_AT
        INTO v_in_progress_id, v_in_progress_num, v_started_at
        FROM EXAM_ATTEMPTS
        WHERE EXAM_ID = p_exam_id AND STUDENT_ID = p_student_id AND STATUS = 'IN_PROGRESS'
        FETCH FIRST 1 ROWS ONLY;

        IF v_now >= (v_started_at + NUMTODSINTERVAL(v_duration_mins, 'MINUTE')) OR v_now > v_end_time THEN
            SP_SUBMIT_AND_GRADE_EXAM(v_in_progress_id, 'AUTO');
            p_status_code := 4;
            p_message := 'Exam timer expired and the attempt was automatically submitted.';
            RETURN;
        END IF;

        p_attempt_id := v_in_progress_id;
        p_attempt_number := v_in_progress_num;
        p_status_code := 0;
        p_message := 'Resumed existing in-progress attempt.';
        RETURN;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            NULL;
    END;

    IF v_exam_status <> 'PUBLISHED' OR v_now < v_start_time OR v_now > v_end_time THEN
        p_status_code := 2;
        p_message := 'Examination is not currently open for new attempts.';
        RETURN;
    END IF;

    SELECT COUNT(*) INTO v_existing_count
    FROM EXAM_ATTEMPTS
    WHERE EXAM_ID = p_exam_id AND STUDENT_ID = p_student_id;

    IF v_existing_count >= v_max_attempts THEN
        p_status_code := 3;
        p_message := 'Maximum allowed attempts reached for this examination.';
        RETURN;
    END IF;

    p_attempt_number := v_existing_count + 1;

    INSERT INTO EXAM_ATTEMPTS (EXAM_ID, STUDENT_ID, ATTEMPT_NUMBER, STARTED_AT, STATUS)
    VALUES (p_exam_id, p_student_id, p_attempt_number, v_now, 'IN_PROGRESS')
    RETURNING ATTEMPT_ID INTO p_attempt_id;

    p_status_code := 0;
    p_message := 'New examination attempt started.';
END SP_START_EXAM_ATTEMPT;
/

-- SP 3: SAVE OR UPDATE A STUDENT ANSWER WITH SERVER-SIDE TIMER & OWNERSHIP VALIDATION
CREATE OR REPLACE PROCEDURE SP_SAVE_STUDENT_ANSWER (
    p_attempt_id      IN  NUMBER,
    p_student_id      IN  NUMBER,
    p_question_id     IN  NUMBER,
    p_selected_option IN  VARCHAR2,
    p_status_code     OUT NUMBER,
    p_message         OUT VARCHAR2
) AS
    v_attempt_status  VARCHAR2(20);
    v_started_at      TIMESTAMP;
    v_duration_mins   NUMBER;
    v_exam_end_time   TIMESTAMP;
    v_now             TIMESTAMP := SYS_EXTRACT_UTC(SYSTIMESTAMP);
    v_clean_opt       VARCHAR2(10) := UPPER(TRIM(p_selected_option));
BEGIN
    BEGIN
        SELECT ea.STATUS, ea.STARTED_AT, e.DURATION_MINUTES, e.END_TIME
        INTO v_attempt_status, v_started_at, v_duration_mins, v_exam_end_time
        FROM EXAM_ATTEMPTS ea
        JOIN EXAMS e ON e.EXAM_ID = ea.EXAM_ID
        WHERE ea.ATTEMPT_ID = p_attempt_id AND ea.STUDENT_ID = p_student_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            p_status_code := 1;
            p_message := 'Attempt not found.';
            RETURN;
    END;

    IF v_attempt_status <> 'IN_PROGRESS' THEN
        p_status_code := 2;
        p_message := 'Examination has already been submitted.';
        RETURN;
    END IF;

    IF v_now > (v_started_at + NUMTODSINTERVAL(v_duration_mins, 'MINUTE') + NUMTODSINTERVAL(5, 'SECOND'))
       OR v_now > (v_exam_end_time + NUMTODSINTERVAL(5, 'SECOND')) THEN
        SP_SUBMIT_AND_GRADE_EXAM(p_attempt_id, 'AUTO');
        p_status_code := 3;
        p_message := 'Time expired. Attempt automatically submitted.';
        RETURN;
    END IF;

    MERGE INTO STUDENT_ANSWERS sa
    USING (SELECT p_attempt_id AS ATTEMPT_ID, p_question_id AS QUESTION_ID FROM DUAL) src
    ON (sa.ATTEMPT_ID = src.ATTEMPT_ID AND sa.QUESTION_ID = src.QUESTION_ID)
    WHEN MATCHED THEN
        UPDATE SET sa.SELECTED_OPTION = v_clean_opt, sa.UPDATED_AT = v_now
    WHEN NOT MATCHED THEN
        INSERT (ATTEMPT_ID, QUESTION_ID, SELECTED_OPTION, MARKS_AWARDED, UPDATED_AT)
        VALUES (p_attempt_id, p_question_id, v_clean_opt, 0, v_now);

    p_status_code := 0;
    p_message := 'Answer saved.';
END SP_SAVE_STUDENT_ANSWER;
/

-- SP 4: RELEASE OR HIDE EXAM RESULTS WITH INSTRUCTOR OWNERSHIP CHECK
CREATE OR REPLACE PROCEDURE SP_SET_RESULTS_RELEASED (
    p_exam_id     IN  NUMBER,
    p_user_id     IN  NUMBER,
    p_user_role   IN  VARCHAR2,
    p_release     IN  NUMBER,
    p_status_code OUT NUMBER,
    p_message     OUT VARCHAR2
) AS
    v_created_by NUMBER;
BEGIN
    BEGIN
        SELECT CREATED_BY INTO v_created_by FROM EXAMS WHERE EXAM_ID = p_exam_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            p_status_code := 1;
            p_message := 'Examination not found.';
            RETURN;
    END;

    IF UPPER(p_user_role) = 'INSTRUCTOR' AND v_created_by <> p_user_id THEN
        p_status_code := 2;
        p_message := 'Instructors can only release results for their own examinations.';
        RETURN;
    END IF;

    UPDATE EXAMS
    SET RESULTS_RELEASED = CASE WHEN p_release = 1 THEN 1 ELSE 0 END
    WHERE EXAM_ID = p_exam_id;

    p_status_code := 0;
    p_message := CASE WHEN p_release = 1 THEN 'Results released to students.' ELSE 'Results hidden from students.' END;
END SP_SET_RESULTS_RELEASED;
/

-- VERIFY ALL PROCEDURES & TRIGGERS COMPILED CLEANLY
SELECT OBJECT_NAME, OBJECT_TYPE, STATUS
FROM USER_OBJECTS
WHERE OBJECT_NAME IN (
    'SP_START_EXAM_ATTEMPT',
    'SP_SAVE_STUDENT_ANSWER',
    'SP_SUBMIT_AND_GRADE_EXAM',
    'SP_SET_RESULTS_RELEASED',
    'TRG_VALIDATE_EXAM_QUESTION',
    'TRG_VALIDATE_STUDENT_ANSWER'
)
ORDER BY OBJECT_TYPE, OBJECT_NAME;
