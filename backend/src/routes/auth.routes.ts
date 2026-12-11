import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { PrismaUserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';

const userRepository = new PrismaUserRepository();
const authService = new AuthService(userRepository);
const authController = new AuthController(authService);

export const authRouter = Router();

authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);
