const path = require('path');
const fs = require('fs');
const { readJson, writeJson } = require('../utils/db');
const { processHistoricalMeetingMemory } = require('../services/aiService');

const MEMORIES_FILE = 'meeting_memories.json';
const TASKS_FILE = 'tasks.json';
const PROJECTS_FILE = 'projects.json';

const uid = (prefix = 'mem') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * Helper to parse MM:SS or HH:MM:SS to total integer seconds
 */
function parseTimestampToSeconds(ts) {
  if (typeof ts === 'number') return ts;
  if (!ts || typeof ts !== 'string') return 0;
  const parts = ts.trim().split(':').map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

/**
 * 1. List all historical meeting memories (supports search & filter)
 */
async function listMemories(req, res) {
  try {
    const { projectId, channelId, query, date } = req.query;
    let memories = await readJson(MEMORIES_FILE) || [];

    if (projectId) {
      memories = memories.filter(m => m.projectId === projectId);
    }
    if (channelId) {
      memories = memories.filter(m => m.channelId === channelId);
    }
    if (date) {
      memories = memories.filter(m => m.date === date);
    }
    if (query) {
      const q = query.toLowerCase();
      memories = memories.filter(m =>
        m.title.toLowerCase().includes(q) ||
        (m.summaryOverview && m.summaryOverview.toLowerCase().includes(q)) ||
        (m.topics && m.topics.some(t => t.title.toLowerCase().includes(q) || t.summary?.some(s => s.toLowerCase().includes(q)))) ||
        (m.decisions && m.decisions.some(d => d.text.toLowerCase().includes(q))) ||
        (m.actionItems && m.actionItems.some(a => a.task.toLowerCase().includes(q)))
      );
    }

    // Sort newest date first
    memories.sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime());

    res.json(memories);
  } catch (err) {
    console.error('listMemories error:', err);
    res.status(500).json({ error: 'Failed to retrieve meeting memories' });
  }
}

/**
 * 2. Get specific historical meeting memory by ID or meetingId
 */
async function getMemory(req, res) {
  try {
    const { id } = req.params;
    const memories = await readJson(MEMORIES_FILE) || [];
    const found = memories.find(m => m.id === id || m.meetingId === id);

    if (!found) {
      return res.status(404).json({ error: 'Meeting memory record not found' });
    }

    res.json(found);
  } catch (err) {
    console.error('getMemory error:', err);
    res.status(500).json({ error: 'Failed to fetch meeting memory' });
  }
}

/**
 * 3. Process completed meeting (generates time-indexed topics, decisions, action items)
 */
async function processCompletedMeeting(req, res) {
  try {
    const {
      meetingId,
      title,
      date,
      startTime,
      endTime,
      duration,
      projectId,
      channelId,
      participants,
      transcript,
      notes,
      recordingUrl,
    } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Meeting title is required' });
    }

    const participantsList = Array.isArray(participants)
      ? participants
      : typeof participants === 'string'
      ? participants.split(',').map(p => p.trim()).filter(Boolean)
      : ['You'];

    let finalRecordingUrl = recordingUrl || '';
    if (req.file) {
      finalRecordingUrl = `/uploads/recordings/${req.file.filename}`;
    }

    // Default sample media if none provided so the player always works
    if (!finalRecordingUrl) {
      finalRecordingUrl = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    }

    // Execute AI Speech & Topic Segmentation Engine
    const aiResult = await processHistoricalMeetingMemory({
      title,
      duration: duration || '01:00:00',
      transcript: transcript || notes,
      notes,
      participants: participantsList,
    });

    const parsedTopics = (aiResult.topics || []).map((t, idx) => {
      const startSec = parseTimestampToSeconds(t.startTimestamp);
      const endSec = parseTimestampToSeconds(t.endTimestamp);
      const durSec = Math.max(0, endSec - startSec);
      const mins = Math.floor(durSec / 60);
      const secs = durSec % 60;

      return {
        id: `top-${idx + 1}-${Date.now().toString(36)}`,
        title: t.title || `Topic ${idx + 1}`,
        startTimestamp: t.startTimestamp || '00:00',
        endTimestamp: t.endTimestamp || '00:00',
        startSeconds: startSec,
        endSeconds: endSec,
        durationStr: t.durationStr || `${mins}m ${secs}s`,
        summary: Array.isArray(t.summary) ? t.summary : [t.summary || ''],
      };
    });

    const parsedDecisions = (aiResult.decisions || []).map((d, idx) => ({
      id: `dec-${idx + 1}-${Date.now().toString(36)}`,
      text: typeof d === 'string' ? d : d.text,
      timestamp: d.timestamp || '00:00',
      seconds: parseTimestampToSeconds(d.timestamp),
    }));

    const parsedActionItems = (aiResult.actionItems || []).map((a, idx) => ({
      id: `act-${idx + 1}-${Date.now().toString(36)}`,
      task: a.task || (typeof a === 'string' ? a : 'Action item'),
      assignee: a.assignee || null,
      deadline: a.deadline || null,
      priority: a.priority || 'medium',
      timestamp: a.timestamp || '00:00',
      seconds: parseTimestampToSeconds(a.timestamp),
      pushedToKanban: false,
    }));

    const newMemory = {
      id: uid('mem'),
      meetingId: meetingId || uid('mt'),
      title,
      date: date || new Date().toISOString().split('T')[0],
      startTime: startTime || '10:00',
      endTime: endTime || '11:00',
      duration: duration || '01:00:00',
      durationSeconds: parseTimestampToSeconds(duration || '01:00:00'),
      projectId: projectId || 'p1',
      channelId: channelId || 'ch-general',
      participants: participantsList,
      recordingUrl: finalRecordingUrl,
      summaryOverview: aiResult.summaryOverview || `Historical meeting record for ${title}.`,
      topics: parsedTopics,
      decisions: parsedDecisions,
      actionItems: parsedActionItems,
      transcript: transcript || notes || `Full transcript for ${title}`,
      createdAt: new Date().toISOString(),
    };

    const memories = await readJson(MEMORIES_FILE) || [];
    memories.unshift(newMemory);
    await writeJson(MEMORIES_FILE, memories);

    res.status(201).json(newMemory);
  } catch (err) {
    console.error('processCompletedMeeting error:', err);
    res.status(500).json({ error: 'Failed to process meeting memory: ' + err.message });
  }
}

