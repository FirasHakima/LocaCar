import { Router } from 'express';
import validate from '../middlewares/validate.js';
import auth from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { generalStats, yearlyReservations } from '../controllers/statistics.controller.js';
import { statisticsReservationsQuerySchema } from '../validators/statistics.validators.js';

const router = Router();

router.use(auth);
router.get('/general', authorize('ADMIN'), generalStats);
router.get('/reservations', authorize('ADMIN'), validate(statisticsReservationsQuerySchema), yearlyReservations);

export default router;
