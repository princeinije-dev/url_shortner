import express from "express";
import loginLimiter from "../middleware/loginLimiter.js";
import { registerUser, loginUser } from "../controllers/authController.js";
const router = express.Router();

router.post('/register', registerUser)
router.post('/login', loginLimiter,loginUser )

export default router;