/**
 * 4. Powerful Historical Search across all past meetings
 */
async function searchMemories(req, res) {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) {
      return res.json([]);
    }

    const query = q.toLowerCase().trim();
    const memories = await readJson(MEMORIES_FILE) || [];
    const results = [];

    for (const mem of memories) {
      // 1. Check topics
      for (const topic of mem.topics || []) {
        const matchTitle = topic.title.toLowerCase().includes(query);
        const matchSummary = topic.summary?.some(s => s.toLowerCase().includes(query));

        if (matchTitle || matchSummary) {
          results.push({
            memoryId: mem.id,
            meetingTitle: mem.title,
            date: mem.date,
            type: 'topic',
            title: topic.title,
            snippet: topic.summary?.[0] || topic.title,
            timestamp: topic.startTimestamp,
            seconds: topic.startSeconds,
            participants: mem.participants,
            projectId: mem.projectId,
          });
        }
      }

      // 2. Check decisions
      for (const dec of mem.decisions || []) {
        if (dec.text.toLowerCase().includes(query)) {
          results.push({
            memoryId: mem.id,
            meetingTitle: mem.title,
            date: mem.date,
            type: 'decision',
            title: 'Decision Made',
            snippet: dec.text,
            timestamp: dec.timestamp,
            seconds: dec.seconds,
            participants: mem.participants,
            projectId: mem.projectId,
          });
        }
      }

      // 3. Check action items
      for (const act of mem.actionItems || []) {
        if (act.task.toLowerCase().includes(query) || (act.assignee && act.assignee.toLowerCase().includes(query))) {
          results.push({
            memoryId: mem.id,
            meetingTitle: mem.title,
            date: mem.date,
            type: 'action-item',
            title: `Task: ${act.task}`,
            snippet: `Assigned to: ${act.assignee || 'Unassigned'} (Deadline: ${act.deadline || 'None'})`,
            timestamp: act.timestamp,
            seconds: act.seconds,
            participants: mem.participants,
            projectId: mem.projectId,
          });
        }
      }

      // 4. Check overview
      if (mem.summaryOverview && mem.summaryOverview.toLowerCase().includes(query)) {
        results.push({
          memoryId: mem.id,
          meetingTitle: mem.title,
          date: mem.date,
          type: 'overview',
          title: 'Executive Summary',
          snippet: mem.summaryOverview.slice(0, 180) + '...',
          timestamp: '00:00',
          seconds: 0,
          participants: mem.participants,
          projectId: mem.projectId,
        });
      }
    }

    res.json(results);
  } catch (err) {
    console.error('searchMemories error:', err);
    res.status(500).json({ error: 'Failed to search meeting memories' });
  }
}

/**
 * 5. Push Action Item from Meeting Memory to Kanban Board
 */
async function pushActionToKanban(req, res) {
  try {
    const { memoryId, actionItemId, projectId } = req.body;
    const memories = await readJson(MEMORIES_FILE) || [];
    const memory = memories.find(m => m.id === memoryId);

    if (!memory) {
      return res.status(404).json({ error: 'Meeting memory not found' });
    }

    const actionItem = memory.actionItems?.find(a => a.id === actionItemId);
    if (!actionItem) {
      return res.status(404).json({ error: 'Action item not found in memory record' });
    }

    const targetProjectId = projectId || memory.projectId || 'p1';

    // Create task in tasks.json
    const tasks = await readJson(TASKS_FILE) || [];
    const newTask = {
      id: `task-${Date.now()}`,
      projectId: targetProjectId,
      title: actionItem.task,
      description: `Originating from Historical Meeting: "${memory.title}" (${memory.date})\nTimestamp: ${actionItem.timestamp}`,
      assignee: actionItem.assignee || 'You',
      status: 'todo',
      priority: actionItem.priority || 'medium',
      dueDate: actionItem.deadline || undefined,
      sourceMeetingId: memory.id,
      sourceTimestamp: actionItem.timestamp,
      sourceSeconds: actionItem.seconds,
      comments: [],
      createdAt: new Date().toISOString(),
    };

    tasks.push(newTask);
    await writeJson(TASKS_FILE, tasks);

    // Also update project tasks array in projects.json
    const projects = await readJson(PROJECTS_FILE) || [];
    const proj = projects.find(p => p.id === targetProjectId);
    if (proj) {
      if (!proj.tasks) proj.tasks = [];
      proj.tasks.push(newTask);
      await writeJson(PROJECTS_FILE, projects);
    }

    // Mark pushed in memory
    actionItem.pushedToKanban = true;
    await writeJson(MEMORIES_FILE, memories);

    res.json({
      ok: true,
      message: 'Action item successfully pushed to Kanban board',
      task: newTask,
    });
  } catch (err) {
    console.error('pushActionToKanban error:', err);
    res.status(500).json({ error: 'Failed to push action item to Kanban' });
  }
}

module.exports = {
  listMemories,
  getMemory,
  processCompletedMeeting,
  searchMemories,
  pushActionToKanban,
};
