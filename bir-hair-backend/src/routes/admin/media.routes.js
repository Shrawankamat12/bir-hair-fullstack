const router = require('express').Router();
const upload = require('../../middleware/upload.middleware');
const videoUpload = require('../../middleware/videoUpload.middleware');
const { getMedia, getFolders, uploadMedia, uploadVideo, deleteMedia } = require('../../controllers/media.controller');

router.get('/', getMedia);
router.get('/folders', getFolders);
router.post('/', upload.single('file'), uploadMedia);
router.post('/video', videoUpload.single('video'), uploadVideo);
router.delete('/:id', deleteMedia);

module.exports = router;
