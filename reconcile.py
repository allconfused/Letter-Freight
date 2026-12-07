"""Resolve naive local incident timestamps without guessing a DST fold."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
import json
import re


def reconcile(wall, zone, offset=None):
    local = datetime.fromisoformat(wall)
    if local.tzinfo is not None or "T" not in wall:
        raise ValueError("Supply a naive ISO timestamp and a separate offset")
    if offset is not None and not re.fullmatch(r"[+-](?:[01]\d|2[0-3]):[0-5]\d", offset):
        raise ValueError("Offset must use ±HH:MM")
    try:
        tz = ZoneInfo(zone)
    except (ZoneInfoNotFoundError, ValueError):
        return "unknown-zone", None, "offsetcheck"
    candidates = {}
    for fold in (0, 1):
        utc = local.replace(tzinfo=tz, fold=fold).astimezone(timezone.utc)
        back = utc.astimezone(tz)
        if back.replace(tzinfo=None) == local:
            candidates[utc] = back.strftime("%z")
    if not candidates:
        return "gap", None, "gapcheck"
    if offset is None and len(candidates) > 1:
        return "ambiguous", None, "foldcheck"
    for instant, actual in candidates.items():
        if offset is None or actual == offset.replace(":", ""):
            rule = "foldcheck" if len(candidates) > 1 else "offsetcheck"
            return "resolved", instant.isoformat().replace("+00:00", "Z"), rule
    return "conflict", None, "offsetcheck"


if __name__ == "__main__":
    from pathlib import Path
    import subprocess
    from hashlib import sha256
    events = []
    for record in json.loads(Path("samples.json").read_text()):
        status, utc, rule = reconcile(**record["input"])
        bundle = rule + ".receipt.json"
        proof = json.loads(subprocess.check_output(
            ["knolo", "receipt", "cite", bundle, "--pack", "skills.v5"]))
        if proof != json.loads(Path(rule+".cite.json").read_text()) or proof["bundleSha256"] != "sha256-" + sha256(Path(bundle).read_bytes()).hexdigest():
            raise ValueError("Bundle changed during verification")
        if json.loads(Path(bundle).read_text())["receipt"]["query"] != rule:
            raise ValueError("Unexpected rule")
        events.append(dict(id=record["id"], status=status, utc=utc,
                           citation=rule+".cite.json", digest=proof["bundleSha256"]))
    print(json.dumps(sorted(events, key=lambda item: (item["utc"] is None, item["utc"])), indent=2))
