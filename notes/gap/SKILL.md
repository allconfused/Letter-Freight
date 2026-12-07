# Missing local time
Rule gapcheck. If neither candidate returns to the same wall time through UTC, quarantine the record. In America/Edmonton on 2025-03-09, 02:30 never occurred. An asserted offset cannot repair a nonexistent local time. Keep the original timestamp, zone and source ID for investigation. Avoid silently advancing it to 03:30.
