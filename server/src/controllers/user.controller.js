import bcrypt from 'bcrypt';
import { User } from '../models/user.model.js';

export const createStaff = async (req, res) => {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);

  // The role is set here, never taken from the request, so nobody can create an admin this way
  const user = await User.create({ name, email, passwordHash, role: 'staff' });

  res.status(201).json({
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
};

export const listStaff = async (req, res) => {
  // passwordHash is never returned: it is select:false in the model
  const users = await User.find({ role: 'staff' }).sort({ createdAt: -1 });
  res.json({ users });
};