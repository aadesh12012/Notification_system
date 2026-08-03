const express = require('express');
const { registerUser, getUser, listUsers, deleteUser } = require('../controllers/userController');

const router = express.Router();

router.post('/register', registerUser);
router.get('/', listUsers);
router.get('/:id', getUser);
router.delete('/:id', deleteUser);

module.exports = router;
