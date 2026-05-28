from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from app.repositories.violations import get_violations, get_violation_by_id, update_violation_status
from app.services.report_service import generate_violations_pdf, generate_challan_pdf
from app.services.notice_service import send_violation_notice

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/violations/pdf")
async def violations_pdf():
    violations = await get_violations(limit=200)
    pdf_bytes = generate_violations_pdf(violations)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=violations_report.pdf"},
    )


@router.get("/violations/{vid}/challan")
async def download_challan(vid: str):
    violation = await get_violation_by_id(vid)
    if not violation:
        raise HTTPException(404, "Violation not found")
    pdf_bytes = generate_challan_pdf(violation)
    plate = (violation.get("plate_number") or "unknown").replace(" ", "_")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=challan_{plate}.pdf"},
    )
