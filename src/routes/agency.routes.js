import { Router } from 'express';
import validate from '../middlewares/validate.js';
import auth from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { listAgencies, getAgency, createAgency, updateAgency, deleteAgency } from '../controllers/agency.controller.js';
import { agencySchema, agencyIdSchema, agencyQuerySchema } from '../validators/agency.validators.js';

const router = Router();

router.use(auth);
router.get('/', validate(agencyQuerySchema), listAgencies);
router.get('/:id', validate(agencyIdSchema), getAgency);
router.post('/', authorize('ADMIN'), validate(agencySchema), createAgency);
router.put('/:id', authorize('ADMIN'), validate({ ...agencySchema, params: agencyIdSchema.params }), updateAgency);
router.patch('/:id', authorize('ADMIN'), validate({ ...agencySchema, params: agencyIdSchema.params }), updateAgency);
router.delete('/:id', authorize('ADMIN'), validate(agencyIdSchema), deleteAgency);

export default router;
