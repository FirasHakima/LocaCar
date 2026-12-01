import { Router } from 'express';
import validate from '../middlewares/validate.js';
import auth from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { listReservations, getReservation, createReservation, cancelReservation, confirmReservation, completeReservation, recentReservations } from '../controllers/reservation.controller.js';
import { reservationSchema, reservationIdSchema, reservationQuerySchema, recentReservationQuerySchema } from '../validators/reservation.validators.js';

const router = Router();

router.use(auth);
router.get('/recent', authorize('AGENT', 'ADMIN'), validate(recentReservationQuerySchema), recentReservations);
router.get('/', validate(reservationQuerySchema), listReservations);
router.get('/:id', validate(reservationIdSchema), getReservation);
router.post('/', validate(reservationSchema), createReservation);
router.post('/:id/cancel', cancelReservation);
router.post('/:id/confirm', authorize('AGENT', 'ADMIN'), confirmReservation);
router.post('/:id/complete', authorize('AGENT', 'ADMIN'), completeReservation);

export default router;
