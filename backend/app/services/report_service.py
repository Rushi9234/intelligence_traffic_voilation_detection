"""
PDF report generation — bulk violations report + individual E-Challan.
Uses 'Rs.' instead of the rupee symbol to avoid font encoding issues.
"""
from io import BytesIO
from datetime import datetime
from collections import Counter
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph,
    Spacer, HRFlowable,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT

# ── Helpers ───────────────────────────────────────────────────

def _fmt_fine(amount) -> str:
    """Format fine amount using Rs. to avoid rupee symbol encoding issues."""
    try:
        return f"Rs. {float(amount):,.0f}" if amount else "—"
    except (TypeError, ValueError):
        return "—"

def _safe(val, fallback="—", max_len: int = 0) -> str:
    s = str(val).strip() if val else fallback
    if not s or s in ("None", "null", ""):
        return fallback
    if max_len and len(s) > max_len:
        return s[:max_len - 1] + "…"
    return s

def _plate(val) -> str:
    v = _safe(val, "Not Detected")
    return v if v != "—" else "Not Detected"

def _owner(val) -> str:
    v = _safe(val, "")
    if not v or v in ("Unknown / Not Registered", "Unknown", "—"):
        return "Demo Owner Pending"
    return v[:28]

def _short_id(val) -> str:
    s = _safe(val, "—")
    return s[-8:] if len(s) > 8 else s

def _deduplicate(violations: list[dict]) -> list[dict]:
    """
    Remove duplicate violations: same plate + same type within 60 seconds.
    Keeps the first occurrence of each (plate, type) pair per minute window.
    """
    seen: dict[tuple, float] = {}
    result = []
    for v in violations:
        plate = (v.get("plate_number") or "NOPLATE").upper()
        vtype = v.get("violation_type", "")
        key = (plate, vtype)
        # Parse timestamp
        ts_raw = v.get("timestamp", "")
        try:
            ts = datetime.fromisoformat(str(ts_raw).replace("Z", "+00:00")).timestamp()
        except Exception:
            ts = 0.0
        last = seen.get(key, -999)
        if ts - last >= 60:
            seen[key] = ts
            result.append(v)
    return result


