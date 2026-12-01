import { Router } from 'express';
import validate from '../middlewares/validate.js';
import auth from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { listCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer } from '../controllers/customer.controller.js';
import { customerSchema, customerIdSchema, customerQuerySchema } from '../validators/customer.validators.js';

const router = Router();

router.use(auth);
router.get('/', authorize('AGENT', 'ADMIN'), validate(customerQuerySchema), listCustomers);
router.get('/:id', authorize('CLIENT', 'AGENT', 'ADMIN'), validate(customerIdSchema), getCustomer);
router.post('/', authorize('CLIENT'), validate(customerSchema), createCustomer);
router.put('/:id', authorize('CLIENT', 'AGENT', 'ADMIN'), validate({ ...customerSchema, params: customerIdSchema.params }), updateCustomer);
router.patch('/:id', authorize('CLIENT', 'AGENT', 'ADMIN'), validate({ ...customerSchema, params: customerIdSchema.params }), updateCustomer);
router.delete('/:id', authorize('ADMIN'), validate(customerIdSchema), deleteCustomer);

export default router;
