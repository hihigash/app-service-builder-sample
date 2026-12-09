from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, StringConstraints


ROOT = Path(__file__).resolve().parent
app = FastAPI(title="見積書デモ", docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")

ItemName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Quantity = Annotated[int, Field(strict=True, ge=1, le=9999)]
UnitPrice = Annotated[int, Field(strict=True, ge=0, le=100_000_000)]


class Item(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: ItemName
    quantity: Quantity
    unit_price: UnitPrice


class Estimate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: Annotated[list[Item], Field(min_length=1, max_length=20)]


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, _exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"message": "明細を確認してください。品名は80文字以内、数量は1〜9,999、単価は0〜100,000,000円の整数で入力してください。明細は1〜20件です。"},
    )


@app.get("/", include_in_schema=False)
def index():
    return FileResponse(ROOT / "static" / "index.html")


@app.get("/health", response_class=PlainTextResponse)
def health():
    return "OK\n"


@app.post("/api/estimate")
def calculate(estimate: Estimate):
    amounts = [item.quantity * item.unit_price for item in estimate.items]
    subtotal = sum(amounts)
    tax = subtotal // 10
    return {"amounts": amounts, "subtotal": subtotal, "tax": tax, "total": subtotal + tax}
