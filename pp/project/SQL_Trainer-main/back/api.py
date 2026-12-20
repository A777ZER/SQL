
from datetime import datetime, timezone
from pathlib import Path
import shutil
import threading

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    Request,
    status,
    Cookie,
)
from pydantic import BaseModel, Field
from sqlalchemy import select, func, distinct
from sqlalchemy.orm import Session

from back.database import get_db
from back.models import (
    User, Course, Lesson, Exercise,
    ExerciseAttempt, LessonProgress, StudyTime,
    QuizQuestion, QuizAttempt, QuizAnswer
)
from back.schemas import (
        AdminExerciseCreate,
    AdminExerciseUpdate,
    AdminExerciseResponse,
    CourseUpdate,
LessonUpdate,
    UserRegister,
    UserLogin,
    UserResponse,
    UserAdminResponse,
    CourseCreate,
    CourseResponse,
    LessonCreate,
    LessonResponse,
    ExerciseResponse,
    SQLSubmission,
    SQLExecutionResponse,
    ExerciseCheckResponse,
    ExerciseAttemptResponse,
    LessonProgressResponse,
    LessonCompletionRequest,
     ProgressResponse,
    ExerciseCreate,
    StudyTimeAddRequest,
    StudyTimeResponse,
    QuizQuestionResponse,
QuizAnswerSubmission,
QuizSubmission,
QuizQuestionResult,
QuizResultResponse,
QuizAttemptHistoryResponse,
QuizQuestionCreate,
    QuizQuestionUpdate,
    QuizQuestionAdminResponse,
)
from back.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
)
from back.sql_engine import run_query, check_query
from back.config import settings


# ============================================================
# ОСНОВНОЙ МАРШРУТИЗАТОР
# ============================================================

router = APIRouter(prefix="/api")
# Ограничение частоты запросов авторизации
AUTH_RATE_LIMIT = 5
AUTH_RATE_WINDOW = 60

auth_attempts = {}
auth_attempts_lock = threading.Lock()


def check_auth_rate_limit(request: Request):
    client_ip = request.client.host if request.client else "unknown"
    now = datetime.now(timezone.utc).timestamp()

    with auth_attempts_lock:
        attempts = auth_attempts.get(client_ip, [])

        attempts = [
            timestamp
            for timestamp in attempts
            if now - timestamp < AUTH_RATE_WINDOW
        ]

        if len(attempts) >= AUTH_RATE_LIMIT:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Слишком много попыток. Подождите минуту.",
            )

        attempts.append(now)
        auth_attempts[client_ip] = attempts
# Максимум 3 одновременных SQL-операции
SQL_EXECUTION_SLOTS = threading.BoundedSemaphore(value=3)


# ============================================================
# ЗАВИСИМОСТЬ: ТЕКУЩИЙ ПОЛЬЗОВАТЕЛЬ
# ============================================================

def get_current_user(
    access_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> User:

    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Необходима авторизация",
        )

    payload = decode_access_token(access_token)

    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Недействительный токен авторизации",
        )

    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Некорректный токен авторизации",
        )

    user = db.get(User, user_id)

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Пользователь не найден или заблокирован",
        )

    return user


# ============================================================
# ЗАВИСИМОСТЬ: ПРОВЕРКА ПРАВ АДМИНИСТРАТОРА
# ============================================================

def get_admin_user(
    current_user: User = Depends(get_current_user),
) -> User:

    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Недостаточно прав",
        )

    return current_user


# ============================================================
# АВТОРИЗАЦИЯ И РЕГИСТРАЦИЯ
# ============================================================

@router.post(
    "/auth/register",
    tags=["Авторизация"],
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    user_data: UserRegister,
    request: Request,
    db: Session = Depends(get_db),
):
    check_auth_rate_limit(request)

    existing_user = db.scalar(
        select(User).where(User.email == user_data.email)
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Пользователь с таким Email уже существует",
        )

    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        role="student",
        is_active=True,
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Не удалось создать пользователя",
        )

    return user


@router.post("/auth/login", tags=["Авторизация"])
def login_user(
    user_data: UserLogin,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    check_auth_rate_limit(request)

    user = db.scalar(
        select(User).where(User.email == user_data.email)
    )

    if not user or not verify_password(
        user_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный Email или пароль",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Аккаунт заблокирован",
        )

    access_token = create_access_token(
        user_id=user.id,
        role=user.role,
    )

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=60 * 60,
        path="/",
    )

    return {
        "message": "Авторизация успешна",
        "user": UserResponse.model_validate(user),
    }


