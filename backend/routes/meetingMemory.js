const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const meetingMemoryController = require('../controllers/meetingMemoryController');

// Ensure recordings upload directory exists
const uploadDir = path.join(__dirname, '../uploads/recordings');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.mp4';
    cb(null, `recording-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
});

// Routes
router.get('/', meetingMemoryController.listMemories);
router.get('/search', meetingMemoryController.searchMemories);
router.get('/:id', meetingMemoryController.getMemory);
router.post('/process', upload.single('recording'), meetingMemoryController.processCompletedMeeting);
router.post('/push-to-kanban', meetingMemoryController.pushActionToKanban);

module.exports = router;
