import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import MeetingAssistantPanel from '@/components/meetings/MeetingAssistantPanel';

export default function MeetingAssistant() {
  const location = useLocation();
  const assistantMeeting = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return {
      meetingId: params.get('meetingId') || '',
      title: params.get('title') || 'Meeting Assistant',
    };
  }, [location.search]);

  return (
    <div className="h-screen">
      <MeetingAssistantPanel meetingId={assistantMeeting.meetingId} meetingTitle={assistantMeeting.title} />
    </div>
  );
}
