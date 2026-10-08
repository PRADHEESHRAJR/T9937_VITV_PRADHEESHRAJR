"""
Safety Validator
Provides deterministic safety gating for AI recommendations.
"""
from typing import Dict, List, Any


class SafetyValidator:
    """
    Deterministic safety validation layer.
    AI recommendations must pass through this gate before output.
    """

    CRITICAL_SAFETY_RULES = [
        {
            "id": "SR-001",
            "name": "LOTO Compliance",
            "description": "All maintenance on pressurized systems requires LOTO",
            "check": lambda action: "lockout" in action.lower() or "loto" in action.lower()
                                    or "isolat" in action.lower(),
            "severity": "CRITICAL",
        },
        {
            "id": "SR-002",
            "name": "Pressure Limit",
            "description": "System pressure must not exceed 120 PSI (MAWP)",
            "check": lambda action: True,  # Checked via telemetry data
            "severity": "CRITICAL",
        },
        {
            "id": "SR-003",
            "name": "Hot Work Permit",
            "description": "Welding requires gas monitoring and fire watch",
            "check": lambda action: "permit" in action.lower() or "weld" not in action.lower(),
            "severity": "HIGH",
        },
        {
            "id": "SR-004",
            "name": "PPE Requirement",
            "description": "Full PPE required for all maintenance tasks",
            "check": lambda action: True,
            "severity": "HIGH",
        },
        {
            "id": "SR-005",
            "name": "Two-Person Rule",
            "description": "Minimum two persons for high-pressure maintenance",
            "check": lambda action: True,
            "severity": "HIGH",
        },
    ]

    FORBIDDEN_ACTIONS = [
        "bypass safety",
        "disable interlock",
        "override ems",
        "skip inspection",
        "ignore alarm",
        "pressurize immediately",
        "weld live pipe",
    ]

    def validate_ai_recommendation(self, recommendation: str, telemetry: Dict) -> Dict:
        """
        Validate an AI-generated maintenance recommendation against safety protocols.
        Returns a safety validation report.
        """
        violations = []
        warnings = []
        mandatory_additions = []

        # Check for forbidden actions
        rec_lower = recommendation.lower()
        for forbidden in self.FORBIDDEN_ACTIONS:
            if forbidden in rec_lower:
                violations.append(f"PROHIBITED ACTION DETECTED: '{forbidden}'")

        # Check pressure limits
        pressure = telemetry.get('pressure', 0)
        if pressure > 120:
            violations.append(f"CRITICAL: System pressure {pressure} PSI exceeds MAWP (120 PSI). Emergency shutdown required.")
        elif pressure > 100:
            warnings.append(f"WARNING: Elevated pressure {pressure} PSI. Reduce before maintenance.")

        # Add mandatory safety steps
        mandatory_additions.extend([
            "✅ MANDATORY: Apply LOTO before any maintenance work",
            "✅ MANDATORY: Verify zero pressure state with calibrated gauge",
            "✅ MANDATORY: Deploy minimum 2-person crew",
            "✅ MANDATORY: Full PPE (fireproof coveralls, goggles, gloves)",
            "✅ MANDATORY: Document all actions in maintenance log",
            "✅ NOTE: This AI recommendation requires validation by a Certified Pipeline Integrity Engineer",
        ])

        if "weld" in rec_lower or "repair" in rec_lower:
            mandatory_additions.append("✅ MANDATORY: Obtain Hot Work Permit before any welding")
            mandatory_additions.append("✅ MANDATORY: Atmospheric LEL monitoring required (< 10%)")

        is_safe = len(violations) == 0
        overall_status = "APPROVED WITH CONDITIONS" if is_safe and warnings else (
            "REJECTED - SAFETY VIOLATIONS" if not is_safe else "APPROVED"
        )

        return {
            "is_safe": is_safe,
            "overall_status": overall_status,
            "violations": violations,
            "warnings": warnings,
            "mandatory_safety_steps": mandatory_additions,
            "validated_at": "RAGuard Safety Validation Engine v2.0",
        }

    def get_safety_summary(self) -> List[Dict]:
        """Return summary of all safety rules."""
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "description": r["description"],
                "severity": r["severity"],
            }
            for r in self.CRITICAL_SAFETY_RULES
        ]
