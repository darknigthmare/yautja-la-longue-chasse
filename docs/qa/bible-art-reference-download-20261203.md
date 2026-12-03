# Temporary third-party review-angle downloader — triage 3

This isolated increment restores the original no-checkout bounded image downloader, replacing only the exact input URLs, their HTTPS host allowlist and descriptive provenance metadata. Three photos are requested from OAFE and a Livedoor review. They are independent review-angle candidates, not verified primary manufacturer references. Identity and usefulness remain unconfirmed until actual pixel inspection. The earlier reference batches and native Ahab atlas metrology remain preserved in their immutable evidence commits.

The byte limit, Content-Type and decoded-format checks, dimension limit, exact-byte preservation, Git evidence publishing and explicit partial failure behavior remain unchanged. The job neither generates nor edits images, nor integrates runtime sprites. Its code does not relax the native atlas alpha/frame criteria; that ingestion workflow remains preserved at commit c6a432d15a36711b064b34855a1166767d86bdc3.

Root advances the existing PR251 trigger from c6a432d15a36711b064b34855a1166767d86bdc3 to this child commit. PR251 is currently open, so a synchronize event is sufficient for one run. Do not merge this operational workflow into main.
