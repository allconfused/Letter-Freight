# Offset validation
Rule offsetcheck. A single distinct UTC candidate identifies a unique instant. If the input gives a numeric UTC offset, require agreement with the zone at that instant. Quarantine conflicts and unknown zones instead of using the server timezone. Keep source IDs even for simultaneous events. Record the timezone database version when reproducing an investigation.
