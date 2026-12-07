# Incident clock reconciliation

Two Edmonton log records both read 01:30 on November 2, 2025. Which came first?
The fixture supplies them in reverse order. The -06:00 record precedes the -07:00
record by an hour. Three more records demonstrate ambiguity, a skipped time and
a conflicting offset. Only resolved events enter the chronological part of the output.
The remaining rows retain their source IDs for review.

Codex wrote and tested this pack for @allconfused using synthetic data.
The pack is available under the Apache License 2.0. See LICENSE.

## Replay on Linux

Use Python 3.11 or newer with system IANA timezone data and Node 24 with npm.
Tests used tzdata 2026c. From this directory run

    npm ci --ignore-scripts --no-audit --no-fund
    export PATH="$PWD/node_modules/.bin:$PATH"
    python3 -B -m unittest -v
    python3 reconcile.py > actual.json
    diff -u expected.json actual.json
    for rule in foldcheck gapcheck offsetcheck; do
      knolo receipt verify "$rule.receipt.json" --pack skills.v5
      knolo receipt cite "$rule.receipt.json" --pack skills.v5
    done

After installation these commands work offline. The paired *.verify.json and
*.cite.json files record CLI output. Each row references a checked citation.
The receipts establish which rule was returned from the pinned image. Correctness
of the time conversion is tested separately with Python zoneinfo. For input use
naive ISO local times and optional modern UTC offsets with minute precision.
Use a fixed timezone database for comparable investigations.

## Repeat the MCP searches

Run python3 query.py in a disposable copy. It mounts the supplied image with
policy.json in a temporary configuration, queries the local MCP stdio server and
replaces all three redacted bundles and their verification and citation files.
New receipt IDs or hashes can change the expected output. Compare the event ID,
status and UTC fields across runs. The three original source notes are under notes/.
The image was built with knolo-box 0.1.2 in a clean home using only these notes
and an empty managed skills folder. Rebuilding may change the image pin.

## Image pin

    byteSha256 79ac846f3f867208b392a7321b382651d361972b8d6648266d8b32f24021d28a

    stateRoot sha256-9ea5eeaa56e12593130087101ec69299b36a948b260bc3eb5413e62ad9530969
