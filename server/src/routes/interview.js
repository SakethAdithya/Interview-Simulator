const { Router } = require('express');
const multer = require('multer');
const { createInterview, getInterview, getUserInterviews, setupWithResume } = require('../controllers/interviewController');
const { submitAnswer } = require('../controllers/evaluationController');
const { authMiddleware } = require('../middleware/auth');

// Configure multer for temp memory storage
const upload = multer({ storage: multer.memoryStorage() });

const router = Router();

router.use(authMiddleware);

router.post('/setup', createInterview);
router.post('/setup-with-resume', upload.single('resume'), setupWithResume);
router.get('/', getUserInterviews);
router.get('/:id', getInterview);
router.post('/:id/answer', upload.single('audio'), async (req, res) => {
    await submitAnswer(req, res);
});

module.exports = router;
