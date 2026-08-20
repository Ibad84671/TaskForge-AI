# Changelog

## Unreleased — Enterprise Upgrade

- Rebuilt the TaskForge workspace UI around a focused, responsive productivity design system.
- Repaired broken frontend API/auth modules and removed the committed bearer token from active source.
- Added task status, priority, due date, description, search and server-side filtering.
- Added keyboard shortcuts and command palette.
- Added explicit AI actions with graceful failure behavior and confirmation semantics.
- Hardened backend ownership around Cognito `sub` claims.
- Replaced table scans with user-partition queries and pagination tokens.
- Consolidated AWS infrastructure into the SAM/CloudFormation source of truth.
- Added private S3 + CloudFront OAC delivery.
- Added one-command Bash/PowerShell deployment and cleanup workflows.
- Added CI quality/security checks and repository documentation.
