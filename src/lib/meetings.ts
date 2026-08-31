export function openSplitMeetingWindow({
  meetingId,
  meetingTitle,
  meetLink,
}: {
  meetingId: string;
  meetingTitle: string;
  meetLink?: string;
}) {
  // Use actual available screen dimensions and offsets for multi-monitor setups
  const screenLeft = typeof window.screenLeft !== 'undefined' ? window.screenLeft : window.screenX || 0;
  const screenTop = typeof window.screenTop !== 'undefined' ? window.screenTop : window.screenY || 0;
  const availWidth = window.screen?.availWidth || window.innerWidth || 1920;
  const availHeight = window.screen?.availHeight || window.innerHeight || 1080;

  // Split: Left = Google Meet (70%), Right = Meeting Assistant (30%)
  const leftWidth = Math.floor(availWidth * 0.70);
  const rightWidth = Math.max(360, availWidth - leftWidth);

  const meetFeatures = `left=${screenLeft},top=${screenTop},width=${leftWidth},height=${availHeight},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`;
  const assistantFeatures = `left=${screenLeft + leftWidth},top=${screenTop},width=${rightWidth},height=${availHeight},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`;

  const assistantUrl = `${window.location.origin}/meeting-assistant?meetingId=${encodeURIComponent(meetingId)}&title=${encodeURIComponent(meetingTitle)}`;

  let meetWin: Window | null = null;
  let assistantWin: Window | null = null;

  if (meetLink) {
    meetWin = window.open(meetLink, `sloreca_meet_${meetingId}`, meetFeatures);
    if (meetWin && !meetWin.closed) {
      try { meetWin.focus(); } catch (e) {}
    }
  }

  // Open assistant window directly without intermediate about:blank hop
  assistantWin = window.open(assistantUrl, `sloreca_assistant_${meetingId}`, assistantFeatures);
  if (assistantWin && !assistantWin.closed) {
    try { assistantWin.focus(); } catch (e) {}
  }

  // Detect popup blocker
  if ((meetLink && (!meetWin || meetWin.closed)) || !assistantWin || assistantWin.closed) {
    setTimeout(() => {
      alert("Please allow pop-ups for this site in your browser address bar so the side-by-side split screen can open every time.");
    }, 200);
  }
}