@router.post("/auth/logout", tags=["Авторизация"])
def logout_user(response: Response):

    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=False,
        samesite="lax",
        path="/",
    )

    return {
        "message": "Выход выполнен успешно"
    }


@router.get(
    "/auth/me",
    tags=["Авторизация"],
    response_model=UserResponse,
)
def get_me(
    current_user: User = Depends(get_current_user),
):

    return current_user


# ============================================================
# КУРСЫ
# ============================================================

@router.get(
    "/courses",
    tags=["Курсы"],
    response_model=list[CourseResponse],
)
def get_courses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return db.scalars(
        select(Course)
        .where(Course.is_active.is_(True))
        .order_by(Course.id)
    ).all()


@router.post(
    "/courses",
    tags=["Курсы"],
    response_model=CourseResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_course(
    course_data: CourseCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):

    existing_course = db.scalar(
        select(Course).where(Course.slug == course_data.slug)
    )

    if existing_course:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Курс с таким идентификатором уже существует",
        )

    course = Course(**course_data.model_dump())

    db.add(course)
    db.commit()
    db.refresh(course)

    return course


# ============================================================
# АДМИН-ПАНЕЛЬ — УПРАВЛЕНИЕ КУРСАМИ
# ============================================================

@router.get(
    "/admin/courses",
    response_model=list[CourseResponse],
    tags=["Администрирование"],
)
def admin_get_courses(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    return db.scalars(
        select(Course).order_by(Course.id)
    ).all()


@router.put(
    "/admin/courses/{course_id}",
    response_model=CourseResponse,
    tags=["Администрирование"],
)
def admin_update_course(
    course_id: int,
    data: CourseUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    course = db.get(Course, course_id)

    if not course:
        raise HTTPException(404, "Курс не найден")

    updates = data.model_dump(exclude_unset=True)

    if "slug" in updates:
        existing = db.scalar(
            select(Course).where(
                Course.slug == updates["slug"],
                Course.id != course_id,
            )
        )
        if existing:
            raise HTTPException(409, "Такой slug курса уже существует")

    for key, value in updates.items():
        setattr(course, key, value)

    db.commit()
    db.refresh(course)

    return course


# ============================================================
# АДМИН-ПАНЕЛЬ — УПРАВЛЕНИЕ УРОКАМИ
# ============================================================

@router.get(
    "/admin/lessons",
    response_model=list[LessonResponse],
    tags=["Администрирование"],
)
def admin_get_lessons(
    course_id: int | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    query = select(Lesson)

    if course_id is not None:
        query = query.where(Lesson.course_id == course_id)

    return db.scalars(
        query.order_by(Lesson.course_id, Lesson.order_index, Lesson.id)
    ).all()


@router.put(
    "/admin/lessons/{lesson_id}",
    response_model=LessonResponse,
    tags=["Администрирование"],
)
def admin_update_lesson(
    lesson_id: int,
    data: LessonUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    lesson = db.get(Lesson, lesson_id)

    if not lesson:
        raise HTTPException(404, "Урок не найден")

    updates = data.model_dump(exclude_unset=True)

    if "course_id" in updates:
        course = db.get(Course, updates["course_id"])
        if not course:
            raise HTTPException(404, "Курс не найден")

    if "slug" in updates:
        existing = db.scalar(
            select(Lesson).where(
                Lesson.slug == updates["slug"],
                Lesson.id != lesson_id,
            )
        )
        if existing:
            raise HTTPException(409, "Такой slug урока уже существует")

    for key, value in updates.items():
        setattr(lesson, key, value)

    db.commit()
    db.refresh(lesson)

    return lesson


# ============================================================
# УРОКИ
# ============================================================

@router.get(
    "/lessons",
    tags=["Уроки"],
    response_model=list[LessonResponse],
)
def get_lessons(
    course_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    query = select(Lesson).where(
        Lesson.is_active.is_(True),
        Lesson.course_id.in_(
            select(Course.id).where(Course.is_active.is_(True))
        ),
    )

    if course_id is not None:
        query = query.where(Lesson.course_id == course_id)

    return db.scalars(
        query.order_by(Lesson.order_index, Lesson.id)
    ).all()


@router.post(
    "/lessons",
    tags=["Уроки"],
    response_model=LessonResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_lesson(
    lesson_data: LessonCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):

    course = db.get(Course, lesson_data.course_id)

    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Курс не найден",
        )

    existing_lesson = db.scalar(
        select(Lesson).where(Lesson.slug == lesson_data.slug)
    )

    if existing_lesson:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Урок с таким идентификатором уже существует",
        )

    lesson = Lesson(**lesson_data.model_dump())

    db.add(lesson)
    db.commit()
    db.refresh(lesson)

    return lesson


# ============================================================
# СОЗДАНИЕ ЗАДАНИЙ
# ============================================================

@router.post(
    "/exercises",
    tags=["Задания"],
    response_model=ExerciseResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_exercise(
    exercise_data: ExerciseCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):

    lesson = db.get(Lesson, exercise_data.lesson_id)

    if not lesson:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Урок не найден",
        )

    existing_exercise = db.scalar(
        select(Exercise).where(
            Exercise.slug == exercise_data.slug
        )
    )

    if existing_exercise:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Задание с таким идентификатором уже существует",
        )

    exercise_folder = Path(
        exercise_data.folder_path
    )

    if not exercise_folder.is_absolute():
        exercise_folder = (
            settings.exercises_dir / exercise_folder
        )

    try:
        exercise_folder = exercise_folder.resolve()
        exercises_root = settings.exercises_dir.resolve()

        if not exercise_folder.is_relative_to(exercises_root):
            raise ValueError("Недопустимый путь к заданию")

        if not (exercise_folder / "setup.sql").is_file():
            raise ValueError("Не найден setup.sql")

        if not (exercise_folder / "solution.sql").is_file():
            raise ValueError("Не найден solution.sql")

    except (ValueError, OSError) as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )

    exercise = Exercise(
        **exercise_data.model_dump()
    )

    db.add(exercise)
    db.commit()
    db.refresh(exercise)

    return exercise


# ============================================================
# ПОЛУЧЕНИЕ ЗАДАНИЙ
# ============================================================

@router.get(
    "/exercises",
    tags=["Задания"],
    response_model=list[ExerciseResponse],
)
def get_exercises(
    lesson_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    query = (
        select(Exercise)
        .join(Lesson)
        .join(Course)
        .where(
            Exercise.is_active.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    )

    if lesson_id is not None:
        query = query.where(
            Exercise.lesson_id == lesson_id
        )

    return db.scalars(
        query.order_by(Exercise.order_index, Exercise.id)
    ).all()


# ============================================================
# АДМИН-ПАНЕЛЬ — УПРАВЛЕНИЕ SQL-ЗАДАНИЯМИ
# ============================================================

def get_admin_exercise_data(exercise: Exercise) -> dict:
    """Подготавливает задание вместе с содержимым SQL-файлов."""
    root = settings.exercises_dir.resolve()
    folder = Path(exercise.folder_path)

    if not folder.is_absolute():
        folder = root / folder

    folder = folder.resolve()

    if not folder.is_relative_to(root):
        raise HTTPException(400, "Недопустимый путь к заданию")

    setup_file = folder / "setup.sql"
    solution_file = folder / "solution.sql"

    if not setup_file.is_file() or not solution_file.is_file():
        raise HTTPException(500, "SQL-файлы задания не найдены")

    try:
        setup_sql = setup_file.read_text(encoding="utf-8")
        solution_sql = solution_file.read_text(encoding="utf-8")
    except OSError:
        raise HTTPException(500, "Не удалось прочитать SQL-файлы")

    return {
        "id": exercise.id,
        "lesson_id": exercise.lesson_id,
        "slug": exercise.slug,
        "title": exercise.title,
        "description": exercise.description,
        "setup_sql": setup_sql,
        "solution_sql": solution_sql,
        "order_index": exercise.order_index,
        "is_active": exercise.is_active,
    }


@router.get(
    "/admin/exercises",
    tags=["Администрирование"],
    response_model=list[AdminExerciseResponse],
)
def admin_get_exercises(
    lesson_id: int | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    query = select(Exercise)

    if lesson_id is not None:
        query = query.where(Exercise.lesson_id == lesson_id)

    exercises = db.scalars(
        query.order_by(Exercise.lesson_id, Exercise.order_index, Exercise.id)
    ).all()

    return [get_admin_exercise_data(item) for item in exercises]


@router.post(
    "/admin/exercises",
    tags=["Администрирование"],
    response_model=AdminExerciseResponse,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_exercise(
    data: AdminExerciseCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    lesson = db.get(Lesson, data.lesson_id)

    if not lesson:
        raise HTTPException(404, "Урок не найден")

    existing = db.scalar(
        select(Exercise).where(Exercise.slug == data.slug)
    )

    if existing:
        raise HTTPException(409, "Такой slug задания уже существует")

    exercise = Exercise(
        lesson_id=data.lesson_id,
        slug=data.slug,
        title=data.title,
        description=data.description,
        folder_path="admin/pending",
        order_index=data.order_index,
        is_active=data.is_active,
    )

    folder = None

    try:
        db.add(exercise)
        db.flush()

        root = settings.exercises_dir.resolve()
        folder = (root / "admin" / f"exercise_{exercise.id}").resolve()

        if not folder.is_relative_to(root):
            raise ValueError("Недопустимый путь к заданию")

        folder.mkdir(parents=True, exist_ok=False)

        (folder / "setup.sql").write_text(
            data.setup_sql, encoding="utf-8"
        )
        (folder / "solution.sql").write_text(
            data.solution_sql, encoding="utf-8"
        )

        exercise.folder_path = str(
            folder.relative_to(root)
        )

        db.commit()
        db.refresh(exercise)

        return get_admin_exercise_data(exercise)

    except Exception:
        db.rollback()

        if folder is not None and folder.exists():
            shutil.rmtree(folder, ignore_errors=True)

        raise


@router.put(
    "/admin/exercises/{exercise_id}",
    tags=["Администрирование"],
    response_model=AdminExerciseResponse,
)
def admin_update_exercise(
    exercise_id: int,
    data: AdminExerciseUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    exercise = db.get(Exercise, exercise_id)

    if not exercise:
        raise HTTPException(404, "Задание не найдено")

    updates = data.model_dump(exclude_unset=True)

    if "lesson_id" in updates:
        if updates["lesson_id"] is None:
            raise HTTPException(400, "lesson_id не может быть пустым")

        if not db.get(Lesson, updates["lesson_id"]):
            raise HTTPException(404, "Урок не найден")

    if "slug" in updates:
        if updates["slug"] is None:
            raise HTTPException(400, "slug не может быть пустым")

        existing = db.scalar(
            select(Exercise).where(
                Exercise.slug == updates["slug"],
                Exercise.id != exercise_id,
            )
        )

        if existing:
            raise HTTPException(409, "Такой slug задания уже существует")

    for field in ("title", "description", "order_index", "is_active"):
        if field in updates and updates[field] is None:
            raise HTTPException(400, f"{field} не может быть пустым")

    root = settings.exercises_dir.resolve()
    folder = Path(exercise.folder_path)

    if not folder.is_absolute():
        folder = root / folder

    folder = folder.resolve()

    if not folder.is_relative_to(root):
        raise HTTPException(400, "Недопустимый путь к заданию")

    if "setup_sql" in updates:
        (folder / "setup.sql").write_text(
            updates.pop("setup_sql"), encoding="utf-8"
        )

    if "solution_sql" in updates:
        (folder / "solution.sql").write_text(
            updates.pop("solution_sql"), encoding="utf-8"
        )

    updates.pop("folder_path", None)

    try:
        for field, value in updates.items():
            setattr(exercise, field, value)

        db.commit()
        db.refresh(exercise)

    except Exception:
        db.rollback()
        raise

    return get_admin_exercise_data(exercise)


# ============================================================
# ВЫПОЛНЕНИЕ SQL-ЗАПРОСА
# ============================================================

@router.post(
    "/exercises/{exercise_id}/run",
    tags=["Задания"],
    response_model=SQLExecutionResponse,
)
def execute_exercise_query(
    exercise_id: int,
    query_data: SQLSubmission,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    exercise = db.scalar(
        select(Exercise)
        .join(Lesson)
        .join(Course)
        .where(
            Exercise.id == exercise_id,
            Exercise.is_active.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    )

    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Задание не найдено",
        )

    if not SQL_EXECUTION_SLOTS.acquire(blocking=False):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Сервер занят выполнением SQL-запросов. Повторите попытку позже.",
        )

    try:
        result = run_query(
            exercise.folder_path,
            query_data.query,
        )
    finally:
        SQL_EXECUTION_SLOTS.release()

    return SQLExecutionResponse(**result)


# ============================================================
# ПРОВЕРКА РЕШЕНИЯ И СОХРАНЕНИЕ ПОПЫТКИ
# ============================================================

@router.post(
    "/exercises/{exercise_id}/check",
    tags=["Задания"],
    response_model=ExerciseCheckResponse,
)
def check_exercise_solution(
    exercise_id: int,
    query_data: SQLSubmission,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    exercise = db.scalar(
        select(Exercise)
        .join(Lesson)
        .join(Course)
        .where(
            Exercise.id == exercise_id,
            Exercise.is_active.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    )

    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Задание не найдено",
        )

    if not SQL_EXECUTION_SLOTS.acquire(blocking=False):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Сервер занят выполнением SQL-запросов. Повторите попытку позже.",
        )

    try:
        result = check_query(
            exercise.folder_path,
            query_data.query,
        )
    finally:
        SQL_EXECUTION_SLOTS.release()

    attempt = ExerciseAttempt(
        user_id=current_user.id,
        exercise_id=exercise.id,
        submitted_query=query_data.query,
        is_correct=result["is_correct"],
        result_message=result["message"],
    )

    db.add(attempt)
    db.commit()

    return ExerciseCheckResponse(**result)


# ============================================================
# ИСТОРИЯ ПОПЫТОК
# ============================================================

@router.get(
    "/attempts",
    tags=["Попытки"],
    response_model=list[ExerciseAttemptResponse],
)
def get_attempts(
    exercise_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    query = select(ExerciseAttempt)

    if current_user.role != "admin":
        query = query.where(
            ExerciseAttempt.user_id == current_user.id
        )

    if exercise_id is not None:
        query = query.where(
            ExerciseAttempt.exercise_id == exercise_id
        )

    return db.scalars(
        query.order_by(ExerciseAttempt.created_at.desc())
    ).all()


# ============================================================
# ПРОГРЕСС ОБУЧЕНИЯ
# ============================================================


@router.get(
    "/progress",
    tags=["Прогресс"],
    response_model=ProgressResponse,
)
def get_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Общее количество активных упражнений
    total_exercises = db.scalar(
        select(func.count(Exercise.id))
        .join(Lesson)
        .join(Course)
        .where(
            Exercise.is_active.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    ) or 0

    # Количество уникальных правильно выполненных упражнений
    completed_exercises = db.scalar(
        select(func.count(distinct(ExerciseAttempt.exercise_id)))
        .join(Exercise)
        .join(Lesson)
        .join(Course)
        .where(
            ExerciseAttempt.user_id == current_user.id,
            ExerciseAttempt.is_correct.is_(True),
            Exercise.is_active.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    ) or 0

    # Количество завершённых уроков
    completed_lessons = db.scalar(
        select(func.count(LessonProgress.id))
        .join(Lesson)
        .join(Course)
        .where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.is_completed.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    ) or 0

    # Общий процент выполнения упражнений
    progress_percent = (
        completed_exercises / total_exercises * 100
        if total_exercises > 0
        else 0.0
    )

    return ProgressResponse(
        total_exercises=total_exercises,
        completed_exercises=completed_exercises,
        completed_lessons=completed_lessons,
        progress_percent=round(progress_percent, 2),
    )

# ============================================================
# ВРЕМЯ ОБУЧЕНИЯ
# ============================================================

@router.get(
    "/study-time",
    tags=["Прогресс"],
    response_model=StudyTimeResponse,
)
def get_study_time(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    study_time = db.scalar(
        select(StudyTime).where(
            StudyTime.user_id == current_user.id
        )
    )

    return StudyTimeResponse(
        total_seconds=study_time.total_seconds if study_time else 0
    )


@router.post(
    "/study-time/add",
    tags=["Прогресс"],
    response_model=StudyTimeResponse,
)
def add_study_time(
    time_data: StudyTimeAddRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    study_time = db.scalar(
        select(StudyTime).where(
            StudyTime.user_id == current_user.id
        )
    )

    if study_time is None:
        study_time = StudyTime(
            user_id=current_user.id,
            total_seconds=0,
        )
        db.add(study_time)

    study_time.total_seconds += time_data.seconds
    study_time.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(study_time)

    return StudyTimeResponse(
        total_seconds=study_time.total_seconds
    )

# ============================================================
# ЗАВЕРШЕНИЕ УРОКА
# ============================================================

@router.post(
    "/lessons/{lesson_id}/complete",
    tags=["Уроки"],
    response_model=LessonProgressResponse,
)
def complete_lesson(
    lesson_id: int,
    completion_data: LessonCompletionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    lesson = db.get(Lesson, lesson_id)

    if not lesson or not lesson.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Урок не найден",
        )

    progress = db.scalar(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )

    if not progress:
        progress = LessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
        )
        db.add(progress)

    progress.is_completed = completion_data.is_completed

    progress.completed_at = (
        datetime.now(timezone.utc)
        if completion_data.is_completed
        else None
    )

    db.commit()
    db.refresh(progress)

    return progress


# ============================================================
# ПРОГРЕСС СТУДЕНТОВ ДЛЯ АДМИНИСТРАТОРА
# ============================================================

@router.get(
    "/admin/students",
    tags=["Администрирование"],
    response_model=list[UserAdminResponse],
)
def get_students_progress(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):

    students = db.scalars(
        select(User)
        .where(User.role == "student")
        .order_by(User.id)
    ).all()

    total_exercises = db.scalar(
        select(func.count(Exercise.id))
        .join(Lesson)
        .join(Course)
        .where(
            Exercise.is_active.is_(True),
            Lesson.is_active.is_(True),
            Course.is_active.is_(True),
        )
    ) or 0

    result = []

    for student in students:

        attempts_count = db.scalar(
            select(func.count(ExerciseAttempt.id))
            .where(ExerciseAttempt.user_id == student.id)
        ) or 0

        completed_count = db.scalar(
            select(func.count(distinct(ExerciseAttempt.exercise_id)))
            .join(Exercise)
            .join(Lesson)
            .join(Course)
            .where(
                ExerciseAttempt.user_id == student.id,
                ExerciseAttempt.is_correct.is_(True),
                Exercise.is_active.is_(True),
                Lesson.is_active.is_(True),
                Course.is_active.is_(True),
            )
        ) or 0

        progress_percent = (
            completed_count / total_exercises * 100
            if total_exercises > 0
            else 0.0
        )

        result.append(
            UserAdminResponse(
                id=student.id,
                email=student.email,
                role=student.role,
                is_active=student.is_active,
                created_at=student.created_at,
                attempts=attempts_count,
                completed_exercises=completed_count,
                progress_percent=round(progress_percent, 2),
            )
        )

    return result

# ============================================================
# ТЕСТИРОВАНИЕ — ПОЛУЧЕНИЕ И СОЗДАНИЕ ВОПРОСОВ
# ============================================================

@router.get(
    "/lessons/{lesson_id}/quiz",
    response_model=list[QuizQuestionResponse],
)
def get_lesson_quiz(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lesson = db.get(Lesson, lesson_id)

    if not lesson:
        raise HTTPException(
            status_code=404,
            detail="Урок не найден",
        )

    questions = db.scalars(
        select(QuizQuestion)
        .where(
            QuizQuestion.lesson_id == lesson_id,
            QuizQuestion.is_active == True,
        )
        .order_by(QuizQuestion.order_index)
    ).all()

    # Правильные ответы намеренно не передаются клиенту.
    return [
        {
            "id": question.id,
            "lesson_id": question.lesson_id,
            "question_text": question.question_text,
            "question_type": question.question_type,
            "options": question.options,
            "left_items": question.left_items,
            "right_items": question.right_items,
            "order_index": question.order_index,
        }
        for question in questions
    ]


@router.post(
    "/quiz/questions",
    response_model=QuizQuestionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_quiz_question(
    data: QuizQuestionCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    lesson = db.get(Lesson, data.lesson_id)

    if not lesson:
        raise HTTPException(
            status_code=404,
            detail="Урок не найден",
        )

    if data.question_type not in (
        "single_choice",
        "multiple_choice",
        "matching",
    ):
        raise HTTPException(
            status_code=400,
            detail="Неизвестный тип вопроса",
        )

    if data.question_type in ("single_choice", "multiple_choice"):
        if not isinstance(data.options, list) or not data.options:
            raise HTTPException(
                status_code=400,
                detail="Для этого вопроса нужны варианты ответа",
            )

    if data.question_type == "matching":
        if not data.left_items or not data.right_items:
            raise HTTPException(
                status_code=400,
                detail="Для сопоставления нужны оба списка",
            )

        if not isinstance(data.correct_answer, dict):
            raise HTTPException(
                status_code=400,
                detail="Правильный ответ для сопоставления должен быть объектом",
            )

    question = QuizQuestion(
        lesson_id=data.lesson_id,
        question_text=data.question_text,
        question_type=data.question_type,
        options=data.options,
        left_items=data.left_items,
        right_items=data.right_items,
        correct_answer=data.correct_answer,
        explanation=data.explanation,
        order_index=data.order_index,
    )

    db.add(question)
    db.commit()
    db.refresh(question)

    return {
        "id": question.id,
        "lesson_id": question.lesson_id,
        "question_text": question.question_text,
        "question_type": question.question_type,
        "options": question.options,
        "left_items": question.left_items,
        "right_items": question.right_items,
        "order_index": question.order_index,
    }
# ============================================================
# АДМИН-ПАНЕЛЬ — УПРАВЛЕНИЕ ВОПРОСАМИ ТЕСТОВ
# ============================================================

@router.get(
    "/admin/quiz/questions",
    response_model=list[QuizQuestionAdminResponse],
)
def get_admin_quiz_questions(
    lesson_id: int | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    query = select(QuizQuestion)

    if lesson_id is not None:
        query = query.where(QuizQuestion.lesson_id == lesson_id)

    questions = db.scalars(
        query.order_by(
            QuizQuestion.lesson_id,
            QuizQuestion.order_index,
            QuizQuestion.id,
        )
    ).all()

    return [
        {
            "id": question.id,
            "lesson_id": question.lesson_id,
            "question_text": question.question_text,
            "question_type": question.question_type,
            "options": question.options,
            "left_items": question.left_items,
            "right_items": question.right_items,
            "order_index": question.order_index,
            "correct_answer": question.correct_answer,
            "explanation": question.explanation,
            "is_active": question.is_active,
        }
        for question in questions
    ]


@router.put(
    "/admin/quiz/questions/{question_id}",
    response_model=QuizQuestionAdminResponse,
)
def update_admin_quiz_question(
    question_id: int,
    data: QuizQuestionUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    question = db.get(QuizQuestion, question_id)

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Вопрос не найден",
        )

    updates = data.model_dump(exclude_unset=True)

    # Проверяем итоговые значения, учитывая неизменённые поля.
    lesson_id = updates.get("lesson_id", question.lesson_id)
    question_text = updates.get("question_text", question.question_text)
    question_type = updates.get("question_type", question.question_type)
    options = updates.get("options", question.options)
    left_items = updates.get("left_items", question.left_items)
    right_items = updates.get("right_items", question.right_items)
    correct_answer = updates.get(
        "correct_answer",
        question.correct_answer,
    )

    lesson = db.get(Lesson, lesson_id)

    if not lesson:
        raise HTTPException(
            status_code=404,
            detail="Урок не найден",
        )

    if not question_text or not question_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Текст вопроса не может быть пустым",
        )

    if question_type not in (
        "single_choice",
        "multiple_choice",
        "matching",
    ):
        raise HTTPException(
            status_code=400,
            detail="Неизвестный тип вопроса",
        )

    if correct_answer is None:
        raise HTTPException(
            status_code=400,
            detail="Необходимо указать правильный ответ",
        )

    if question_type in ("single_choice", "multiple_choice"):
        if not isinstance(options, list) or not options:
            raise HTTPException(
                status_code=400,
                detail="Для этого вопроса нужны варианты ответа",
            )

    if question_type == "matching":
        if not left_items or not right_items:
            raise HTTPException(
                status_code=400,
                detail="Для сопоставления нужны оба списка",
            )

        if not isinstance(correct_answer, dict):
            raise HTTPException(
                status_code=400,
                detail="Правильный ответ для сопоставления должен быть объектом",
            )

    for field, value in updates.items():
        setattr(question, field, value)

    db.commit()
    db.refresh(question)

    return {
        "id": question.id,
        "lesson_id": question.lesson_id,
        "question_text": question.question_text,
        "question_type": question.question_type,
        "options": question.options,
        "left_items": question.left_items,
        "right_items": question.right_items,
        "order_index": question.order_index,
        "correct_answer": question.correct_answer,
        "explanation": question.explanation,
        "is_active": question.is_active,
    }

# ============================================================
# ТЕСТИРОВАНИЕ — ПРОВЕРКА ОТВЕТОВ И СОХРАНЕНИЕ РЕЗУЛЬТАТА
# ============================================================

@router.post(
    "/lessons/{lesson_id}/quiz/submit",
    response_model=QuizResultResponse,
)
def submit_lesson_quiz(
    lesson_id: int,
    data: QuizSubmission,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lesson = db.get(Lesson, lesson_id)

    if not lesson:
        raise HTTPException(status_code=404, detail="Урок не найден")

    questions = db.scalars(
        select(QuizQuestion)
        .where(
            QuizQuestion.lesson_id == lesson_id,
            QuizQuestion.is_active == True,
        )
        .order_by(QuizQuestion.order_index)
    ).all()

    if not questions:
        raise HTTPException(
            status_code=404,
            detail="В этом уроке пока нет теста",
        )

    submitted_ids = [answer.question_id for answer in data.answers]
    expected_ids = {question.id for question in questions}

    if len(submitted_ids) != len(set(submitted_ids)):
        raise HTTPException(
            status_code=400,
            detail="Нельзя отправлять ответ на один вопрос несколько раз",
        )

    if set(submitted_ids) != expected_ids:
        raise HTTPException(
            status_code=400,
            detail="Нужно ответить на все вопросы теста",
        )

    answers_by_id = {
        answer.question_id: answer.answer_data
        for answer in data.answers
    }

    attempt = QuizAttempt(
        user_id=current_user.id,
        lesson_id=lesson_id,
        score=0,
        max_score=len(questions),
        correct_count=0,
    )

    db.add(attempt)
    db.flush()

    results = []
    score = 0
    correct_count = 0

    for question in questions:
        user_answer = answers_by_id[question.id]
        correct_answer = question.correct_answer

        if question.question_type == "single_choice":
            is_correct = user_answer == correct_answer

        elif question.question_type == "multiple_choice":
            is_correct = (
                isinstance(user_answer, list)
                and isinstance(correct_answer, list)
                and len(user_answer) == len(set(user_answer))
                and set(user_answer) == set(correct_answer)
            )

        elif question.question_type == "matching":
            is_correct = (
                isinstance(user_answer, dict)
                and isinstance(correct_answer, dict)
                and user_answer == correct_answer
            )

        else:
            is_correct = False

        points = 1 if is_correct else 0
        score += points

        if is_correct:
            correct_count += 1

        db.add(
            QuizAnswer(
                attempt_id=attempt.id,
                question_id=question.id,
                answer_data=user_answer,
                is_correct=is_correct,
                points_earned=points,
            )
        )

        results.append(
            QuizQuestionResult(
                question_id=question.id,
                question_text=question.question_text,
                is_correct=is_correct,
                points_earned=points,
                explanation=question.explanation,
                correct_answer=correct_answer,
            )
        )

    attempt.score = score
    attempt.correct_count = correct_count

    db.commit()

    return QuizResultResponse(
        attempt_id=attempt.id,
        lesson_id=lesson_id,
        score=score,
        max_score=len(questions),
        correct_count=correct_count,
        total_questions=len(questions),
        percentage=round(score / len(questions) * 100, 2),
        results=results,
    )

# ============================================================
# ТЕСТИРОВАНИЕ — ИСТОРИЯ ПОПЫТОК
# ============================================================

@router.get(
    "/quiz/attempts",
    response_model=list[QuizAttemptHistoryResponse],
)
def get_quiz_attempts(
    lesson_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(QuizAttempt).where(
        QuizAttempt.user_id == current_user.id
    )

    if lesson_id is not None:
        query = query.where(
            QuizAttempt.lesson_id == lesson_id
        )

    attempts = db.scalars(
        query.order_by(QuizAttempt.created_at.desc())
    ).all()

    return attempts
