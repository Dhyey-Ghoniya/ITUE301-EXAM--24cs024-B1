require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const doctors = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Dermatologist',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Verma',
    specialization: 'Orthopedic',
    consultationFee: 1000,
    isAvailable: false,
  },
];

const doctorUsers = [
  {
    name: 'Dr. Aarav Mehta',
    email: 'aarav@medislot.com',
    plainPassword: 'Aarav@123',
    phone: '9998887771',
  },
  {
    name: 'Dr. Priya Sharma',
    email: 'priya@medislot.com',
    plainPassword: 'Priya@123',
    phone: '9998887772',
  },
  {
    name: 'Dr. Rohan Patel',
    email: 'rohan@medislot.com',
    plainPassword: 'Rohan@123',
    phone: '9998887773',
  },
  {
    name: 'Dr. Sneha Verma',
    email: 'sneha@medislot.com',
    plainPassword: 'Sneha@123',
    phone: '9998887774',
  },
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    for (const doc of doctors) {
      await Doctor.findOneAndUpdate(
        { name: doc.name },
        doc,
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Seeded ${doctors.length} doctors (preserving existing _ids).`);

    await User.deleteOne({ email: 'doctor@medislot.com' });

    for (const docUser of doctorUsers) {
      const hashedPassword = await bcrypt.hash(docUser.plainPassword, 10);
      await User.findOneAndUpdate(
        { email: docUser.email },
        {
          name: docUser.name,
          email: docUser.email,
          password: hashedPassword,
          phone: docUser.phone,
          role: 'doctor',
        },
        { upsert: true, new: true, runValidators: true }
      );
      console.log(`Seeded doctor user: ${docUser.email} / ${docUser.plainPassword}`);
    }

    await mongoose.disconnect();
    console.log('Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
};

seedDatabase();
