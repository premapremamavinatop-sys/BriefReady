import express from 'express';
import {
  listProjects,
  getProject,
  updateProject,
  saveRevision,
  restoreRevision,
  submitClientReply,
  regenerateQuestions,
  generateMessage,
  deleteProject,
} from '../controllers/projectsController.js';

const router = express.Router();

router.get('/', listProjects);
router.get('/:id', getProject);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);

router.post('/:id/revisions', saveRevision);
router.post('/:id/revisions/:version/restore', restoreRevision);
router.post('/:id/reply', submitClientReply);
router.post('/:id/questions/regenerate', regenerateQuestions);
router.post('/:id/messages/generate', generateMessage);

export default router;
