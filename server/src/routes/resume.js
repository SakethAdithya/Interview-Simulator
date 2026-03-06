const express = require('express');
const router = express.Router();
const multer = require('multer');
const { parseResume, matchJD, predictQuestions, getResumeProfile } = require('../controllers/resumeController');
const { authMiddleware } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage() });

router.post('/parse', authMiddleware, upload.single('resume'), parseResume);
router.post('/match-jd', authMiddleware, matchJD);
router.get('/predict/:profileId', authMiddleware, predictQuestions);
router.get('/:profileId', authMiddleware, getResumeProfile);

module.exports = router;
