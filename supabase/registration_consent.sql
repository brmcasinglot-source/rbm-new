-- Add this column to the existing student profile table.
-- Leave existing rows NULL; do not imply consent was previously provided.
alter table public.students
  add column if not exists consent_accepted_at timestamptz;

comment on column public.students.consent_accepted_at is
  'Server-recorded timestamp when the student completed registration after accepting both consent documents.';
