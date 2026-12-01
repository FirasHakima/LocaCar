import { Router } from 'express';
import validate from '../middlewares/validate.js';
import auth from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { listVehicles, getVehicle, createVehicle, updateVehicle, deleteVehicle } from '../controllers/vehicle.controller.js';
import { vehicleSchema, vehicleIdSchema, vehicleQuerySchema } from '../validators/vehicle.validators.js';

const router = Router();

router.use(auth);
router.get('/', validate(vehicleQuerySchema), listVehicles);
router.get('/:id', validate(vehicleIdSchema), getVehicle);
router.post('/', authorize('ADMIN', 'AGENT'), validate(vehicleSchema), createVehicle);
router.put('/:id', authorize('ADMIN', 'AGENT'), validate({ ...vehicleSchema, params: vehicleIdSchema.params }), updateVehicle);
router.patch('/:id', authorize('ADMIN', 'AGENT'), validate({ ...vehicleSchema, params: vehicleIdSchema.params }), updateVehicle);
router.delete('/:id', authorize('ADMIN'), validate(vehicleIdSchema), deleteVehicle);

export default router;
