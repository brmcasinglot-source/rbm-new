# Security Review Report

## Report Details

| Item | Details |
|---|---|
| Application | CNHS Bullying Reporting System |
| Review date | 2026-12-10 |
| Scope | Local repository and locally running application at `http://localhost:5173/` |
| Review type | Authorized source-code security review and configuration review |
| Overall risk | Medium |

## Executive Summary

The review identified one confirmed security issue. The student registration workflow creates verified student records with `approved: true`, bypassing the intended administrator approval gate.

No exploit was performed outside the local application scope.

## Results Summary

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | MEDIUM | `supabase/functions/_shared/api.js` | 825-835 | Student accounts are approved automatically after email verification | 9/10 |

## Finding 1: Administrator Approval Bypass

### Status

Confirmed.

### Severity

MEDIUM

### Confidence

9/10

### Affected Component

Verified student registration in the Supabase Edge Function.

### Evidence

The verified-registration handler inserts a student profile with the following approval state:

- `approved: true` is set in `supabase/functions/_shared/api.js:825-835`.
- Login is blocked when `student.approved` is false in `supabase/functions/_shared/api.js:867-868`.
- The OTP login path performs the same approval check in `supabase/functions/_shared/api.js:894-895`.
- The administrative approval function sets `approved: true` in `src/data/store.js:932-944`.
- The setup documentation states that a student account still requires dashboard approval after verification in `supabase/ADMIN_SETUP.md:19-20`.

The direct profile-insertion behavior conflicts with the approval state described and enforced by the rest of the application.

### Impact

Anyone able to complete student registration and email verification can receive an approved student profile without administrator action. This can allow unauthorized access to student-only workflows and reporting functionality intended to remain unavailable until enrollment review.

### Recommended Remediation

1. Change the verified student profile insertion to use `approved: false`.
2. Preserve the administrator approval workflow in `approveStudentAccount`.
3. Continue sending administrators pending-account notifications after verification.
4. Test the following cases:
   - A newly verified student cannot log in before approval.
   - An administrator can approve the student.
   - The approved student can log in.
   - A student cannot change their own approval state.

## Methodology

The review included:

- Source review of authentication and student approval logic.
- Review of account registration and login handlers.
- Review of administrator approval behavior.
- Review of administrator setup documentation.
- Comparison of intended approval behavior against implemented behavior.

## Limitations

- This review did not perform destructive testing or testing against external systems.
- Runtime coverage was limited to source and local deployment configuration available in the workspace.
- Additional findings may require authenticated testing and live Supabase policy validation to confirm.

## Remediation Priority

Address Finding 1 first. It affects authorization and enrollment controls.
