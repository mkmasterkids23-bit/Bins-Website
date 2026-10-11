ALTER TABLE public.meetings
  ADD COLUMN IF NOT EXISTS reminder_offsets_minutes integer[] NOT NULL DEFAULT ARRAY[60];

UPDATE public.meetings m
SET reminder_offsets_minutes = COALESCE(
  (
    SELECT array_agg(DISTINCT mr.offset_minutes ORDER BY mr.offset_minutes DESC)
    FROM public.meeting_reminders mr
    WHERE mr.meeting_id = m.id AND mr.status <> 'cancelled'
  ),
  ARRAY[m.reminder_offset_minutes]
);

ALTER TABLE public.meeting_reminders
  DROP CONSTRAINT IF EXISTS meeting_reminders_meeting_id_user_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS meeting_reminders_meeting_user_offset_key
  ON public.meeting_reminders (meeting_id, user_id, offset_minutes);
