class AppError(Exception):
    """Raise anywhere in the app to produce the standard {"error", "detail"} JSON body."""

    def __init__(self, status_code: int, error: str, detail: str):
        self.status_code = status_code
        self.error = error
        self.detail = detail
        super().__init__(detail)
