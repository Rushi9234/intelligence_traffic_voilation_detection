import logging
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from app.repositories.violations import get_violations, get_violation_by_id
from app.services.report_service import generate_violations_pdf, generate_challan_pdf

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/violations/pdf")
async def violations_pdf():
    try:
        violations = await get_violations(limit=50)
        pdf_bytes = generate_violations_pdf(violations)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=violations_report.pdf"},
        )
    except Exception as e:
        logger.error(f"PDF generation failed: {e}", exc_info=True)
        raise HTTPException(500, f"PDF generation failed: {str(e)}")


@router.get("/violations/{vid}/challan")
async def download_challan(vid: str):
    try:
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
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Challan generation failed for {vid}: {e}", exc_info=True)
        raise HTTPException(500, f"Challan generation failed: {str(e)}")