# ── Bulk violations report ────────────────────────────────────
def generate_violations_pdf(violations: list[dict]) -> bytes:
    # Deduplicate before rendering
    violations = _deduplicate(violations)

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=1.5*cm, rightMargin=1.5*cm,
        topMargin=1.8*cm, bottomMargin=1.8*cm,
    )
    styles = getSampleStyleSheet()
    elements = []

    # ── Title block ──
    title_style = ParagraphStyle(
        "rpt_title", parent=styles["Title"],
        fontSize=16, spaceAfter=2, textColor=colors.HexColor("#0f172a"),
    )
    sub_style = ParagraphStyle(
        "rpt_sub", parent=styles["Normal"],
        fontSize=8, textColor=colors.HexColor("#64748b"),
    )
    elements.append(Paragraph("SmartTraffic AI — Violation Summary Report", title_style))
    elements.append(Paragraph(
        f"Generated: {datetime.utcnow().strftime('%d %b %Y, %H:%M UTC')}  |  "
        f"Records shown: {len(violations)}",
        sub_style,
    ))
    elements.append(Spacer(1, 8))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
    elements.append(Spacer(1, 8))

    # ── Summary stats ──
    if violations:
        total_fine = sum(float(v.get("fine_amount") or 0) for v in violations)
        type_counts = Counter(v.get("violation_type", "unknown") for v in violations)
        status_counts = Counter(v.get("status", "pending") for v in violations)

        summary_data = [
            ["Total Violations", str(len(violations)),
             "Total Fine", f"Rs. {total_fine:,.0f}"],
        ]
        for vtype, cnt in type_counts.most_common():
            label = vtype.replace("_", " ").title()
            summary_data.append([label, str(cnt), "", ""])

        summary_table = Table(summary_data, colWidths=[5*cm, 3*cm, 5*cm, 3*cm])
        summary_table.setStyle(TableStyle([
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, 0), "Helvetica-Bold"),
            ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#334155")),
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#e2e8f0")),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(summary_table)
        elements.append(Spacer(1, 12))

    # ── No violations case ──
    if not violations:
        elements.append(Spacer(1, 30))
        elements.append(Paragraph(
            "No violations found in the database.",
            ParagraphStyle("nv", parent=styles["Normal"],
                           fontSize=12, textColor=colors.HexColor("#64748b"),
                           alignment=TA_CENTER),
        ))
        elements.append(Spacer(1, 30))
    else:
        # ── Violations table ──
        headers = ["#", "ID", "Type", "Plate", "Owner", "Vehicle", "Fine", "Speed", "Location", "Time", "Status"]
        rows = [headers]
        for i, v in enumerate(violations, 1):
            rows.append([
                str(i),
                _short_id(v.get("id")),
                v.get("violation_type", "").replace("_", " ").title(),
                _plate(v.get("plate_number")),
                _owner(v.get("owner_name")),
                _safe(v.get("vehicle_type"), "—", 12).title(),
                _fmt_fine(v.get("fine_amount")),
                f"{float(v.get('speed') or 0):.0f} km/h" if v.get("speed") else "—",
                _safe(v.get("location"), "—", 16),
                str(v.get("timestamp", ""))[:16].replace("T", " "),
                _safe(v.get("status"), "pending").upper(),
            ])

        col_widths = [0.6*cm, 1.4*cm, 2.4*cm, 2.4*cm, 3.2*cm, 1.8*cm, 2*cm, 1.6*cm, 2.4*cm, 2.4*cm, 1.6*cm]
        table = Table(rows, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 6.5),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#e2e8f0")),
            ("PADDING", (0, 0), (-1, -1), 4),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        elements.append(table)

    # ── Footer ──
    elements.append(Spacer(1, 16))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e2e8f0")))
    elements.append(Spacer(1, 6))
    elements.append(Paragraph(
        "Generated by SmartTraffic AI — Demo Enforcement System. "
        "Not a legally issued government challan. For academic demonstration only.",
        ParagraphStyle("footer", parent=styles["Normal"],
                       fontSize=6.5, textColor=colors.HexColor("#94a3b8"),
                       alignment=TA_CENTER),
    ))

    doc.build(elements)
    return buffer.getvalue()


# ── Individual E-Challan ──────────────────────────────────────
def generate_challan_pdf(violation: dict) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=2*cm, rightMargin=2*cm,
        topMargin=1.8*cm, bottomMargin=1.8*cm,
    )
    styles = getSampleStyleSheet()
    elements = []

    is_demo = bool(violation.get("is_demo_data"))

    # ── Header band ──
    header_data = [["TRAFFIC VIOLATION E-CHALLAN", "SmartTraffic AI"]]
    header_table = Table(header_data, colWidths=[13*cm, 4*cm])
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#0f172a")),
        ("TEXTCOLOR", (0, 0), (0, 0), colors.white),
        ("TEXTCOLOR", (1, 0), (1, 0), colors.HexColor("#faff69")),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (0, 0), 14),
        ("FONTSIZE", (1, 0), (1, 0), 9),
        ("PADDING", (0, 0), (-1, -1), 14),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (1, 0), (1, 0), "RIGHT"),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 4))
    elements.append(Paragraph(
        "Intelligent Traffic Enforcement System | Demo Notice — Not a legally issued government challan",
        ParagraphStyle("ch_sub", parent=styles["Normal"],
                       fontSize=7.5, textColor=colors.HexColor("#64748b")),
    ))
    elements.append(Spacer(1, 14))

    # ── Demo data notice ──
    if is_demo:
        demo_data = [["DEMO DATA: Owner and plate details are demo-mapped for academic demonstration."]]
        demo_table = Table(demo_data, colWidths=[17*cm])
        demo_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fef9c3")),
            ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#854d0e")),
            ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("PADDING", (0, 0), (-1, -1), 8),
        ]))
        elements.append(demo_table)
        elements.append(Spacer(1, 10))

    def section(title: str, rows: list[tuple]) -> list:
        elems = []
        elems.append(Paragraph(title, ParagraphStyle(
            "ch_sec", parent=styles["Normal"],
            fontSize=8.5, fontName="Helvetica-Bold",
            textColor=colors.HexColor("#0f172a"), spaceAfter=3,
        )))
        data = [[k, v] for k, v in rows]
        t = Table(data, colWidths=[5*cm, 12*cm])
        t.setStyle(TableStyle([
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#475569")),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1),
             [colors.HexColor("#f8fafc"), colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#e2e8f0")),
            ("PADDING", (0, 0), (-1, -1), 6),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        elems.append(t)
        elems.append(Spacer(1, 10))
        return elems

    vid = _safe(violation.get("id"), "N/A")
    ts = str(violation.get("timestamp", ""))[:19].replace("T", " ")
    fine = violation.get("fine_amount")
    fine_str = _fmt_fine(fine) if fine else "Rs. 500"
    speed_val = violation.get("speed")
    speed_str = f"{float(speed_val):.0f} km/h" if speed_val else "N/A"

    elements += section("CHALLAN DETAILS", [
        ("Challan ID",      vid),
        ("Date & Time",     ts),
        ("Location",        _safe(violation.get("location"), "Camera-01")),
        ("Violation Type",  violation.get("violation_type", "").replace("_", " ").upper()),
        ("Speed Recorded",  speed_str),
        ("Fine Amount",     fine_str),
        ("Status",          _safe(violation.get("status"), "pending").upper()),
    ])

    elements += section("VEHICLE DETAILS", [
        ("Plate Number",  _plate(violation.get("plate_number"))),
        ("Vehicle Type",  _safe(violation.get("vehicle_type"), "Unknown").title()),
    ])

    elements += section("OWNER DETAILS", [
        ("Owner Name",  _owner(violation.get("owner_name"))),
        ("Phone",       _safe(violation.get("owner_phone"), "N/A")),
        ("Email",       _safe(violation.get("owner_email"), "N/A")),
    ])

    # ── Fine payable box ──
    fine_data = [[f"TOTAL FINE PAYABLE: {fine_str}"]]
    fine_table = Table(fine_data, colWidths=[17*cm])
    fine_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fef08a")),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#0f172a")),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 13),
        ("PADDING", (0, 0), (-1, -1), 12),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ]))
    elements.append(fine_table)
    elements.append(Spacer(1, 18))

    elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e2e8f0")))
    elements.append(Spacer(1, 6))
    elements.append(Paragraph(
        "This is a computer-generated demo challan by SmartTraffic AI. "
        "Not a legally issued government notice. For academic demonstration purposes only.",
        ParagraphStyle("ch_disc", parent=styles["Normal"],
                       fontSize=7, textColor=colors.HexColor("#94a3b8"),
                       alignment=TA_CENTER),
    ))

    doc.build(elements)
    return buffer.getvalue()
