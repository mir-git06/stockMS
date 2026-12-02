import { z } from 'zod';

// The role is not part of this schema: new accounts are always staff
export const createStaffSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email({ message: 'Invalid email address' }),
  // bcrypt only uses the first 72 bytes of a password, so longer passwords are rejected
  password: z.string().min(6, 'Password must be at least 6 characters long').max(72),
});