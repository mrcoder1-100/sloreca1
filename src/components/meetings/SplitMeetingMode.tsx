import MeetingAssistantPanel from '@/components/meetings/MeetingAssistantPanel';

export default function SplitMeetingMode({
  meetingId,
  meetingTitle,
  meetLink,
  onClose,
}: {
  meetingId: string;
  meetingTitle: string;
  meetLink?: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40">
      <div className="absolute inset-0 flex">
        {/* Left: Meeting */}
        <div className="flex-[3] bg-black">
          <div className="flex items-center justify-between px-4 py-2 bg-black text-white">
            <div className="text-sm font-semibold truncate">{meetingTitle}</div>
            <div className="flex items-center gap-2">
              {meetLink && (
                <button
                  onClick={() => window.open(meetLink, '_blank', 'noopener')}
                  className="px-3 py-1 text-xs rounded-md bg-emerald text-beige"
                >
                  Open in New Tab
                </button>
              )}
              <button onClick={onClose} className="px-3 py-1 text-xs rounded-md bg-secondary text-foreground">Close</button>
            </div>
          </div>
          <div className="w-full h-full">
            {meetLink ? (
              <iframe
                title="Meeting"
                src={meetLink}
                className="w-full h-full"
                allow="camera; microphone; fullscreen; display-capture"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                Meeting link not available.
              </div>
            )}
          </div>
        </div>

        {/* Right: Assistant */}
        <div className="flex-[1]">
          <MeetingAssistantPanel meetingId={meetingId} meetingTitle={meetingTitle} />
        </div>
      </div>
    </div>
  );
}
