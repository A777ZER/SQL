
from fastapi import FastAPI
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address
from back.config import settings
from back.api import router


MAX_REQUEST_SIZE = 1_048_576  # 1 МБ
# Глобальное ограничение частоты запросов
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["120/minute"],
)


class RequestSizeLimitMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        content_length = headers.get(b"content-length")

        if content_length:
            try:
                if int(content_length) > MAX_REQUEST_SIZE:
                    await self.send_too_large(send)
                    return
            except ValueError:
                await self.send_bad_request(send)
                return

        received_size = 0

        async def limited_receive():
            nonlocal received_size

            message = await receive()

            if message["type"] == "http.request":
                received_size += len(message.get("body", b""))

                if received_size > MAX_REQUEST_SIZE:
                    raise RequestTooLargeError()

            return message

        try:
            await self.app(scope, limited_receive, send)
        except RequestTooLargeError:
            await self.send_too_large(send)

    @staticmethod
    async def send_too_large(send):
        body = b'{"detail":"Request body too large. Maximum size is 1 MB."}'
        await send({
            "type": "http.response.start",
            "status": 413,
            "headers": [
                (b"content-type", b"application/json"),
                (b"content-length", str(len(body)).encode()),
            ],
        })
        await send({
            "type": "http.response.body",
            "body": body,
        })

    @staticmethod
    async def send_bad_request(send):
        body = b'{"detail":"Invalid Content-Length header."}'
        await send({
            "type": "http.response.start",
            "status": 400,
            "headers": [
                (b"content-type", b"application/json"),
                (b"content-length", str(len(body)).encode()),
            ],
        })
        await send({
            "type": "http.response.body",
            "body": body,
        })


class RequestTooLargeError(Exception):
    pass


app = FastAPI(
    title=settings.app_name,
    description="Backend API для обучающей платформы SQL Trainer",
    version="1.0.0",
)
app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)

app.add_middleware(SlowAPIMiddleware)
app.add_middleware(RequestSizeLimitMiddleware)

app.include_router(router)


@app.get("/", tags=["Система"])
def root():
    return {
        "success": True,
        "message": "SQL Trainer Backend работает"
    }


@app.get("/health", tags=["Система"])
def health_check():
    return {
        "status": "healthy"
    }
