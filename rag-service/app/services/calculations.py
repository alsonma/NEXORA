
def calculate_leave_balance(
    entitlements: dict,
    used_leave: dict
) -> dict:

    categories = ["annual", "sick", "casual"]

    result = {}

    for category in categories:

        entitlement = entitlements.get(category)
        used = used_leave.get(category)

        if entitlement is None or used is None:
            raise ValueError(
                f"Missing leave information for {category}"
            )

        if entitlement < 0 or used < 0:
            raise ValueError(
                "Leave values cannot be negative"
            )

        if used > entitlement:
            raise ValueError(
                f"Used leave exceeds entitlement for {category}"
            )

        result[category] = {
            "entitlement": entitlement,
            "used": used,
            "remaining": entitlement - used
        }

    result["total"] = {
        "entitlement": sum(
            result[c]["entitlement"] for c in categories
        ),
        "used": sum(
            result[c]["used"] for c in categories
        ),
        "remaining": sum(
            result[c]["remaining"] for c in categories
        )
    }

    return result
